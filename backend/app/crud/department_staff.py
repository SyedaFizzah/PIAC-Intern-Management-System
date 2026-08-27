from typing import Optional

from sqlalchemy.orm import Session, joinedload

from app.models.department_staff import DepartmentStaff


def get_department_staff(
    db: Session,
    staff_id: int,
) -> Optional[DepartmentStaff]:
    return (
        db.query(DepartmentStaff)
        .options(joinedload(DepartmentStaff.department))
        .filter(DepartmentStaff.id == staff_id)
        .first()
    )


def list_department_staff(
    db: Session,
    department_id: int | None = None,
    *,
    active_only: bool = False,
) -> list[DepartmentStaff]:
    query = db.query(DepartmentStaff).options(joinedload(DepartmentStaff.department))

    if department_id is not None:
        query = query.filter(DepartmentStaff.department_id == department_id)
    if active_only:
        query = query.filter(DepartmentStaff.active == True)

    return query.order_by(DepartmentStaff.name.asc(), DepartmentStaff.id.asc()).all()


def set_default_supervisor(
    db: Session,
    staff: DepartmentStaff,
    enabled: bool,
) -> None:
    if enabled:
        (
            db.query(DepartmentStaff)
            .filter(
                DepartmentStaff.department_id == staff.department_id,
                DepartmentStaff.id != staff.id,
                DepartmentStaff.is_default_supervisor == True,
            )
            .update(
                {DepartmentStaff.is_default_supervisor: False},
                synchronize_session=False,
            )
        )
        staff.is_default_supervisor = True
    else:
        staff.is_default_supervisor = False


def get_default_supervisor(
    db: Session,
    department_id: int,
) -> Optional[DepartmentStaff]:
    return (
        db.query(DepartmentStaff)
        .filter(
            DepartmentStaff.department_id == department_id,
            DepartmentStaff.is_default_supervisor == True,
            DepartmentStaff.active == True,
        )
        .order_by(DepartmentStaff.id.asc())
        .first()
    )
