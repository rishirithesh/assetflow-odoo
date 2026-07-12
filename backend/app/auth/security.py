from datetime import datetime, timedelta
from typing import Any, Union
from jose import jwt, JWTError
from passlib.context import CryptContext
from app.core.config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def _create_token(subject: Union[str, Any], role: str, user_id: int, token_type: str, expires_delta: timedelta | None = None) -> str:
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode = {
        "exp": expire,
        "sub": str(subject),
        "role": role,
        "user_id": user_id,
        "type": token_type,
    }
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_access_token(subject: Union[str, Any], role: str, user_id: int, expires_delta: timedelta | None = None) -> str:
    return _create_token(subject, role, user_id, "access", expires_delta)


def create_refresh_token(subject: Union[str, Any], role: str, user_id: int, expires_delta: timedelta | None = None) -> str:
    refresh_delta = expires_delta or timedelta(days=7)
    return _create_token(subject, role, user_id, "refresh", refresh_delta)


def create_password_reset_token(subject: Union[str, Any], user_id: int, expires_delta: timedelta | None = None) -> str:
    reset_delta = expires_delta or timedelta(hours=2)
    return _create_token(subject, "Employee", user_id, "password_reset", reset_delta)


def decode_token(token: str) -> dict[str, Any]:
    return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)
