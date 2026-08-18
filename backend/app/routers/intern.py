from pathlib import Path
from typing import List, Optional, Type

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_admin
from app.models.admin import Admin
from app.models.department import Department
from app.models.intern import Intern
from app.models.manager import Manager
from app.models.mentor import Mentor
from app.models.supervisor import Supervisor
from app.schemas.intern import InternCreate, InternResponse, InternUpdate
from app.services.interns.unique_id import generate_unique_id_with_retry

router = APIRouter(prefix="/interns", tags=["Interns"])


def _validate_staff_member(
    db: Session,
    model: Type[Manager] | Type[Supervisor] | Type[Mentor],
    member_id: Optional[int],
    department_id: int,
    role_name: str,
) -> None:
    if member_id is None:
        return

    member = db.query(model).filter(model.id == member_id).first()
    if not member:
        raise HTTPException(
            status_code=400,
            detail=f"Selected {role_name.lower()} does not exist.",
        )
    if member.department_id != department_id:
        raise HTTPException(
            status_code=400,
            detail=f"Selected {role_name.lower()} does not belong to the selected department.",
        )


def _validate_department_assignments(
    db: Session,
    department_id: Optional[int],
    manager_id: Optional[int],
    supervisor_id: Optional[int],
    mentor_id: Optional[int],
) -> None:
    if department_id is None:
        raise HTTPException(status_code=400, detail="A department is required.")

    department = db.query(Department).filter(Department.id == department_id).first()
    if not department:
        raise HTTPException(status_code=400, detail="Selected department does not exist.")

    _validate_staff_member(db, Manager, manager_id, department_id, "Manager")
    _validate_staff_member(db, Supervisor, supervisor_id, department_id, "Supervisor")
    _validate_staff_member(db, Mentor, mentor_id, department_id, "Mentor")


@router.post("/", response_model=InternResponse)
def create_intern(
    payload: InternCreate,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    _validate_department_assignments(
        db,
        payload.department_id,
        payload.manager_id,
        payload.supervisor_id,
        payload.mentor_id,
    )

    intern = Intern(
        unique_id="TEMP",
        name=payload.name,
        father_name=payload.father_name,
        cnic=payload.cnic,
        gender=payload.gender,
        university=payload.university,
        discipline=payload.discipline,
        department_id=payload.department_id,
        project_name=payload.project_name,
        skills=payload.skills,
        start_date=payload.start_date,
        duration_weeks=payload.duration_weeks,
        valid_until=payload.valid_until,
        mentor_id=payload.mentor_id,
        supervisor_id=payload.supervisor_id,
        manager_id=payload.manager_id,
    )
    db.add(intern)
    db.flush()
    try:
        generate_unique_id_with_retry(db, intern)
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(exc))
    db.refresh(intern)
    return intern


@router.get("/", response_model=List[InternResponse])
def list_interns(db: Session = Depends(get_db)):
    return db.query(Intern).order_by(Intern.id.desc()).all()


@router.get("/{intern_id}", response_model=InternResponse)
def get_intern(intern_id: int, db: Session = Depends(get_db)):
    intern = db.query(Intern).filter(Intern.id == intern_id).first()
    if not intern:
        raise HTTPException(status_code=404, detail="Intern not found")
    return intern


@router.put("/{intern_id}", response_model=InternResponse)
def update_intern(
    intern_id: int,
    payload: InternUpdate,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    intern = db.query(Intern).filter(Intern.id == intern_id).first()
    if not intern:
        raise HTTPException(status_code=404, detail="Intern not found")

    update_data = payload.model_dump(exclude_unset=True)
    target_department_id = update_data.get("department_id", intern.department_id)
    target_manager_id = update_data.get("manager_id", intern.manager_id)
    target_supervisor_id = update_data.get("supervisor_id", intern.supervisor_id)
    target_mentor_id = update_data.get("mentor_id", intern.mentor_id)

    _validate_department_assignments(
        db,
        target_department_id,
        target_manager_id,
        target_supervisor_id,
        target_mentor_id,
    )

    for field, value in update_data.items():
        setattr(intern, field, value)

    db.add(intern)
    db.commit()
    db.refresh(intern)
    return intern


@router.delete("/{intern_id}")
def delete_intern(
    intern_id: int,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    intern = db.query(Intern).filter(Intern.id == intern_id).first()
    if not intern:
        raise HTTPException(status_code=404, detail="Intern not found")
    db.delete(intern)
    db.commit()
    return {"detail": "Intern deleted"}


@router.get("/{intern_id}/photo", response_class=FileResponse)
def get_intern_photo(intern_id: int, db: Session = Depends(get_db)):
    intern = db.query(Intern).filter(Intern.id == intern_id).first()
    if not intern:
        raise HTTPException(status_code=404, detail="Intern not found")
    if not intern.photo_path:
        raise HTTPException(status_code=404, detail="No photo uploaded for this intern")

    photo_path = Path(intern.photo_path)
    if not photo_path.exists():
        raise HTTPException(status_code=404, detail="Photo file not found on disk")

    return FileResponse(str(photo_path))
