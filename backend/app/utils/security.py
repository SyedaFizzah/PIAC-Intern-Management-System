import hashlib
import os
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from dotenv import load_dotenv
from jose import JWTError, jwt
from passlib.context import CryptContext

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60")
)
PASSWORD_RESET_EXPIRE_MINUTES = int(
    os.getenv("PASSWORD_RESET_EXPIRE_MINUTES", "20")
)

if not SECRET_KEY:
    raise ValueError("SECRET_KEY is not set in the .env file.")

pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto",
)


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(
    plain_password: str,
    hashed_password: str,
) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(
    data: dict[str, Any],
    expires_delta: Optional[timedelta] = None,
) -> str:
    to_encode = data.copy()

    if expires_delta is None:
        expires_delta = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)

    expire = datetime.now(timezone.utc) + expires_delta
    to_encode.update({"exp": expire})

    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def verify_access_token(token: str) -> dict[str, Any]:
    return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])


def _password_signature(hashed_password: str) -> str:
    """Bind a reset token to the password that existed when it was issued."""
    return hashlib.sha256(hashed_password.encode("utf-8")).hexdigest()[:24]


def create_password_reset_token(
    admin_id: int,
    hashed_password: str,
) -> str:
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=PASSWORD_RESET_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(admin_id),
        "type": "password_reset",
        "pwd_sig": _password_signature(hashed_password),
        "exp": expire,
    }

    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def verify_password_reset_token(
    token: str,
    current_hashed_password: str,
) -> int:
    payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])

    if payload.get("type") != "password_reset":
        raise JWTError("Invalid token type")

    admin_id = payload.get("sub")
    if not admin_id:
        raise JWTError("Missing administrator id")

    if payload.get("pwd_sig") != _password_signature(current_hashed_password):
        raise JWTError("Reset token has already been invalidated")

    try:
        return int(admin_id)
    except (TypeError, ValueError) as exc:
        raise JWTError("Invalid administrator id") from exc
