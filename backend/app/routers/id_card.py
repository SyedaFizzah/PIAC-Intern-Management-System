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
from app.services.documents.id_card import generate_id_card, generate_id_cards_bulk
from app.services.interns.qr_code import generate_and_save_qr_code

# No router prefix here so the existing individual URL stays unchanged while
# the bulk endpoint lives at /id-cards/bulk.
router = APIRouter(tags=["ID Cards"])


def _validate_id_card_prerequisites(interns: list[Intern]) -> None:
    missing_departments = [
        intern.unique_id for intern in interns if intern.department_id is None
    ]
    if missing_departments:
        raise ValueError(
            "A department is required before ID-card generation. Missing: "
            + ", ".join(missing_departments)
        )

    # A profile photograph is a rendering prerequisite, not a staff-assignment
    # prerequisite. Manager/Supervisor/Mentor are intentionally NOT required.
    missing_photos = [
        intern.unique_id
        for intern in interns
        if not intern.photo_path or not Path(intern.photo_path).is_file()
    ]
    if missing_photos:
        raise ValueError(
            "A profile photo is required before ID-card generation. Missing: "
            + ", ".join(missing_photos)
        )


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
            require_assignments=False,
        )
        _validate_id_card_prerequisites(interns)

        # Upgrade old text-only QR images to URL QR images. One database commit
        # is used for the whole batch instead of one commit per intern.
        for intern in interns:
            generate_and_save_qr_code(db, intern, commit=False)
        db.commit()

        # The bulk service renders all stale DOCX files first and converts the
        # folder in one Microsoft Word/docx2pdf session. This avoids paying the
        # Word startup cost separately for every selected intern.
        generated = generate_id_cards_bulk(interns)

        for intern, pdf_path in zip(interns, generated):
            intern.ID_card_path = str(pdf_path)
            db.add(intern)
        db.commit()

        zip_path = build_document_zip(generated, "PIAC_id_cards")
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc))
    except FileNotFoundError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        db.rollback()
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
def get_intern_id_card(
    intern_id: int,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    """Generate (or reuse a current cached copy of) the intern ID-card PDF."""
    intern = db.query(Intern).filter(Intern.id == intern_id).first()
    if not intern:
        raise HTTPException(status_code=404, detail="Intern not found")

    try:
        _validate_id_card_prerequisites([intern])
        # This is cheap after the first URL-QR upgrade because the QR service
        # reuses the current image when PUBLIC_FRONTEND_URL is unchanged.
        generate_and_save_qr_code(db, intern)
        pdf_path = generate_id_card(intern)
        intern.ID_card_path = str(pdf_path)
        db.add(intern)
        db.commit()
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc))
    except FileNotFoundError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate ID card: {exc}",
        )

    return FileResponse(
        str(pdf_path),
        media_type="application/pdf",
        filename=pdf_path.name,
    )
