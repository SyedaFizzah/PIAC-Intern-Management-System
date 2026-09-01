from __future__ import annotations

import re
import shutil
import tempfile
from datetime import date, datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from starlette.background import BackgroundTask

from app.database import get_db
from app.dependencies import get_current_admin
from app.models.admin import Admin
from app.models.department import Department
from app.models.intern import Intern
from app.schemas.document_bulk import SecurityLetterGenerationRequest
from app.services.documents import generate_security_letter
from app.services.documents.bulk import load_bulk_interns
from app.services.documents.signatory import resolve_signatory

router = APIRouter(prefix="/security", tags=["Security Letters"])

DOCX_MEDIA_TYPE = (
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
)


def _safe_filename_part(value: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_-]+", "_", (value or "").strip())
    return cleaned.strip("_") or "Department"


@router.post("/department/{department_id}")
def create_security_letter(
    department_id: int,
    payload: SecurityLetterGenerationRequest,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    department = (
        db.query(Department)
        .filter(Department.id == department_id)
        .first()
    )
    if not department:
        raise HTTPException(status_code=404, detail="Department not found.")

    try:
        interns = load_bulk_interns(
            db,
            payload.intern_ids,
            require_assignments=False,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    if len(interns) > 15:
        raise HTTPException(
            status_code=400,
            detail="A security letter can contain a maximum of 15 interns.",
        )

    wrong_department = [
        intern.unique_id
        for intern in interns
        if intern.department_id != department_id
    ]
    if wrong_department:
        raise HTTPException(
            status_code=400,
            detail=(
                "All interns on one security letter must belong to the same "
                "department. Wrong department: "
                + ", ".join(wrong_department)
            ),
        )

    already_issued = [
        intern.unique_id
        for intern in interns
        if intern.security_letter_issued_at is not None
    ]
    if already_issued:
        raise HTTPException(
            status_code=409,
            detail=(
                "These interns have already been included in a security "
                "letter and cannot be included again: "
                + ", ".join(already_issued)
            ),
        )

    # Security letters are department-specific, but intern assignment roles are
    # intentionally not prerequisites. Manager/Supervisor/Mentor are required
    # only for Offer Letters and Certificates.

    start_date = min(intern.start_date for intern in interns)
    end_date = max(intern.valid_until for intern in interns)

    output_dir = Path(tempfile.mkdtemp(prefix="piac-security-letter-"))
    docx_path: Path | None = None

    try:
        signatory = resolve_signatory(
            db,
            department_id=department_id,
            document_type="security",
            signatory_id=payload.signatory_id,
            include_signature=payload.include_signature,
        )

        mode = "signed" if payload.include_signature else "unsigned"
        department_label = department.code or department.name
        file_stub = (
            f"Security_Letter_{_safe_filename_part(department_label)}_"
            f"{date.today().isoformat()}_{mode}"
        )

        docx_path = generate_security_letter(
            interns=interns,
            department=department.name,
            start_date=start_date,
            end_date=end_date,
            signatory=signatory,
            include_signature=payload.include_signature,
            output_dir=output_dir,
            file_stub=file_stub,
        )

        if not docx_path.is_file() or docx_path.stat().st_size == 0:
            raise RuntimeError("Security Letter generation did not produce a DOCX file.")

        # Mark issuance only after the official DOCX exists successfully.
        issued_at = datetime.now(timezone.utc)
        selected_ids = [intern.id for intern in interns]
        updated = (
            db.query(Intern)
            .filter(
                Intern.id.in_(selected_ids),
                Intern.security_letter_issued_at.is_(None),
            )
            .update(
                {Intern.security_letter_issued_at: issued_at},
                synchronize_session=False,
            )
        )

        if updated != len(selected_ids):
            db.rollback()
            raise HTTPException(
                status_code=409,
                detail=(
                    "One or more selected interns were added to another "
                    "security letter while this document was being generated. "
                    "Refresh the list and try again."
                ),
            )

        db.commit()
    except HTTPException:
        shutil.rmtree(output_dir, ignore_errors=True)
        raise
    except ValueError as exc:
        db.rollback()
        shutil.rmtree(output_dir, ignore_errors=True)
        raise HTTPException(status_code=400, detail=str(exc))
    except (FileNotFoundError, RuntimeError) as exc:
        db.rollback()
        shutil.rmtree(output_dir, ignore_errors=True)
        raise HTTPException(status_code=500, detail=str(exc))
    except Exception:
        db.rollback()
        shutil.rmtree(output_dir, ignore_errors=True)
        raise

    return FileResponse(
        str(docx_path),
        media_type=DOCX_MEDIA_TYPE,
        filename=docx_path.name,
        background=BackgroundTask(
            shutil.rmtree,
            output_dir,
            ignore_errors=True,
        ),
    )
