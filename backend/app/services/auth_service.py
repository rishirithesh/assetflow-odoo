from __future__ import annotations

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.auth.security import get_password_hash, verify_password, create_access_token
from app.models.models import EmployeeProfile, User, UserRole
from app.schemas.schemas import UserCreate
from app.utils.logging import log_activity


async def register_user(db: AsyncSession, user_in: UserCreate) -> User:
    existing = await db.execute(select(User).where(User.email == user_in.email))
    if existing.scalars().first():
        raise ValueError("A user with this email already exists.")

    user = User(
        email=user_in.email,
        hashed_password=get_password_hash(user_in.password),
        role=UserRole.EMPLOYEE,
        is_active=True,
    )
    db.add(user)
    await db.flush()

    profile = EmployeeProfile(user_id=user.id, name=user_in.name, phone=user_in.phone, status="Active")
    db.add(profile)
    await db.commit()
    await db.refresh(user)
    await db.refresh(profile)

    await log_activity(db, user.id, "Signup", "users", user.id, f"Employee signed up: {user_in.name}")
    result = await db.execute(select(User).where(User.id == user.id).options(selectinload(User.employee_profile)))
    return result.scalars().first()


async def authenticate_user(db: AsyncSession, email: str, password: str) -> str | None:
    result = await db.execute(select(User).where(User.email == email).options(selectinload(User.employee_profile)))
    user = result.scalars().first()
    if not user or not verify_password(password, user.hashed_password):
        raise ValueError("Incorrect email or password")
    if not user.is_active:
        raise ValueError("Inactive user account")

    await log_activity(db, user.id, "Login", "users", user.id, f"User logged in: {user.email}")
    return create_access_token(subject=user.email, role=user.role.value, user_id=user.id)


async def set_user_role(db: AsyncSession, user_id: int, role: UserRole) -> User:
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalars().first()
    if not user:
        raise ValueError("User not found")
    user.role = role
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user
