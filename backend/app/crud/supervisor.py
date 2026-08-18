from typing import List, Optional

from sqlalchemy.orm import Session

from app.models.supervisor import Supervisor
from app.schemas.supervisor import SupervisorCreate


def get_supervisor(db: Session, supervisor_id: int) -> Optional[Supervisor]:
    return db.query(Supervisor).filter(Supervisor.id == supervisor_id).first()


def get_supervisors(db: Session, skip: int = 0, limit: int = 100) -> List[Supervisor]:
    return db.query(Supervisor).offset(skip).limit(limit).all()


def create_supervisor(db: Session, supervisor: SupervisorCreate) -> Supervisor:
    db_supervisor = Supervisor(**supervisor.model_dump())
    db.add(db_supervisor)
    db.commit()
    db.refresh(db_supervisor)
    return db_supervisor


def delete_supervisor(db: Session, supervisor_id: int) -> bool:
    db_supervisor = get_supervisor(db, supervisor_id)
    if not db_supervisor:
        return False
    db.delete(db_supervisor)
    db.commit()
    return True