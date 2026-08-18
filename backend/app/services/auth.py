from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.crud.admin import get_admin_by_username
from app.utils.security import verify_password, create_access_token


def authenticate_admin(
    db: Session,
    username: str,
    password: str,
):
    """
    Authenticates an admin and returns a JWT access token.
    """

    admin = get_admin_by_username(db, username)

    if admin is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
        )

    if not verify_password(password, admin.hashed_password):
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