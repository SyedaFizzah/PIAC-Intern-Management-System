from typing import List, Optional

from sqlalchemy.orm import Session

from app.models.manager import Manager
from app.schemas.manager import ManagerCreate


def get_manager(db: Session, manager_id: int) -> Optional[Manager]:
    return db.query(Manager).filter(Manager.id == manager_id).first()


def get_managers(db: Session, skip: int = 0, limit: int = 100) -> List[Manager]:
    return db.query(Manager).offset(skip).limit(limit).all()


def create_manager(db: Session, manager: ManagerCreate) -> Manager:
    db_manager = Manager(**manager.model_dump())
    db.add(db_manager)
    db.commit()
    db.refresh(db_manager)
    return db_manager


def delete_manager(db: Session, manager_id: int) -> bool:
    db_manager = get_manager(db, manager_id)
    if not db_manager:
        return False
    db.delete(db_manager)
    db.commit()
    return True