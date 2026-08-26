from fastapi import APIRouter, BackgroundTasks, Depends
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.crud.admin import get_admin_by_username
from app.database import SessionLocal, get_db
from app.dependencies import get_current_admin
from app.schemas.auth import (
    ForgotPasswordRequest,
    MessageResponse,
    RecoveryEmailRequest,
    ResetPasswordRequest,
    Token,
)
from app.services.auth import (
    authenticate_admin,
    request_password_reset,
    reset_admin_password,
    set_recovery_email,
)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)


def _mask_email(email: str) -> str:
    local, domain = email.split("@", 1)

    if len(local) <= 2:
        masked_local = local[:1] + "***"
    else:
        masked_local = local[:2] + "***"

    return f"{masked_local}@{domain}"


@router.post("/login", response_model=Token)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    return authenticate_admin(
        db=db,
        username=form_data.username,
        password=form_data.password,
    )


@router.post("/forgot-password", response_model=MessageResponse)
def forgot_password(
    payload: ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    username = payload.username
    admin = get_admin_by_username(db, username)

    if admin is not None and admin.email:
        background_tasks.add_task(_send_reset_safely, username)
        return {
            "message": (
                "A password reset link has been sent to "
                f"{_mask_email(admin.email)}. Please check your inbox and spam folder."
            )
        }

    # Keep the public response non-specific for an unknown username or an account
    # that does not yet have a recovery email configured.
    return {
        "message": (
            "If this administrator account exists and has a recovery email configured, "
            "a password reset link has been sent."
        )
    }


def _send_reset_safely(username: str) -> None:
    db = SessionLocal()
    try:
        request_password_reset(db, username)
    except Exception as exc:
        # The service logs full SMTP details. Avoid exposing them to the browser.
        print("PASSWORD RESET EMAIL ERROR:", repr(exc))
    finally:
        db.close()


@router.post("/reset-password", response_model=MessageResponse)
def reset_password(
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
):
    reset_admin_password(
        db=db,
        token=payload.token,
        new_password=payload.new_password,
    )

    return {"message": "Password updated successfully. You can now sign in."}


@router.put("/recovery-email", response_model=MessageResponse)
def update_recovery_email(
    payload: RecoveryEmailRequest,
    current_admin=Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    set_recovery_email(
        db=db,
        admin=current_admin,
        email=payload.email,
        current_password=payload.current_password,
    )

    return {"message": "Recovery email updated successfully."}
