from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import update
from typing import List

from app.db.session import get_db
from app.models.models import Notification, User
from app.schemas.schemas import NotificationResponse
from app.auth.deps import get_current_active_user

router = APIRouter(tags=["Notifications"])

@router.get("/notifications", response_model=List[NotificationResponse])
async def list_notifications(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    result = await db.execute(
        select(Notification)
        .where(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
    )
    return result.scalars().all()

@router.post("/notifications/read")
async def mark_notifications_read(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    await db.execute(
        update(Notification)
        .where((Notification.user_id == current_user.id) & (Notification.read == False))
        .values(read=True)
    )
    await db.commit()
    return {"message": "All notifications marked as read"}

@router.post("/notifications/{id}/read")
async def mark_single_notification_read(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    res = await db.execute(
        select(Notification).where((Notification.id == id) & (Notification.user_id == current_user.id))
    )
    notif = res.scalars().first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    
    notif.read = True
    db.add(notif)
    await db.commit()
    return {"message": "Notification marked as read"}
