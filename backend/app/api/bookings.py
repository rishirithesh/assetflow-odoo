from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import and_, or_
from sqlalchemy.orm import selectinload
from typing import List
import datetime

from app.db.session import get_db
from app.models.models import Booking, EmployeeProfile, Asset, User, UserRole, BookingStatus
from app.schemas.schemas import BookingCreate, BookingResponse
from app.auth.deps import get_current_active_user
from app.utils.logging import log_activity, create_notification

router = APIRouter(tags=["Shared Resource Bookings"])

@router.get("/bookings", response_model=List[BookingResponse])
async def list_bookings(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    query = select(Booking).options(
        selectinload(Booking.asset).selectinload(Asset.category),
        selectinload(Booking.asset).selectinload(Asset.location_rel),
        selectinload(Booking.booked_by)
    )
    result = await db.execute(query.order_by(Booking.start_time.asc()))
    return result.scalars().all()

@router.post("/bookings", response_model=BookingResponse)
async def create_booking(
    booking_in: BookingCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Ensure current user has a profile
    curr_prof_res = await db.execute(select(EmployeeProfile).where(EmployeeProfile.user_id == current_user.id))
    profile = curr_prof_res.scalars().first()
    if not profile:
        raise HTTPException(status_code=400, detail="User profile not initialized")

    # Verify asset exists and is a shared resource
    asset_res = await db.execute(select(Asset).where(Asset.id == booking_in.asset_id))
    asset = asset_res.scalars().first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    if not asset.is_shared_resource:
        raise HTTPException(status_code=400, detail="This asset is not designated as a shared resource")

    # Verify validation: start_time < end_time
    if booking_in.start_time >= booking_in.end_time:
        raise HTTPException(status_code=400, detail="Start time must be before end time")

    # Verify validation: no overlapping bookings
    overlap_query = select(Booking).where(
        (Booking.asset_id == booking_in.asset_id) &
        (Booking.status != BookingStatus.CANCELLED) &
        (
            (Booking.start_time < booking_in.end_time) &
            (Booking.end_time > booking_in.start_time)
        )
    )
    overlap_res = await db.execute(overlap_query)
    if overlap_res.scalars().first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This resource is already booked during the selected time period"
        )

    # Create Booking
    booking = Booking(
        asset_id=booking_in.asset_id,
        booked_by_id=profile.id,
        start_time=booking_in.start_time,
        end_time=booking_in.end_time,
        status=BookingStatus.UPCOMING,
        title=booking_in.title
    )
    db.add(booking)
    await db.commit()
    await db.refresh(booking)

    # Log action & notify
    await log_activity(db, current_user.id, "Create Booking", "bookings", booking.id, f"Booked {asset.name} from {booking.start_time} to {booking.end_time}")
    await create_notification(
        db,
        profile.user_id,
        f"Your booking for '{asset.name}' is scheduled from {booking.start_time} to {booking.end_time}.",
        "Booking Confirmation"
    )

    # Reload full
    res = await db.execute(
        select(Booking)
        .where(Booking.id == booking.id)
        .options(
            selectinload(Booking.asset).selectinload(Asset.category),
            selectinload(Booking.asset).selectinload(Asset.location_rel),
            selectinload(Booking.booked_by)
        )
    )
    return res.scalars().first()

@router.post("/bookings/{id}/cancel", response_model=BookingResponse)
async def cancel_booking(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    curr_prof_res = await db.execute(select(EmployeeProfile).where(EmployeeProfile.user_id == current_user.id))
    profile = curr_prof_res.scalars().first()
    if not profile:
        raise HTTPException(status_code=400, detail="User profile not initialized")

    res = await db.execute(
        select(Booking)
        .where(Booking.id == id)
        .options(selectinload(Booking.asset), selectinload(Booking.booked_by))
    )
    booking = res.scalars().first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    # Authorization check: Owner, Admin, or Asset Manager can cancel
    if current_user.role not in [UserRole.ADMIN, UserRole.ASSET_MANAGER] and booking.booked_by_id != profile.id:
        raise HTTPException(status_code=403, detail="You do not have permission to cancel this booking")

    booking.status = BookingStatus.CANCELLED
    db.add(booking)
    await db.commit()
    await db.refresh(booking)

    # Log and notify
    await log_activity(db, current_user.id, "Cancel Booking", "bookings", booking.id, f"Cancelled booking for {booking.asset.name}")
    await create_notification(
        db,
        booking.booked_by.user_id,
        f"Your booking for '{booking.asset.name}' has been cancelled.",
        "Booking Cancelled"
    )

    # Reload
    res = await db.execute(
        select(Booking)
        .where(Booking.id == booking.id)
        .options(
            selectinload(Booking.asset).selectinload(Asset.category),
            selectinload(Booking.asset).selectinload(Asset.location_rel),
            selectinload(Booking.booked_by)
        )
    )
    return res.scalars().first()
