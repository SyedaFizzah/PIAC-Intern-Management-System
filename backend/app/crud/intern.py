from datetime import date
from typing import List, Optional

from sqlalchemy import case, func, or_
from sqlalchemy.orm import Session, joinedload

from app.models.department import Department
from app.models.intern import Intern
from app.schemas.intern import InternCreate, InternUpdate


def get_intern(db: Session, intern_id: int) -> Optional[Intern]:
    return db.query(Intern).filter(Intern.id == intern_id).first()


def get_intern_by_unique_id(db: Session, unique_id: str) -> Optional[Intern]:
    return db.query(Intern).filter(Intern.unique_id == unique_id).first()


def get_intern_by_cnic(db: Session, cnic: str) -> Optional[Intern]:
    return db.query(Intern).filter(Intern.cnic == cnic).first()


def get_interns(db: Session, skip: int = 0, limit: int = 100) -> List[Intern]:
    return db.query(Intern).offset(skip).limit(limit).all()


def get_dashboard_interns(
    db: Session,
    *,
    search: Optional[str] = None,
    department: Optional[str] = None,
    gender: Optional[str] = None,
    university: Optional[str] = None,
    sort: str = "newest",
    page: int = 1,
    page_size: int = 25,
) -> tuple[List[Intern], int]:
    """Return one filtered/sorted page for the dashboard plus its matching count."""

    query = db.query(Intern)

    search_term = (search or "").strip()
    if search_term:
        contains = f"%{search_term}%"
        query = query.filter(
            or_(
                Intern.name.ilike(contains),
                Intern.unique_id.ilike(contains),
                Intern.cnic.ilike(contains),
            )
        )

    department_term = (department or "").strip()
    if department_term:
        query = query.join(Department, Intern.department_id == Department.id).filter(
            func.lower(Department.name) == department_term.lower()
        )

    gender_term = (gender or "").strip()
    if gender_term:
        query = query.filter(func.lower(Intern.gender) == gender_term.lower())

    university_term = (university or "").strip()
    if university_term:
        query = query.filter(
            func.lower(Intern.university) == university_term.lower()
        )

    total = query.count()

    if sort == "name_asc":
        query = query.order_by(func.lower(Intern.name).asc(), Intern.id.asc())
    elif sort == "name_desc":
        query = query.order_by(func.lower(Intern.name).desc(), Intern.id.desc())
    elif sort == "id_asc":
        query = query.order_by(func.lower(Intern.unique_id).asc(), Intern.id.asc())
    elif sort == "id_desc":
        query = query.order_by(func.lower(Intern.unique_id).desc(), Intern.id.desc())
    elif sort == "start_newest":
        query = query.order_by(Intern.start_date.desc(), Intern.id.desc())
    elif sort == "start_oldest":
        query = query.order_by(Intern.start_date.asc(), Intern.id.asc())
    elif sort == "expiring_soon":
        # Future/current records first, nearest expiry first; expired records follow.
        future_first = case((Intern.valid_until >= date.today(), 0), else_=1)
        query = query.order_by(
            future_first.asc(),
            Intern.valid_until.asc(),
            Intern.id.asc(),
        )
    elif sort == "end_latest":
        query = query.order_by(Intern.valid_until.desc(), Intern.id.desc())
    else:
        # Preserve the existing dashboard's newest-records-first behaviour.
        query = query.order_by(Intern.id.desc())

    offset = (page - 1) * page_size
    items = (
        query.options(joinedload(Intern.department))
        .offset(offset)
        .limit(page_size)
        .all()
    )
    return items, total


def get_dashboard_filter_options(db: Session) -> dict[str, list[str]]:
    """Return only values that currently exist in intern records."""

    departments = [
        row[0]
        for row in (
            db.query(Department.name)
            .join(Intern, Intern.department_id == Department.id)
            .distinct()
            .order_by(Department.name.asc())
            .all()
        )
        if row[0]
    ]

    genders = [
        row[0]
        for row in (
            db.query(Intern.gender)
            .filter(Intern.gender.isnot(None))
            .distinct()
            .order_by(Intern.gender.asc())
            .all()
        )
        if row[0]
    ]

    universities = [
        row[0]
        for row in (
            db.query(Intern.university)
            .filter(Intern.university.isnot(None))
            .distinct()
            .order_by(Intern.university.asc())
            .all()
        )
        if row[0]
    ]

    return {
        "departments": departments,
        "genders": genders,
        "universities": universities,
    }


def create_intern(db: Session, intern: InternCreate, unique_id: str) -> Intern:
    db_intern = Intern(
        unique_id=unique_id,
        **intern.model_dump(),
    )
    db.add(db_intern)
    db.commit()
    db.refresh(db_intern)
    return db_intern


def update_intern(db: Session, intern_id: int, intern: InternUpdate) -> Optional[Intern]:
    db_intern = get_intern(db, intern_id)
    if not db_intern:
        return None

    update_data = intern.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_intern, field, value)

    db.commit()
    db.refresh(db_intern)
    return db_intern


def delete_intern(db: Session, intern_id: int) -> bool:
    db_intern = get_intern(db, intern_id)
    if not db_intern:
        return False
    db.delete(db_intern)
    db.commit()
    return True
