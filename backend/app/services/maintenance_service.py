from __future__ import annotations

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.models.models import Asset, AssetStatus, MaintenanceRequest, MaintenanceStatus
from app.schemas.schemas import MaintenanceCreate
from app.utils.logging import log_activity, create_notification


async def create_maintenance_request(db: AsyncSession, maintenance_in: MaintenanceCreate, actor_id: int) -> MaintenanceRequest:
    asset_result = await db.execute(select(Asset).where(Asset.id == maintenance_in.asset_id))
    asset = asset_result.scalars().first()
    if not asset:
        raise ValueError("Asset not found")

    request = MaintenanceRequest(
        asset_id=maintenance_in.asset_id,
        requested_by_id=actor_id,
        description=maintenance_in.description,
        status=MaintenanceStatus.PENDING,
    )
    db.add(request)
    await db.commit()
    await db.refresh(request)

    await log_activity(db, actor_id, "Request Maintenance", "maintenance_requests", request.id, f"Requested maintenance for {asset.name}")
    return request


async def approve_maintenance_request(db: AsyncSession, request_id: int, actor_id: int) -> MaintenanceRequest:
    result = await db.execute(select(MaintenanceRequest).where(MaintenanceRequest.id == request_id).options(selectinload(MaintenanceRequest.asset)))
    request = result.scalars().first()
    if not request:
        raise ValueError("Maintenance request not found")
    if request.status != MaintenanceStatus.PENDING:
        raise ValueError("Only pending maintenance requests can be approved")

    request.status = MaintenanceStatus.APPROVED
    request.asset.current_status = AssetStatus.UNDER_MAINTENANCE
    db.add(request)
    db.add(request.asset)
    await db.commit()
    await db.refresh(request)

    await log_activity(db, actor_id, "Approve Maintenance", "maintenance_requests", request.id, f"Approved maintenance for {request.asset.name}")
    await create_notification(db, request.requested_by_id, f"Maintenance request for '{request.asset.name}' was approved.", "Maintenance Approved")
    return request


async def resolve_maintenance_request(db: AsyncSession, request_id: int, actor_id: int) -> MaintenanceRequest:
    result = await db.execute(select(MaintenanceRequest).where(MaintenanceRequest.id == request_id).options(selectinload(MaintenanceRequest.asset)))
    request = result.scalars().first()
    if not request:
        raise ValueError("Maintenance request not found")
    if request.status not in {MaintenanceStatus.APPROVED, MaintenanceStatus.TECHNICIAN_ASSIGNED, MaintenanceStatus.IN_PROGRESS}:
        raise ValueError("Maintenance request is not active")

    request.status = MaintenanceStatus.RESOLVED
    request.asset.current_status = AssetStatus.AVAILABLE
    db.add(request)
    db.add(request.asset)
    await db.commit()
    await db.refresh(request)

    await log_activity(db, actor_id, "Resolve Maintenance", "maintenance_requests", request.id, f"Resolved maintenance for {request.asset.name}")
    await create_notification(db, request.requested_by_id, f"Maintenance on '{request.asset.name}' is resolved.", "Maintenance Resolved")
    return request
