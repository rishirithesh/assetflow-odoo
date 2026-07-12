from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import or_, and_
from sqlalchemy.orm import selectinload
from typing import List, Optional
import datetime

from app.db.session import get_db
from app.models.models import AuditCycle, AuditResult, Asset, User, UserRole, AuditCycleStatus, AuditVerificationStatus, AssetStatus
from app.schemas.schemas import AuditCycleCreate, AuditCycleResponse, AuditResultCreate, AuditResultResponse
from app.auth.deps import get_current_active_user, require_roles
from app.utils.logging import log_activity, create_notification

router = APIRouter(tags=["Audit Management"])

@router.get("/audits/cycles", response_model=List[AuditCycleResponse])
async def list_audit_cycles(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    result = await db.execute(select(AuditCycle).order_by(AuditCycle.start_date.desc()))
    return result.scalars().all()

@router.post("/audits/cycles", response_model=AuditCycleResponse, dependencies=[require_roles([UserRole.ADMIN])])
async def create_audit_cycle(
    cycle_in: AuditCycleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    assigned_auditor_id = cycle_in.assigned_auditor_id
    if assigned_auditor_id is not None:
        auditor_result = await db.execute(select(User).where(User.id == assigned_auditor_id))
        if not auditor_result.scalars().first():
            raise HTTPException(status_code=404, detail="Assigned auditor not found")

    cycle = AuditCycle(
        name=cycle_in.name,
        start_date=cycle_in.start_date,
        end_date=cycle_in.end_date,
        created_by_id=current_user.id,
        assigned_auditor_id=assigned_auditor_id,
        status=AuditCycleStatus.SCHEDULED
    )
    db.add(cycle)
    await db.commit()
    await db.refresh(cycle)
    await log_activity(db, current_user.id, "Create Audit Cycle", "audit_cycles", cycle.id, f"Created audit cycle: {cycle.name}")
    return cycle

@router.post("/audits/cycles/{id}/start", response_model=AuditCycleResponse, dependencies=[require_roles([UserRole.ADMIN, UserRole.ASSET_MANAGER])])
async def start_audit_cycle(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    res = await db.execute(
        select(AuditCycle)
        .where((AuditCycle.id == id) & (AuditCycle.status == AuditCycleStatus.SCHEDULED))
    )
    cycle = res.scalars().first()
    if not cycle:
        raise HTTPException(status_code=404, detail="Scheduled audit cycle not found")

    cycle.status = AuditCycleStatus.IN_PROGRESS
    db.add(cycle)
    await db.commit()
    await db.refresh(cycle)
    await log_activity(db, current_user.id, "Start Audit Cycle", "audit_cycles", cycle.id, f"Started audit cycle: {cycle.name}")
    return cycle

@router.get("/audits/cycles/{id}/results", response_model=List[AuditResultResponse])
async def list_audit_results(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    res = await db.execute(
        select(AuditResult)
        .where(AuditResult.audit_cycle_id == id)
        .options(selectinload(AuditResult.asset).selectinload(Asset.category), selectinload(AuditResult.asset).selectinload(Asset.location_rel))
    )
    return res.scalars().all()

@router.post("/audits/cycles/{id}/verify", response_model=AuditResultResponse, dependencies=[require_roles([UserRole.ADMIN, UserRole.ASSET_MANAGER])])
async def verify_asset_in_audit(
    id: int,
    result_in: AuditResultCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Ensure cycle exists and is in progress
    cycle_res = await db.execute(
        select(AuditCycle).where((AuditCycle.id == id) & (AuditCycle.status == AuditCycleStatus.IN_PROGRESS))
    )
    cycle = cycle_res.scalars().first()
    if not cycle:
        raise HTTPException(status_code=400, detail="Active audit cycle not found or not in progress")

    # Ensure asset exists
    asset_res = await db.execute(select(Asset).where(Asset.id == result_in.asset_id))
    asset = asset_res.scalars().first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    # Delete existing result if re-verifying
    existing_res = await db.execute(
        select(AuditResult).where((AuditResult.audit_cycle_id == id) & (AuditResult.asset_id == result_in.asset_id))
    )
    existing = existing_res.scalars().first()
    if existing:
        await db.delete(existing)

    audit_result = AuditResult(
        audit_cycle_id=id,
        asset_id=result_in.asset_id,
        auditor_id=current_user.id,
        status=result_in.status,
        notes=result_in.notes,
        verified_at=datetime.datetime.utcnow()
    )
    db.add(audit_result)

    # Business Rule: if Missing or Damaged, trigger notifications/status preparation
    if result_in.status == AuditVerificationStatus.MISSING:
        # We can change status to LOST when resolving, or mark it here
        # Let's keep it until close/resolve or notify Asset Managers
        await create_notification(
            db,
            current_user.id, # Also notify auditor/admin
            f"Asset '{asset.name}' verified as MISSING during audit '{cycle.name}'.",
            "Audit Discrepancy"
        )
    elif result_in.status == AuditVerificationStatus.DAMAGED:
        await create_notification(
            db,
            current_user.id,
            f"Asset '{asset.name}' verified as DAMAGED during audit '{cycle.name}'.",
            "Audit Discrepancy"
        )

    await db.commit()
    await db.refresh(audit_result)

    await log_activity(
        db, 
        current_user.id, 
        "Verify Asset Audit", 
        "audit_results", 
        audit_result.id, 
        f"Verified asset {asset.name} as {result_in.status.value}"
    )

    # Reload with relationships
    res = await db.execute(
        select(AuditResult)
        .where(AuditResult.id == audit_result.id)
        .options(selectinload(AuditResult.asset).selectinload(Asset.category), selectinload(AuditResult.asset).selectinload(Asset.location_rel))
    )
    return res.scalars().first()

@router.get("/audits/cycles/{id}/discrepancies")
async def get_discrepancy_report(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Fetch all assets
    assets_res = await db.execute(
        select(Asset).options(selectinload(Asset.category), selectinload(Asset.location_rel))
    )
    all_assets = assets_res.scalars().all()

    # Fetch verified results in this cycle
    results_res = await db.execute(
        select(AuditResult)
        .where(AuditResult.audit_cycle_id == id)
        .options(selectinload(AuditResult.asset))
    )
    results = {r.asset_id: r for r in results_res.scalars().all()}

    missing_assets = []
    damaged_assets = []
    unverified_assets = []

    for asset in all_assets:
        if asset.id not in results:
            unverified_assets.append(asset)
        else:
            res = results[asset.id]
            if res.status == AuditVerificationStatus.MISSING:
                missing_assets.append({
                    "asset": asset,
                    "notes": res.notes,
                    "verified_at": res.verified_at
                })
            elif res.status == AuditVerificationStatus.DAMAGED:
                damaged_assets.append({
                    "asset": asset,
                    "notes": res.notes,
                    "verified_at": res.verified_at
                })

    return {
        "missing": missing_assets,
        "damaged": damaged_assets,
        "unverified": unverified_assets
    }

@router.post("/audits/cycles/{id}/close", response_model=AuditCycleResponse, dependencies=[require_roles([UserRole.ADMIN, UserRole.ASSET_MANAGER])])
async def close_audit_cycle(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    res = await db.execute(
        select(AuditCycle)
        .where((AuditCycle.id == id) & (AuditCycle.status == AuditCycleStatus.IN_PROGRESS))
    )
    cycle = res.scalars().first()
    if not cycle:
        raise HTTPException(status_code=404, detail="In progress audit cycle not found")

    # Fetch audit results to apply final status overrides
    results_res = await db.execute(
        select(AuditResult)
        .where(AuditResult.audit_cycle_id == id)
        .options(selectinload(AuditResult.asset))
    )
    results = results_res.scalars().all()

    for r in results:
        asset = r.asset
        # Business rule: "Lost can occur after Audit" / "Lost assets originate from Audit"
        if r.status == AuditVerificationStatus.MISSING:
            asset.current_status = AssetStatus.LOST
            db.add(asset)
        elif r.status == AuditVerificationStatus.DAMAGED:
            # Optionally move to maintenance or retired
            # Let's keep under maintenance or retired depending on notes or default to retired
            asset.current_status = AssetStatus.RETIRED
            db.add(asset)

    cycle.status = AuditCycleStatus.COMPLETED
    db.add(cycle)
    await db.commit()
    await db.refresh(cycle)

    await log_activity(db, current_user.id, "Close Audit Cycle", "audit_cycles", cycle.id, f"Closed audit cycle: {cycle.name}")
    return cycle
