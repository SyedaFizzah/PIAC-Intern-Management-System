from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import get_current_admin
from app.models.department import Department
from app.models.mentor import Mentor
from app.schemas.mentor import MentorCreate, MentorResponse

router = APIRouter(
    prefix="/mentors",
    tags=["Mentors"],
    dependencies=[Depends(get_current_admin)],
)


def _get_department(db: Session, department_id: int) -> Department:
    department = db.query(Department).filter(Department.id == department_id).first()
    if not department:
        raise HTTPException(status_code=400, detail="Selected department does not exist.")
    return department


@router.get("/", response_model=list[MentorResponse])
def list_mentors(db: Session = Depends(get_db)):
    return (
        db.query(Mentor)
        .options(joinedload(Mentor.department))
        .order_by(Mentor.name.asc())
        .all()
    )


@router.post("/", response_model=MentorResponse, status_code=status.HTTP_201_CREATED)
def create_mentor(payload: MentorCreate, db: Session = Depends(get_db)):
    _get_department(db, payload.department_id)

    mentor = Mentor(
        name=payload.name.strip(),
        designation=payload.designation.strip(),
        department_id=payload.department_id,
    )
    if not mentor.name or not mentor.designation:
        raise HTTPException(status_code=400, detail="Name and designation are required.")

    db.add(mentor)
    db.commit()
    db.refresh(mentor)
    return mentor


@router.put("/{mentor_id}", response_model=MentorResponse)
def update_mentor(
    mentor_id: int,
    payload: MentorCreate,
    db: Session = Depends(get_db),
):
    mentor = db.query(Mentor).filter(Mentor.id == mentor_id).first()
    if not mentor:
        raise HTTPException(status_code=404, detail="Mentor not found.")

    _get_department(db, payload.department_id)
    if payload.department_id != mentor.department_id and mentor.interns:
        raise HTTPException(
            status_code=409,
            detail="This mentor is assigned to interns. Reassign those interns before changing the department.",
        )

    name = payload.name.strip()
    designation = payload.designation.strip()
    if not name or not designation:
        raise HTTPException(status_code=400, detail="Name and designation are required.")

    mentor.name = name
    mentor.designation = designation
    mentor.department_id = payload.department_id
    db.commit()
    db.refresh(mentor)
    return mentor


@router.delete("/{mentor_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_mentor(mentor_id: int, db: Session = Depends(get_db)):
    mentor = (
        db.query(Mentor)
        .options(joinedload(Mentor.interns))
        .filter(Mentor.id == mentor_id)
        .first()
    )
    if not mentor:
        raise HTTPException(status_code=404, detail="Mentor not found.")
    if mentor.interns:
        raise HTTPException(
            status_code=409,
            detail="This mentor is assigned to interns. Reassign those interns before deleting the mentor.",
        )

    db.delete(mentor)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
