import logging

from fastapi import HTTPException, status
from jose import JWTError
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.crud.admin import (
    get_admin_by_email,
    get_admin_by_id,
    get_admin_by_username,
    update_admin_email,
    update_admin_password,
)
from app.services.email import send_password_reset_email
from app.utils.security import (
    create_access_token,
    create_password_reset_token,
    hash_password,
    verify_password,
    verify_password_reset_token,
)

logger = logging.getLogger(__name__)


def authenticate_admin(
    db: Session,
    username: str,
    password: str,
):
    admin = get_admin_by_username(db, username)

    if admin is None or not verify_password(password, admin.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
        )

    access_token = create_access_token(
        data={
            "sub": admin.username,
            "admin_id": admin.id,
        }
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
    }


def request_password_reset(db: Session, username: str) -> None:
    """Send a reset link to the recovery email registered for an admin username."""
    admin = get_admin_by_username(db, username)
    if admin is None or not admin.email:
        return

    token = create_password_reset_token(
        admin_id=admin.id,
        hashed_password=admin.hashed_password,
    )

    try:
        send_password_reset_email(admin.email, token)
    except Exception:
        logger.exception("Failed to send password reset email for admin id %s", admin.id)
        raise


def reset_admin_password(
    db: Session,
    token: str,
    new_password: str,
) -> None:
    if len(new_password) < 8:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Password must be at least 8 characters long",
        )

    # Read the admin id first without trusting the token for anything else.
    from jose import jwt
    from app.utils.security import SECRET_KEY, ALGORITHM

    try:
        unverified = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        admin_id = int(unverified.get("sub"))
    except (JWTError, TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset link is invalid or has expired",
        )

    admin = get_admin_by_id(db, admin_id)
    if admin is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset link is invalid or has expired",
        )

    try:
        verified_admin_id = verify_password_reset_token(
            token,
            admin.hashed_password,
        )
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset link is invalid or has expired",
        )

    if verified_admin_id != admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset link is invalid or has expired",
        )

    update_admin_password(db, admin.id, hash_password(new_password))


def set_recovery_email(
    db: Session,
    admin,
    email: str,
    current_password: str,
):
    if not verify_password(current_password, admin.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect",
        )

    existing = get_admin_by_email(db, email)
    if existing and existing.id != admin.id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="That email address is already in use",
        )

    try:
        return update_admin_email(db, admin.id, email)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="That email address is already in use",
        )
