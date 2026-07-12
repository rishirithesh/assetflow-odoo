from __future__ import annotations

from datetime import datetime

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.models.models import Asset, AssetStatus, AuditCycle, AuditCycleStatus, AuditResult, AuditVerificationStatus
from app.schemas.schemas import AuditCycleCreate, AuditResultCreate
from app.utils.logging import log_activity, create_notification


async def create_audit_cycle(db: AsyncSession, cycle_in: AuditCycleCreate, actor_id: int) -> AuditCycle:
    cycle = AuditCycle(
        name=cycle_in.name,
        start_date=cycle_in.start_date,
        end_date=cycle_in.end_date,
        created_by_id=actor_id,
        status=AuditCycleStatus.SCHEDULED,
    )
    db.add(cycle)
    await db.commit()
    await db.refresh(cycle)
    await log_activity(db, actor_id, "Create Audit Cycle", "audit_cycles", cycle.id, f"Created audit cycle: {cycle.name}")
    return cycle


async def verify_asset_in_cycle(db: AsyncSession, cycle_id: int, result_in: AuditResultCreate, actor_id: int) -> AuditResult:
    cycle_result = await db.execute(select(AuditCycle).where(AuditCycle.id == cycle_id))
    cycle = cycle_result.scalars().first()
    if not cycle or cycle.status != AuditCycleStatus.IN_PROGRESS:
        raise ValueError("Audit cycle is not active")

    asset_result = await db.execute(select(Asset).where(Asset.id == result_in.asset_id))
    asset = asset_result.scalars().first()
    if not asset:
        raise ValueError("Asset not found")

    existing = await db.execute(select(AuditResult).where((AuditResult.audit_cycle_id == cycle_id) & (AuditResult.asset_id == result_in.asset_id)))
    if existing.scalars().first():
        raise ValueError("Asset already verified in this cycle")

    audit_result = AuditResult(
        audit_cycle_id=cycle_id,
        asset_id=result_in.asset_id,
        auditor_id=actor_id,
        status=result_in.status,
        notes=result_in.notes,
        verified_at=datetime.utcnow(),
    )
    db.add(audit_result)
    await db.commit()
    await db.refresh(audit_result)

    await log_activity(db, actor_id, "Verify Asset Audit", "audit_results", audit_result.id, f"Verified asset {asset.name} as {result_in.status.value}")
    return audit_result


async def close_audit_cycle(db: AsyncSession, cycle_id: int, actor_id: int) -> AuditCycle:
    cycle_result = await db.execute(select(AuditCycle).where(AuditCycle.id == cycle_id).options(selectinload(AuditCycle.results)))
    cycle = cycle_result.scalars().first()
    if not cycle:
        raise ValueError("Audit cycle not found")
    if cycle.status != AuditCycleStatus.IN_PROGRESS:
        raise ValueError("Only in-progress cycles can be closed")

    for audit_result in cycle.results:
        asset_result = await db.execute(select(Asset).where(Asset.id == audit_result.asset_id))
        asset = asset_result.scalars().first()
        if asset and audit_result.status == AuditVerificationStatus.MISSING:
            asset.current_status = AssetStatus.LOST
            db.add(asset)
            await create_notification(db, actor_id, f"Asset '{asset.name}' is now marked Lost following audit review.", "Audit Discrepancy")

    cycle.status = AuditCycleStatus.COMPLETED
    db.add(cycle)
    await db.commit()
    await db.refresh(cycle)
    await log_activity(db, actor_id, "Close Audit Cycle", "audit_cycles", cycle.id, f"Closed audit cycle: {cycle.name}")
    return cycle
