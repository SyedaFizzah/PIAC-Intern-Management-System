import sys

from app.crud.admin import get_admin_by_email, get_admin_by_username, update_admin_email
from app.database import SessionLocal


def main() -> None:
    if len(sys.argv) != 3:
        print("Usage: python scripts/set_admin_recovery_email.py <username> <email>")
        raise SystemExit(2)

    username = sys.argv[1].strip()
    email = sys.argv[2].strip().lower()

    if "@" not in email:
        print("Enter a valid email address.")
        raise SystemExit(2)

    db = SessionLocal()
    try:
        admin = get_admin_by_username(db, username)
        if admin is None:
            print(f"Administrator '{username}' was not found.")
            raise SystemExit(1)

        existing = get_admin_by_email(db, email)
        if existing and existing.id != admin.id:
            print("That email is already assigned to another administrator.")
            raise SystemExit(1)

        update_admin_email(db, admin.id, email)
        print(f"Recovery email updated for '{username}'.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
