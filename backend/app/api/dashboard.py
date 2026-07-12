from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func, and_
from sqlalchemy.orm import selectinload
import datetime

from app.db.session import get_db
from app.models.models import Asset, Allocation, MaintenanceRequest, Booking, Transfer, User, UserRole, AssetStatus, AllocationStatus, BookingStatus, TransferStatus
from app.auth.deps import get_current_active_user

router = APIRouter(tags=["Dashboard"])

@router.get("/dashboard/kpis")
async def get_dashboard_kpis(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Total available
    avail_res = await db.execute(select(func.count(Asset.id)).where(Asset.current_status == AssetStatus.AVAILABLE))
    avail_count = avail_res.scalar() or 0

    # Total allocated
    alloc_res = await db.execute(select(func.count(Asset.id)).where(Asset.current_status == AssetStatus.ALLOCATED))
    alloc_count = alloc_res.scalar() or 0

    # Maintenance today
    today = datetime.datetime.utcnow().date()
    maint_res = await db.execute(
        select(func.count(MaintenanceRequest.id)).where(
            func.cast(MaintenanceRequest.requested_at, datetime.Date) == today
        )
    )
    maint_count = maint_res.scalar() or 0

    # Active Bookings
    bookings_res = await db.execute(
        select(func.count(Booking.id)).where(Booking.status == BookingStatus.ONGOING)
    )
    bookings_count = bookings_res.scalar() or 0

    # Pending Transfers
    transfers_res = await db.execute(
        select(func.count(Transfer.id)).where(Transfer.status == TransferStatus.PENDING)
    )
    transfers_count = transfers_res.scalar() or 0

    # Upcoming returns (due within next 7 days and status is Active)
    now = datetime.datetime.utcnow()
    next_week = now + datetime.timedelta(days=7)
    upcoming_res = await db.execute(
        select(func.count(Allocation.id)).where(
            and_(
                Allocation.status == AllocationStatus.ACTIVE,
                Allocation.return_due_date >= now,
                Allocation.return_due_date <= next_week
            )
        )
    )
    upcoming_count = upcoming_res.scalar() or 0

    # Overdue returns (return_due_date < now and status is Active)
    overdue_res = await db.execute(
        select(func.count(Allocation.id)).where(
            and_(
                Allocation.status == AllocationStatus.ACTIVE,
                Allocation.return_due_date < now
            )
        )
    )
    overdue_count = overdue_res.scalar() or 0

    # Asset distribution by category
    dist_res = await db.execute(
        select(Asset.category_id, func.count(Asset.id))
        .group_by(Asset.category_id)
    )
    # We can fetch categories to map names
    from app.models.models import AssetCategory
    cat_res = await db.execute(select(AssetCategory))
    cat_map = {c.id: c.name for c in cat_res.scalars().all()}
    
    distribution = [
        {"category": cat_map.get(row[0], f"Category {row[0]}"), "count": row[1]}
        for row in dist_res
    ]

    return {
        "assets_available": avail_count,
        "assets_allocated": alloc_count,
        "maintenance_today": maint_count,
        "active_bookings": bookings_count,
        "pending_transfers": transfers_count,
        "upcoming_returns": upcoming_count,
        "overdue_returns": overdue_count,
        "asset_distribution": distribution
    }
