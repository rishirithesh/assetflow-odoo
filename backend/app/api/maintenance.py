from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import or_
from sqlalchemy.orm import selectinload
from typing import List, Optional
import datetime

from app.db.session import get_db
from app.models.models import MaintenanceRequest, Asset, User, UserRole, MaintenanceStatus, AssetStatus
from app.schemas.schemas import MaintenanceCreate, MaintenanceResponse, MaintenanceAssign
from app.auth.deps import get_current_active_user, require_roles
from app.utils.logging import log_activity, create_notification

router = APIRouter(tags=["Maintenance Requests"])

@router.get("/maintenance", response_model=List[MaintenanceResponse])
async def list_maintenance_requests(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    query = select(MaintenanceRequest).options(
        selectinload(MaintenanceRequest.asset).selectinload(Asset.category),
        selectinload(MaintenanceRequest.asset).selectinload(Asset.location_rel)
    )

    # Employees see only requests they created
    if current_user.role == UserRole.EMPLOYEE:
        query = query.where(MaintenanceRequest.requested_by_id == current_user.id)

    result = await db.execute(query.order_by(MaintenanceRequest.requested_at.desc()))
    return result.scalars().all()

@router.post("/maintenance", response_model=MaintenanceResponse)
async def request_maintenance(
    req_in: MaintenanceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Fetch asset
    asset_res = await db.execute(select(Asset).where(Asset.id == req_in.asset_id))
    asset = asset_res.scalars().first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    # Create Request
    req = MaintenanceRequest(
        asset_id=req_in.asset_id,
        requested_by_id=current_user.id,
        description=req_in.description,
        status=MaintenanceStatus.PENDING
    )
    db.add(req)
    await db.commit()
    await db.refresh(req)

    # Log action
    await log_activity(db, current_user.id, "Request Maintenance", "maintenance_requests", req.id, f"Requested maintenance for {asset.name}")

    # Reload full
    res = await db.execute(
        select(MaintenanceRequest)
        .where(MaintenanceRequest.id == req.id)
        .options(
            selectinload(MaintenanceRequest.asset).selectinload(Asset.category),
            selectinload(MaintenanceRequest.asset).selectinload(Asset.location_rel)
        )
    )
    return res.scalars().first()

@router.post("/maintenance/{id}/approve", response_model=MaintenanceResponse, dependencies=[require_roles([UserRole.ADMIN, UserRole.ASSET_MANAGER])])
async def approve_maintenance(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    res = await db.execute(
        select(MaintenanceRequest)
        .where((MaintenanceRequest.id == id) & (MaintenanceRequest.status == MaintenanceStatus.PENDING))
        .options(selectinload(MaintenanceRequest.asset))
    )
    req = res.scalars().first()
    if not req:
        raise HTTPException(status_code=404, detail="Pending maintenance request not found")

    # Update maintenance status
    req.status = MaintenanceStatus.APPROVED
    db.add(req)

    # Change asset status to UNDER_MAINTENANCE
    asset = req.asset
    asset.current_status = AssetStatus.UNDER_MAINTENANCE
    db.add(asset)

    await db.commit()
    await db.refresh(req)

    # Log & notify
    await log_activity(db, current_user.id, "Approve Maintenance", "maintenance_requests", req.id, f"Approved maintenance for {asset.name}")
    await create_notification(
        db,
        req.requested_by_id,
        f"Maintenance request for '{asset.name}' has been approved.",
        "Maintenance Approved"
    )

    # Reload full
    res = await db.execute(
        select(MaintenanceRequest)
        .where(MaintenanceRequest.id == req.id)
        .options(
            selectinload(MaintenanceRequest.asset).selectinload(Asset.category),
            selectinload(MaintenanceRequest.asset).selectinload(Asset.location_rel)
        )
    )
    return res.scalars().first()

@router.post("/maintenance/{id}/reject", response_model=MaintenanceResponse, dependencies=[require_roles([UserRole.ADMIN, UserRole.ASSET_MANAGER])])
async def reject_maintenance(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    res = await db.execute(
        select(MaintenanceRequest)
        .where((MaintenanceRequest.id == id) & (MaintenanceRequest.status == MaintenanceStatus.PENDING))
        .options(selectinload(MaintenanceRequest.asset))
    )
    req = res.scalars().first()
    if not req:
        raise HTTPException(status_code=404, detail="Pending maintenance request not found")

    req.status = MaintenanceStatus.REJECTED
    db.add(req)
    await db.commit()
    await db.refresh(req)

    # Log & notify
    await log_activity(db, current_user.id, "Reject Maintenance", "maintenance_requests", req.id, f"Rejected maintenance for {req.asset.name}")
    await create_notification(
        db,
        req.requested_by_id,
        f"Maintenance request for '{req.asset.name}' has been rejected.",
        "Maintenance Rejected"
    )

    # Reload
    res = await db.execute(
        select(MaintenanceRequest)
        .where(MaintenanceRequest.id == req.id)
        .options(
            selectinload(MaintenanceRequest.asset).selectinload(Asset.category),
            selectinload(MaintenanceRequest.asset).selectinload(Asset.location_rel)
        )
    )
    return res.scalars().first()

@router.post("/maintenance/{id}/assign", response_model=MaintenanceResponse, dependencies=[require_roles([UserRole.ADMIN, UserRole.ASSET_MANAGER])])
async def assign_technician(
    id: int,
    assign_in: MaintenanceAssign,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    res = await db.execute(
        select(MaintenanceRequest)
        .where(
            (MaintenanceRequest.id == id) & 
            (
                (MaintenanceRequest.status == MaintenanceStatus.APPROVED) | 
                (MaintenanceRequest.status == MaintenanceStatus.TECHNICIAN_ASSIGNED)
            )
        )
        .options(selectinload(MaintenanceRequest.asset))
    )
    req = res.scalars().first()
    if not req:
        raise HTTPException(status_code=404, detail="Approved maintenance request not found")

    req.technician_name = assign_in.technician_name
    req.status = MaintenanceStatus.TECHNICIAN_ASSIGNED
    db.add(req)
    await db.commit()
    await db.refresh(req)

    await log_activity(db, current_user.id, "Assign Technician", "maintenance_requests", req.id, f"Assigned technician {assign_in.technician_name} for asset {req.asset.name}")

    # Reload
    res = await db.execute(
        select(MaintenanceRequest)
        .where(MaintenanceRequest.id == req.id)
        .options(
            selectinload(MaintenanceRequest.asset).selectinload(Asset.category),
            selectinload(MaintenanceRequest.asset).selectinload(Asset.location_rel)
        )
    )
    return res.scalars().first()

@router.post("/maintenance/{id}/start", response_model=MaintenanceResponse, dependencies=[require_roles([UserRole.ADMIN, UserRole.ASSET_MANAGER])])
async def start_maintenance(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    res = await db.execute(
        select(MaintenanceRequest)
        .where((MaintenanceRequest.id == id) & (MaintenanceRequest.status == MaintenanceStatus.TECHNICIAN_ASSIGNED))
        .options(selectinload(MaintenanceRequest.asset))
    )
    req = res.scalars().first()
    if not req:
        raise HTTPException(status_code=404, detail="Technician assigned maintenance request not found")

    req.status = MaintenanceStatus.IN_PROGRESS
    db.add(req)
    await db.commit()
    await db.refresh(req)

    # Reload
    res = await db.execute(
        select(MaintenanceRequest)
        .where(MaintenanceRequest.id == req.id)
        .options(
            selectinload(MaintenanceRequest.asset).selectinload(Asset.category),
            selectinload(MaintenanceRequest.asset).selectinload(Asset.location_rel)
        )
    )
    return res.scalars().first()

@router.post("/maintenance/{id}/resolve", response_model=MaintenanceResponse, dependencies=[require_roles([UserRole.ADMIN, UserRole.ASSET_MANAGER])])
async def resolve_maintenance(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    res = await db.execute(
        select(MaintenanceRequest)
        .where(
            (MaintenanceRequest.id == id) & 
            (
                (MaintenanceRequest.status == MaintenanceStatus.APPROVED) |
                (MaintenanceRequest.status == MaintenanceStatus.TECHNICIAN_ASSIGNED) |
                (MaintenanceRequest.status == MaintenanceStatus.IN_PROGRESS)
            )
        )
        .options(selectinload(MaintenanceRequest.asset))
    )
    req = res.scalars().first()
    if not req:
        raise HTTPException(status_code=404, detail="Active maintenance request not found")

    # Update request
    req.status = MaintenanceStatus.RESOLVED
    req.resolved_at = datetime.datetime.utcnow()
    db.add(req)

    # Restore asset status to AVAILABLE
    asset = req.asset
    asset.current_status = AssetStatus.AVAILABLE
    db.add(asset)

    await db.commit()
    await db.refresh(req)

    # Log and notify
    await log_activity(db, current_user.id, "Resolve Maintenance", "maintenance_requests", req.id, f"Resolved maintenance for {asset.name}")
    await create_notification(
        db,
        req.requested_by_id,
        f"Maintenance on your requested asset '{asset.name}' is resolved.",
        "Maintenance Resolved"
    )

    # Reload
    res = await db.execute(
        select(MaintenanceRequest)
        .where(MaintenanceRequest.id == req.id)
        .options(
            selectinload(MaintenanceRequest.asset).selectinload(Asset.category),
            selectinload(MaintenanceRequest.asset).selectinload(Asset.location_rel)
        )
    )
    return res.scalars().first()
