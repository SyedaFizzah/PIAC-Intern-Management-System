from datetime import date
from math import ceil
from pathlib import Path
from typing import List, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.crud.department_staff import get_default_supervisor
from app.crud.intern import (
    get_dashboard_filter_options,
    get_dashboard_interns,
    get_intern_form_options,
)
from app.database import get_db
from app.dependencies import get_current_admin
from app.models.admin import Admin
from app.models.department import Department
from app.models.department_staff import DepartmentStaff
from app.models.intern import Intern
from app.schemas.intern import (
    InternCreate,
    InternDashboardFilterOptions,
    InternDashboardPage,
    InternFormOptions,
    InternResponse,
    InternUpdate,
    InternVerificationResponse,
)
from app.services.interns.unique_id import generate_unique_id_with_retry

router = APIRouter(prefix="/interns", tags=["Interns"])


DASHBOARD_SORTS = Literal[
    "newest",
    "name_asc",
    "name_desc",
    "id_asc",
    "id_desc",
    "start_newest",
    "start_oldest",
    "expiring_soon",
    "end_latest",
]


def _validate_staff_member(
    db: Session,
    member_id: Optional[int],
    department_id: int,
    role_name: str,
) -> None:
    if member_id is None:
        return

    member = (
        db.query(DepartmentStaff)
        .filter(DepartmentStaff.id == member_id)
        .first()
    )
    if not member:
        raise HTTPException(
            status_code=400,
            detail=f"Selected {role_name.lower()} does not exist.",
        )
    if not member.active:
        raise HTTPException(
            status_code=400,
            detail=f"Selected {role_name.lower()} is inactive.",
        )
    if member.department_id != department_id:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Selected {role_name.lower()} does not belong to the "
                "selected department."
            ),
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
        raise HTTPException(
            status_code=400,
            detail="Selected department does not exist.",
        )

    _validate_staff_member(db, manager_id, department_id, "Manager")
    _validate_staff_member(db, supervisor_id, department_id, "Supervisor")
    _validate_staff_member(db, mentor_id, department_id, "Mentor")


