from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_admin
from app.models.admin import Admin
from app.models.intern import Intern
from app.schemas.department_staff import DocumentGenerationRequest
from app.schemas.document_bulk import BulkDocumentGenerationRequest
from app.services.documents import generate_offer_letter
from app.services.documents.bulk import (
    build_document_zip,
    load_bulk_interns,
    missing_assignments,
    remove_generated_zip,
    resolve_bulk_signatories,
)
from app.services.documents.signatory import resolve_signatory

router = APIRouter(prefix="/offer-letter", tags=["Offer Letters"])


@router.post("/bulk")
def create_bulk_offer_letters(
    payload: BulkDocumentGenerationRequest,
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
        signatories = resolve_bulk_signatories(
            db,
            interns=interns,
            document_type="offer",
            selections=payload.signatories,
            include_signature=payload.include_signature,
        )

        generated = [
            generate_offer_letter(
                db,
                intern.id,
                signatory=signatories[intern.department_id],
                include_signature=payload.include_signature,
            )
            for intern in interns
        ]
        zip_path = build_document_zip(generated, "PIAC_offer_letters")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except FileNotFoundError as exc:
        raise HTTPException(status_code=500, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc))

    background_tasks.add_task(remove_generated_zip, zip_path)
    return FileResponse(
        path=zip_path,
        media_type="application/zip",
        filename=zip_path.name,
        background=background_tasks,
    )


@router.post("/{intern_id}")
def create_offer_letter(
    intern_id: int,
    payload: DocumentGenerationRequest,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    intern = db.query(Intern).filter(Intern.id == intern_id).first()
    if not intern:
        raise HTTPException(status_code=404, detail="Intern not found.")

    missing = missing_assignments(intern)
    if missing:
        raise HTTPException(
            status_code=400,
            detail=(
                "Manager, Supervisor and Mentor must be assigned before "
                "generating this document. Missing: " + ", ".join(missing)
            ),
        )

    try:
        signatory = resolve_signatory(
            db,
            department_id=intern.department_id,
            document_type="offer",
            signatory_id=payload.signatory_id,
            include_signature=payload.include_signature,
        )
        docx_path = generate_offer_letter(
            db,
            intern_id,
            signatory=signatory,
            include_signature=payload.include_signature,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except FileNotFoundError as exc:
        raise HTTPException(status_code=500, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc))

    return FileResponse(
        path=docx_path,
        media_type=(
            "application/vnd.openxmlformats-officedocument."
            "wordprocessingml.document"
        ),
        filename=docx_path.name,
    )
