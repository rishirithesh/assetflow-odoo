from sqlalchemy.ext.asyncio import AsyncSession
from app.models.models import ActivityLog, Notification

async def log_activity(
    db: AsyncSession,
    user_id: int,
    action: str,
    target_table: str,
    target_id: int,
    details: str = None
):
    log = ActivityLog(
        user_id=user_id,
        action=action,
        target_table=target_table,
        target_id=target_id,
        details=details
    )
    db.add(log)
    await db.commit()

async def create_notification(
    db: AsyncSession,
    user_id: int,
    message: str,
    notification_type: str
):
    notif = Notification(
        user_id=user_id,
        message=message,
        type=notification_type,
        read=False
    )
    db.add(notif)
    await db.commit()