@router.post("/", response_model=InternResponse)
def create_intern(
    payload: InternCreate,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    supervisor_id = payload.supervisor_id
    if supervisor_id is None:
        default_supervisor = get_default_supervisor(db, payload.department_id)
        supervisor_id = default_supervisor.id if default_supervisor else None

    _validate_department_assignments(
        db,
        payload.department_id,
        payload.manager_id,
        supervisor_id,
        payload.mentor_id,
    )

    intern = Intern(
        unique_id="TEMP",
        name=payload.name,
        father_name=payload.father_name,
        cnic=payload.cnic,
        gender=payload.gender,
        email=payload.email,
        mobile_number=payload.mobile_number,
        university=payload.university,
        discipline=payload.discipline,
        department_id=payload.department_id,
        project_name=payload.project_name,
        skills=payload.skills,
        start_date=payload.start_date,
        duration_weeks=payload.duration_weeks,
        valid_until=payload.valid_until,
        mentor_id=payload.mentor_id,
        supervisor_id=supervisor_id,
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


@router.get("/form-options", response_model=InternFormOptions)
def intern_form_options(
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    return get_intern_form_options(db)


@router.get("/dashboard/options", response_model=InternDashboardFilterOptions)
def dashboard_filter_options(
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    return get_dashboard_filter_options(db)


@router.get("/dashboard", response_model=InternDashboardPage)
def dashboard_interns(
    search: Optional[str] = Query(default=None, max_length=200),
    department: Optional[str] = Query(default=None, max_length=100),
    gender: Optional[str] = Query(default=None, max_length=30),
    university: Optional[str] = Query(default=None, max_length=200),
    sort: DASHBOARD_SORTS = "newest",
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=10, le=100),
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    items, total = get_dashboard_interns(
        db,
        search=search,
        department=department,
        gender=gender,
        university=university,
        sort=sort,
        page=page,
        page_size=page_size,
    )

    pages = ceil(total / page_size) if total else 0
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": pages,
    }


@router.get("/", response_model=List[InternResponse])
def list_interns(db: Session = Depends(get_db)):
    return db.query(Intern).order_by(Intern.id.desc()).all()


@router.get("/document-candidates")
def document_candidates(
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    """Return only the fields needed by document-generation workspaces."""
    interns = (
        db.query(Intern)
        .options(joinedload(Intern.department))
        .order_by(Intern.id.desc())
        .all()
    )

    # Fetch active staff counts once so the frontend can give contextual
    # remediation (configure department staff vs. assign existing staff)
    # without making one request per intern. SQL Server expects equality for
    # BIT columns rather than ``IS 1``.
    active_staff_counts = dict(
        db.query(
            DepartmentStaff.department_id,
            func.count(DepartmentStaff.id),
        )
        .filter(DepartmentStaff.active == True)  # noqa: E712
        .group_by(DepartmentStaff.department_id)
        .all()
    )

    items = []
    for intern in interns:
        missing_assignments = []
        if intern.manager_id is None:
            missing_assignments.append("Manager")
        if intern.supervisor_id is None:
            missing_assignments.append("Supervisor")
        if intern.mentor_id is None:
            missing_assignments.append("Mentor")

        cnic_path = Path(intern.cnic_path) if intern.cnic_path else None
        photo_path = Path(intern.photo_path) if intern.photo_path else None

        items.append(
            {
                "id": intern.id,
                "unique_id": intern.unique_id,
                "name": intern.name,
                "department_id": intern.department_id,
                "department_name": (
                    intern.department.name if intern.department else None
                ),
                "department_code": (
                    intern.department.code if intern.department else None
                ),
                "university": intern.university,
                "manager_id": intern.manager_id,
                "supervisor_id": intern.supervisor_id,
                "mentor_id": intern.mentor_id,
                "assignment_complete": not missing_assignments,
                "missing_assignments": missing_assignments,
                "active_department_staff_count": int(
                    active_staff_counts.get(intern.department_id, 0)
                ),
                "has_photo": bool(
                    photo_path and photo_path.exists() and photo_path.is_file()
                ),
                "has_cnic_document": bool(
                    cnic_path and cnic_path.exists() and cnic_path.is_file()
                ),
                "security_letter_issued_at": (
                    intern.security_letter_issued_at.isoformat()
                    if intern.security_letter_issued_at
                    else None
                ),
            }
        )

    return items


def _public_verification_status(intern: Intern) -> str:
    today = date.today()
    if intern.start_date and intern.start_date > today:
        return "Upcoming"
    if intern.valid_until and intern.valid_until < today:
        return "Completed"
    return "Ongoing"


@router.get("/verify/{unique_id}", response_model=InternVerificationResponse)
def verify_intern(unique_id: str, db: Session = Depends(get_db)):
    """Return only the non-sensitive fields shown after scanning an ID-card QR."""
    intern = (
        db.query(Intern)
        .options(joinedload(Intern.department))
        .filter(Intern.unique_id == unique_id)
        .first()
    )
    if not intern:
        raise HTTPException(status_code=404, detail="Intern verification record not found.")

    return {
        "unique_id": intern.unique_id,
        "name": intern.name,
        "department_name": intern.department.name if intern.department else "",
        "department_code": intern.department.code if intern.department else "",
        "university": intern.university,
        "gender": intern.gender,
        "skills": intern.skills,
        "project_name": intern.project_name,
        "start_date": intern.start_date,
        "valid_until": intern.valid_until,
        "status": _public_verification_status(intern),
    }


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
    department_changed = target_department_id != intern.department_id

    if department_changed:
        if "manager_id" not in update_data:
            update_data["manager_id"] = None
        if "mentor_id" not in update_data:
            update_data["mentor_id"] = None
        if "supervisor_id" not in update_data:
            default_supervisor = get_default_supervisor(db, target_department_id)
            update_data["supervisor_id"] = (
                default_supervisor.id if default_supervisor else None
            )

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

    stored_paths = [
        getattr(intern, "photo_path", None),
        getattr(intern, "cnic_path", None),
        getattr(intern, "university_id_card_path", None),
        getattr(intern, "CV_path", None),
        getattr(intern, "ID_card_path", None),
        getattr(intern, "qr_code_path", None),
    ]

    db.delete(intern)
    db.commit()

    for path_value in stored_paths:
        if not path_value:
            continue
        try:
            file_path = Path(path_value)
            if file_path.is_file():
                file_path.unlink()
        except OSError:
            pass

    return {"detail": "Intern deleted"}


@router.get("/{intern_id}/photo", response_class=FileResponse)
def get_intern_photo(intern_id: int, db: Session = Depends(get_db)):
    intern = db.query(Intern).filter(Intern.id == intern_id).first()
    if not intern:
        raise HTTPException(status_code=404, detail="Intern not found")
    if not intern.photo_path:
        raise HTTPException(
            status_code=404,
            detail="No photo uploaded for this intern",
        )

    photo_path = Path(intern.photo_path)
    if not photo_path.exists():
        raise HTTPException(status_code=404, detail="Photo file not found on disk")

    return FileResponse(str(photo_path))
