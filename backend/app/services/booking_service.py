from __future__ import annotations

from datetime import datetime

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.models.models import Asset, Booking, BookingStatus, EmployeeProfile
from app.schemas.schemas import BookingCreate
from app.utils.logging import log_activity, create_notification


async def create_booking(db: AsyncSession, booking_in: BookingCreate, employee_profile_id: int) -> Booking:
    if booking_in.start_time >= booking_in.end_time:
        raise ValueError("Start time must be before end time")

    asset_result = await db.execute(select(Asset).where(Asset.id == booking_in.asset_id))
    asset = asset_result.scalars().first()
    if not asset:
        raise ValueError("Asset not found")
    if not asset.is_shared_resource:
        raise ValueError("This asset is not designated as a shared resource")

    overlap = await db.execute(
        select(Booking).where(
            (Booking.asset_id == booking_in.asset_id)
            & (Booking.status != BookingStatus.CANCELLED)
            & ((Booking.start_time < booking_in.end_time) & (Booking.end_time > booking_in.start_time))
        )
    )
    if overlap.scalars().first():
        raise ValueError("This resource is already booked during the selected time period")

    booking = Booking(
        asset_id=booking_in.asset_id,
        booked_by_id=employee_profile_id,
        start_time=booking_in.start_time,
        end_time=booking_in.end_time,
        status=BookingStatus.UPCOMING,
        title=booking_in.title,
    )
    db.add(booking)
    await db.commit()
    await db.refresh(booking)

    await log_activity(db, employee_profile_id, "Create Booking", "bookings", booking.id, f"Booked {asset.name}")
    await create_notification(db, employee_profile_id, f"Your booking for '{asset.name}' is scheduled.", "Booking Confirmation")
    return booking
