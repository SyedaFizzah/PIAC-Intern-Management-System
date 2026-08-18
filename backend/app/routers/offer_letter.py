from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.services.documents import generate_offer_letter
from app.database import get_db
from app.dependencies import get_current_admin
from app.models.admin import Admin

router = APIRouter(prefix="/offer-letter", tags=["Offer Letters"])


@router.post("/{intern_id}")
def create_offer_letter(
    intern_id: int,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    try:
        docx_path = generate_offer_letter(db, intern_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))

    return FileResponse(
        path=docx_path,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        filename=docx_path.name,
    )