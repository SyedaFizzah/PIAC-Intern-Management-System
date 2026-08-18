from datetime import date
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_admin
from app.models.admin import Admin
from app.models.department import Department
from app.models.intern import Intern
from app.services.documents import generate_security_letter

router = APIRouter(prefix="/security", tags=["Security Letters"])


@router.post("/department/{department_id}")
def create_security_letter(
    department_id: int,
    start_date: date = Query(...),
    end_date: date = Query(...),
    max_interns: int = Query(15, ge=1, le=15),
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    """Generate a security letter (PDF) covering up to `max_interns` interns
    in the given department, for the internship period start_date - end_date.
    """
    dept = db.query(Department).filter(Department.id == department_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")

    interns = (
        db.query(Intern)
        .filter(Intern.department_id == department_id)
        .limit(max_interns)
        .all()
    )
    if not interns:
        raise HTTPException(status_code=404, detail="No interns found for department")

    try:
        pdf_path = generate_security_letter(
            interns=interns,
            department=dept.name,
            start_date=start_date,
            end_date=end_date,
            session=db,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=500, detail=str(e))

    pdf_path = Path(pdf_path)
    return FileResponse(str(pdf_path), media_type="application/pdf", filename=pdf_path.name)