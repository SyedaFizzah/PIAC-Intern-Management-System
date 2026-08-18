"""
Generates intern unique_ids in the form:

    {DEPT_CODE}-{YYMM}-{NNN}

e.g. an intern in "Employees Resource Planning" starting in August 2026:

    ERP-2608-000
    ERP-2608-001
    ERP-2608-002
    ....

The increment resets per department+year+month combination (it's
derived by looking at existing IDs for that prefix, not stored as a
separate counter row).
"""

from datetime import date
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError


def generate_unique_id(db: Session, department_code: str, start_date: date) -> str:
    """
    Builds the next unique_id for a given department code + start_date,
    e.g. generate_unique_id(db, "ERP", date(2026, 8, 15)) -> "ERP-2608-003".

    Looks at existing unique_ids sharing the same {CODE}-{YYMM}- prefix
    and picks the next increment after the highest one found, rather
    than counting rows — so a deleted intern in the middle of the
    sequence doesn't cause a collision.
    """
    from app.models.intern import Intern  # local import avoids circular imports

    year_month = start_date.strftime("%y%m")  # e.g. "2608" for Aug 2026
    # department_code comes from the Department.code field (e.g. "ERP").
    prefix = f"{department_code.upper()}-{year_month}-"

    existing_ids = (
        db.query(Intern.unique_id)
        .filter(Intern.unique_id.like(f"{prefix}%"))
        .all()
    )

    max_increment = -1
    for (uid,) in existing_ids:
        suffix = uid.rsplit("-", 1)[-1]
        if suffix.isdigit():
            max_increment = max(max_increment, int(suffix))

    next_increment = max_increment + 1
    return f"{prefix}{next_increment:03d}"


def generate_unique_id_with_retry(db: Session, intern, max_attempts: int = 5) -> str:

    department_code = intern.department.code

    for attempt in range(max_attempts):
        intern.unique_id = generate_unique_id(db, department_code, intern.start_date)
        try:
            db.commit()
            db.refresh(intern)
            return intern.unique_id
        except IntegrityError:
            db.rollback()
            continue

    raise RuntimeError(
        f"Could not generate a unique intern ID after {max_attempts} attempts "
        f"for department_code='{intern.department.code}', start_date={intern.start_date}."
    )