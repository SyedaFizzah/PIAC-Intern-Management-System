from typing import List, Optional

from sqlalchemy.orm import Session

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