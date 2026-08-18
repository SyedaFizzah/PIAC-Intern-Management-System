from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.intern import Intern
from app.services.documents.id_card import generate_id_card
from app.services.interns.qr_code import generate_and_save_qr_code

router = APIRouter(prefix="/interns", tags=["ID Cards"])


@router.get("/{intern_id}/id_card", response_class=FileResponse)
def get_intern_id_card(intern_id: int, db: Session = Depends(get_db)):
    """Generate (if needed) and stream the intern ID card PDF.

    - Ensures a QR code exists (generates and saves it if missing).
    - Requires the intern to have a saved `photo_path` or an uploaded photo in `PHOTOS_DIR`.
    """
    intern = db.query(Intern).filter(Intern.id == intern_id).first()
    if not intern:
        raise HTTPException(status_code=404, detail="Intern not found")

    try:
        if not getattr(intern, "qr_code_path", None) or not Path(getattr(intern, "qr_code_path", "")).exists():
            generate_and_save_qr_code(db, intern)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate QR code: {e}")

    if not getattr(intern, "photo_path", None):
        raise HTTPException(status_code=400, detail="Intern has no photo uploaded (photo_path missing)")

    try:
        pdf_path = generate_id_card(intern)
    except FileNotFoundError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate ID card: {e}")

    return FileResponse(str(pdf_path), media_type="application/pdf", filename=pdf_path.name)