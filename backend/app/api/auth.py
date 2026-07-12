from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.db.session import get_db
from app.models.models import User, EmployeeProfile, UserRole
from app.schemas.schemas import UserCreate, UserLogin, Token, UserResponse, EmployeeResponse, PasswordResetRequest, PasswordResetConfirm
from app.auth.security import get_password_hash, verify_password, create_access_token, create_refresh_token, create_password_reset_token, decode_token
from app.auth.deps import get_current_active_user
from app.utils.logging import log_activity

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/signup", response_model=UserResponse)
async def signup(user_in: UserCreate, db: AsyncSession = Depends(get_db)):
    # Check if user already exists
    result = await db.execute(select(User).where(User.email == user_in.email))
    existing_user = result.scalars().first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email already exists."
        )

    # Create new User
    hashed_pwd = get_password_hash(user_in.password)
    # Signup always creates an Employee
    user = User(
        email=user_in.email,
        hashed_password=hashed_pwd,
        role=UserRole.EMPLOYEE,
        is_active=True
    )
    db.add(user)
    await db.flush() # Get user.id

    # Create EmployeeProfile
    profile = EmployeeProfile(
        user_id=user.id,
        name=user_in.name,
        phone=user_in.phone,
        status="Active"
    )
    db.add(profile)
    await db.commit()
    await db.refresh(user)

    await log_activity(db, user.id, "Signup", "users", user.id, f"Employee signed up: {user_in.name}")
    return user

@router.post("/login", response_model=Token)
async def login(credentials: UserLogin, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(User)
        .where(User.email == credentials.email)
        .options(selectinload(User.employee_profile))
    )
    user = result.scalars().first()
    if not user or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Inactive user account"
        )

    name = user.email
    if user.employee_profile:
        name = user.employee_profile.name

    access_token = create_access_token(subject=user.email, role=user.role.value, user_id=user.id)
    refresh_token = create_refresh_token(subject=user.email, role=user.role.value, user_id=user.id)

    await log_activity(db, user.id, "Login", "users", user.id, f"User logged in: {user.email}")
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "role": user.role.value,
        "user_id": user.id,
        "name": name,
    }


@router.post("/refresh", response_model=Token)
async def refresh_token(refresh_token: str, db: AsyncSession = Depends(get_db)):
    try:
        payload = decode_token(refresh_token)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token") from exc

    if payload.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    user_result = await db.execute(select(User).where(User.id == payload.get("user_id")))
    user = user_result.scalars().first()
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User is no longer active")

    access_token = create_access_token(subject=user.email, role=user.role.value, user_id=user.id)
    new_refresh_token = create_refresh_token(subject=user.email, role=user.role.value, user_id=user.id)
    return {
        "access_token": access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer",
        "role": user.role.value,
        "user_id": user.id,
        "name": user.email,
    }


@router.post("/logout")
async def logout():
    return {"message": "Logged out successfully"}


@router.post("/forgot-password")
async def forgot_password(payload: PasswordResetRequest, db: AsyncSession = Depends(get_db)):
    user_result = await db.execute(select(User).where(User.email == payload.email))
    user = user_result.scalars().first()
    if not user:
        return {"message": "If the email exists, a reset link has been sent."}

    reset_token = create_password_reset_token(subject=user.email, user_id=user.id)
    await log_activity(db, user.id, "Password Reset Requested", "users", user.id, f"Password reset requested for {user.email}")
    return {"message": "If the email exists, a reset link has been sent.", "reset_token": reset_token}


@router.post("/reset-password")
async def reset_password(payload: PasswordResetConfirm, db: AsyncSession = Depends(get_db)):
    try:
        decoded = decode_token(payload.token)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired reset token") from exc

    if decoded.get("type") != "password_reset":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid reset token")

    user_result = await db.execute(select(User).where(User.id == decoded.get("user_id")))
    user = user_result.scalars().first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    user.hashed_password = get_password_hash(payload.new_password)
    db.add(user)
    await db.commit()
    await log_activity(db, user.id, "Password Reset", "users", user.id, "Password reset completed")
    return {"message": "Password reset successful"}

@router.get("/me", response_model=EmployeeResponse)
async def get_me(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(EmployeeProfile)
        .where(EmployeeProfile.user_id == current_user.id)
        .options(selectinload(EmployeeProfile.user))
    )
    profile = result.scalars().first()
    if not profile:
        # Create profile if missing (sanity safeguard)
        profile = EmployeeProfile(
            user_id=current_user.id,
            name=current_user.email.split("@")[0],
            status="Active"
        )
        db.add(profile)
        await db.commit()
        await db.refresh(profile)
    return profile
