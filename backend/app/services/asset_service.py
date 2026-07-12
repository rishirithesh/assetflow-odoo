from __future__ import annotations

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.models.models import Asset, AssetStatus
from app.schemas.schemas import AssetCreate, AssetUpdate
from app.utils.logging import log_activity


async def create_asset(db: AsyncSession, asset_in: AssetCreate, actor_id: int) -> Asset:
    existing_tag = await db.execute(select(Asset).where(Asset.asset_tag == asset_in.asset_tag))
    if existing_tag.scalars().first():
        raise ValueError("Asset Tag must be unique")

    if asset_in.serial_number:
        existing_serial = await db.execute(select(Asset).where(Asset.serial_number == asset_in.serial_number))
        if existing_serial.scalars().first():
            raise ValueError("Serial Number must be unique")

    asset = Asset(**asset_in.model_dump())
    asset.qr_code_url = f"https://api.qrserver.com/v1/create-qr-code/?size=150x150&data={asset.asset_tag}"
    db.add(asset)
    await db.commit()
    await db.refresh(asset)

    await log_activity(db, actor_id, "Register Asset", "assets", asset.id, f"Registered asset: {asset.name}")
    return asset


async def update_asset_status(db: AsyncSession, asset_id: int, status: AssetStatus, actor_id: int) -> Asset:
    result = await db.execute(select(Asset).where(Asset.id == asset_id))
    asset = result.scalars().first()
    if not asset:
        raise ValueError("Asset not found")

    asset.current_status = status
    db.add(asset)
    await db.commit()
    await db.refresh(asset)
    await log_activity(db, actor_id, "Update Asset Status", "assets", asset.id, f"Status changed to {status.value}")
    return asset
