from typing import List, Optional

from sqlalchemy.orm import Session

from app.models.mentor import Mentor
from app.schemas.mentor import MentorCreate


def get_Mentor(db: Session, Mentor_id: int) -> Optional[Mentor]:
    return db.query(Mentor).filter(Mentor.id == Mentor_id).first()


def get_Mentors(db: Session, skip: int = 0, limit: int = 100) -> List[Mentor]:
    return db.query(Mentor).offset(skip).limit(limit).all()


def create_Mentor(db: Session, Mentor: MentorCreate) -> Mentor:
    db_Mentor = Mentor(**Mentor.model_dump())
    db.add(db_Mentor)
    db.commit()
    db.refresh(db_Mentor)
    return db_Mentor


def delete_Mentor(db: Session, Mentor_id: int) -> bool:
    db_Mentor = get_Mentor(db, Mentor_id)
    if not db_Mentor:
        return False
    db.delete(db_Mentor)
    db.commit()
    return True