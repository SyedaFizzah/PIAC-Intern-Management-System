from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.department import Department
from app.schemas.department import Department as DepartmentSchema, DepartmentCreate

router = APIRouter(prefix="/departments", tags=["Departments"])


@router.get("/", response_model=list[DepartmentSchema])
def list_departments(db: Session = Depends(get_db)):
    return db.query(Department).order_by(Department.name).all()


@router.post("/", response_model=DepartmentSchema)
def create_department(payload: DepartmentCreate, db: Session = Depends(get_db)):
    department = Department(
        name=payload.name,
        code=payload.code,
    )
    db.add(department)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="A department with that name or code already exists.",
        )
    db.refresh(department)
    return department