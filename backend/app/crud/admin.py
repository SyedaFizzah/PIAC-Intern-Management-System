from sqlalchemy.orm import Session

from app.models.admin import Admin


def get_admin_by_id(db: Session, admin_id: int):
    return db.query(Admin).filter(Admin.id == admin_id).first()


def get_admin_by_username(db: Session, username: str):
    return db.query(Admin).filter(Admin.username == username).first()


def get_admin_by_email(db: Session, email: str):
    normalized = email.strip().lower()
    return db.query(Admin).filter(Admin.email == normalized).first()


def create_admin(
    db: Session,
    username: str,
    hashed_password: str,
    email: str | None = None,
):
    admin = Admin(
        username=username,
        email=email.strip().lower() if email else None,
        hashed_password=hashed_password,
    )

    db.add(admin)
    db.commit()
    db.refresh(admin)

    return admin


def update_admin_email(db: Session, admin_id: int, email: str):
    admin = get_admin_by_id(db, admin_id)
    if not admin:
        return None

    admin.email = email.strip().lower()
    db.commit()
    db.refresh(admin)
    return admin


def update_admin_password(
    db: Session,
    admin_id: int,
    new_hashed_password: str,
):
    admin = get_admin_by_id(db, admin_id)

    if not admin:
        return None

    admin.hashed_password = new_hashed_password

    db.commit()
    db.refresh(admin)

    return admin


def delete_admin(db: Session, admin: Admin):
    db.delete(admin)
    db.commit()

    return True
