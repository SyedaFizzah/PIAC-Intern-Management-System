from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_admin
from app.models.admin import Admin
from app.models.intern import Intern
from app.schemas.document_bulk import BulkIdCardRequest
from app.services.documents.bulk import (
    build_document_zip,
    load_bulk_interns,
    remove_generated_zip,
)
from app.services.documents.id_card import generate_id_card
from app.services.interns.qr_code import generate_and_save_qr_code

# No router prefix here so the existing individual URL can stay exactly the
# same while the bulk endpoint lives at /id-cards/bulk and avoids conflicts
# with /interns/{intern_id}.
router = APIRouter(tags=["ID Cards"])


@router.post("/id-cards/bulk")
def create_bulk_id_cards(
    payload: BulkIdCardRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    try:
        interns = load_bulk_interns(
            db,
            payload.intern_ids,
            require_assignments=True,
        )

        missing_photos = [
            intern.unique_id
            for intern in interns
            if not intern.photo_path
            or not Path(intern.photo_path).exists()
        ]
        if missing_photos:
            raise ValueError(
                "A profile photo is required before bulk ID-card generation. "
                "Missing: " + ", ".join(missing_photos)
            )

        generated = []
        for intern in interns:
            if (
                not getattr(intern, "qr_code_path", None)
                or not Path(getattr(intern, "qr_code_path", "")).exists()
            ):
                generate_and_save_qr_code(db, intern)

            generated.append(generate_id_card(intern))

        zip_path = build_document_zip(generated, "PIAC_id_cards")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except FileNotFoundError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate bulk ID cards: {exc}",
        )

    background_tasks.add_task(remove_generated_zip, zip_path)
    return FileResponse(
        str(zip_path),
        media_type="application/zip",
        filename=zip_path.name,
        background=background_tasks,
    )


@router.get("/interns/{intern_id}/id_card", response_class=FileResponse)
def get_intern_id_card(intern_id: int, db: Session = Depends(get_db)):
    """Generate (if needed) and stream the intern ID card PDF."""
    intern = db.query(Intern).filter(Intern.id == intern_id).first()
    if not intern:
        raise HTTPException(status_code=404, detail="Intern not found")

    try:
        if (
            not getattr(intern, "qr_code_path", None)
            or not Path(getattr(intern, "qr_code_path", "")).exists()
        ):
            generate_and_save_qr_code(db, intern)
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate QR code: {exc}",
        )

    if not getattr(intern, "photo_path", None):
        raise HTTPException(
            status_code=400,
            detail="Intern has no photo uploaded (photo_path missing)",
        )

    try:
        pdf_path = generate_id_card(intern)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate ID card: {exc}",
        )

    return FileResponse(
        str(pdf_path),
        media_type="application/pdf",
        filename=pdf_path.name,
    )
