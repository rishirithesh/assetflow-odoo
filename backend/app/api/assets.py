from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import or_, and_, func
from sqlalchemy.orm import selectinload
from typing import List, Optional
import datetime

from app.db.session import get_db
from app.models.models import Asset, AssetCategory, Location, User, UserRole, AssetStatus, Allocation, MaintenanceRequest, AuditResult, AssetImage, AssetDocument
from app.schemas.schemas import AssetCreate, AssetUpdate, AssetResponse, LocationCreate, LocationResponse, AssetImageResponse, AssetDocumentResponse
from app.auth.deps import get_current_active_user, require_roles
from app.utils.logging import log_activity

router = APIRouter(tags=["Asset Directory"])

# ==================== LOCATIONS ====================

@router.get("/locations", response_model=List[LocationResponse])
async def get_locations(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    result = await db.execute(select(Location))
    return result.scalars().all()

@router.post("/locations", response_model=LocationResponse, dependencies=[require_roles([UserRole.ADMIN, UserRole.ASSET_MANAGER])])
async def create_location(
    loc_in: LocationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Check duplicate
    dup = await db.execute(
        select(Location).where(
            (Location.name == loc_in.name) &
            (Location.building == loc_in.building) &
            (Location.floor == loc_in.floor) &
            (Location.room == loc_in.room)
        )
    )
    if dup.scalars().first():
        raise HTTPException(status_code=400, detail="Location already exists")
    
    loc = Location(**loc_in.dict())
    db.add(loc)
    await db.commit()
    await db.refresh(loc)
    return loc

# ==================== ASSETS ====================

@router.get("/assets", response_model=List[AssetResponse])
async def list_assets(
    search: Optional[str] = None,
    category_id: Optional[int] = None,
    status: Optional[AssetStatus] = None,
    is_shared: Optional[bool] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    query = select(Asset).options(
        selectinload(Asset.category),
        selectinload(Asset.location_rel)
    )
    
    conditions = []
    if search:
        conditions.append(
            or_(
                Asset.name.ilike(f"%{search}%"),
                Asset.asset_tag.ilike(f"%{search}%"),
                Asset.serial_number.ilike(f"%{search}%")
            )
        )
    if category_id:
        conditions.append(Asset.category_id == category_id)
    if status:
        conditions.append(Asset.current_status == status)
    if is_shared is not None:
        conditions.append(Asset.is_shared_resource == is_shared)

    if conditions:
        query = query.where(and_(*conditions))

    result = await db.execute(query)
    return result.scalars().all()

@router.get("/assets/{id}", response_model=AssetResponse)
async def get_asset(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    result = await db.execute(
        select(Asset)
        .where(Asset.id == id)
        .options(
            selectinload(Asset.category),
            selectinload(Asset.location_rel)
        )
    )
    asset = result.scalars().first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    return asset

@router.get("/assets/{id}/history")
async def get_asset_history(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Verify asset exists
    asset_res = await db.execute(select(Asset).where(Asset.id == id))
    if not asset_res.scalars().first():
        raise HTTPException(status_code=404, detail="Asset not found")

    # Fetch history
    allocations_res = await db.execute(
        select(Allocation).where(Allocation.asset_id == id).order_by(Allocation.allocated_at.desc())
    )
    maintenance_res = await db.execute(
        select(MaintenanceRequest).where(MaintenanceRequest.asset_id == id).order_by(MaintenanceRequest.requested_at.desc())
    )
    audits_res = await db.execute(
        select(AuditResult).where(AuditResult.asset_id == id).order_by(AuditResult.verified_at.desc())
    )

    return {
        "allocations": allocations_res.scalars().all(),
        "maintenance": maintenance_res.scalars().all(),
        "audits": audits_res.scalars().all()
    }

@router.post("/assets", response_model=AssetResponse, dependencies=[require_roles([UserRole.ADMIN, UserRole.ASSET_MANAGER])])
async def create_asset(
    asset_in: AssetCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Asset Tag unique
    dup_tag = await db.execute(select(Asset).where(Asset.asset_tag == asset_in.asset_tag))
    if dup_tag.scalars().first():
        raise HTTPException(status_code=400, detail="Asset Tag must be unique")
    
    # Serial Number unique if provided
    if asset_in.serial_number:
        dup_serial = await db.execute(select(Asset).where(Asset.serial_number == asset_in.serial_number))
        if dup_serial.scalars().first():
            raise HTTPException(status_code=400, detail="Serial Number must be unique")

    # Save asset
    asset = Asset(**asset_in.dict())
    
    # Generate mock/internal QR code URL
    # In production, this can link to the frontend asset page e.g. /assets/{asset_tag}
    asset.qr_code_url = f"https://api.qrserver.com/v1/create-qr-code/?size=150x150&data={asset.asset_tag}"

    db.add(asset)
    await db.commit()
    await db.refresh(asset)
    
    # Reload with category and location details
    res = await db.execute(
        select(Asset)
        .where(Asset.id == asset.id)
        .options(selectinload(Asset.category), selectinload(Asset.location_rel))
    )
    asset_loaded = res.scalars().first()

    await log_activity(db, current_user.id, "Register Asset", "assets", asset.id, f"Registered asset: {asset.name} ({asset.asset_tag})")
    return asset_loaded

@router.delete("/assets/{id}", dependencies=[require_roles([UserRole.ADMIN, UserRole.ASSET_MANAGER])])
async def delete_asset(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    result = await db.execute(select(Asset).where(Asset.id == id))
    asset = result.scalars().first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    await db.delete(asset)
    await db.commit()
    await log_activity(db, current_user.id, "Delete Asset", "assets", id, f"Deleted asset: {asset.name}")
    return {"message": "Asset deleted"}


@router.post("/assets/{id}/images", response_model=AssetImageResponse, dependencies=[require_roles([UserRole.ADMIN, UserRole.ASSET_MANAGER])])
async def upload_asset_image(
    id: int,
    file_name: str,
    file_url: str,
    file_type: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    asset_result = await db.execute(select(Asset).where(Asset.id == id))
    asset = asset_result.scalars().first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    image = AssetImage(asset_id=id, file_name=file_name, file_url=file_url, file_type=file_type)
    db.add(image)
    await db.commit()
    await db.refresh(image)
    await log_activity(db, current_user.id, "Upload Asset Image", "asset_images", image.id, f"Uploaded image for asset {asset.name}")
    return image


@router.post("/assets/{id}/documents", response_model=AssetDocumentResponse, dependencies=[require_roles([UserRole.ADMIN, UserRole.ASSET_MANAGER])])
async def upload_asset_document(
    id: int,
    title: str,
    file_name: str,
    file_url: str,
    doc_type: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    asset_result = await db.execute(select(Asset).where(Asset.id == id))
    asset = asset_result.scalars().first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    document = AssetDocument(asset_id=id, title=title, file_name=file_name, file_url=file_url, doc_type=doc_type)
    db.add(document)
    await db.commit()
    await db.refresh(document)
    await log_activity(db, current_user.id, "Upload Asset Document", "asset_documents", document.id, f"Uploaded document for asset {asset.name}")
    return document


@router.put("/assets/{id}", response_model=AssetResponse, dependencies=[require_roles([UserRole.ADMIN, UserRole.ASSET_MANAGER])])
async def update_asset(
    id: int,
    asset_in: AssetUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    result = await db.execute(select(Asset).where(Asset.id == id))
    asset = result.scalars().first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    update_data = asset_in.dict(exclude_unset=True)
    
    # Serial number validation
    if "serial_number" in update_data and update_data["serial_number"] != asset.serial_number:
        dup_serial = await db.execute(
            select(Asset).where(Asset.serial_number == update_data["serial_number"])
        )
        if dup_serial.scalars().first():
            raise HTTPException(status_code=400, detail="Serial Number already exists")

    for field, val in update_data.items():
        setattr(asset, field, val)

    db.add(asset)
    await db.commit()
    await db.refresh(asset)

    # Reload with relationships
    res = await db.execute(
        select(Asset)
        .where(Asset.id == asset.id)
        .options(selectinload(Asset.category), selectinload(Asset.location_rel))
    )
    asset_loaded = res.scalars().first()

    await log_activity(db, current_user.id, "Update Asset", "assets", asset.id, f"Updated asset: {asset.name}")
    return asset_loaded
