from __future__ import annotations

import re
import shutil
import tempfile
from datetime import date, datetime, timezone
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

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
from app.services.documents.bulk import load_bulk_interns, missing_assignments
from app.services.documents.signatory import resolve_signatory

router = APIRouter(prefix="/security", tags=["Security Letters"])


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

    incomplete = []
    for intern in interns:
        missing = missing_assignments(intern)
        if missing:
            incomplete.append(f"{intern.unique_id} ({', '.join(missing)})")
    if incomplete:
        raise HTTPException(
            status_code=400,
            detail=(
                "Manager, Supervisor and Mentor must be assigned before "
                "security-letter generation. Incomplete: "
                + "; ".join(incomplete)
            ),
        )

    start_date = min(intern.start_date for intern in interns)
    end_date = max(intern.valid_until for intern in interns)

    package_dir = Path(tempfile.mkdtemp(prefix="piac-security-letter-"))
    zip_path: Path | None = None

    try:
        signatory = resolve_signatory(
            db,
            department_id=department_id,
            document_type="security",
            signatory_id=payload.signatory_id,
            include_signature=payload.include_signature,
        )

        mode = "signed" if payload.include_signature else "unsigned"
        file_stub = (
            f"Security_Letter_{_safe_filename_part(department.name)}_"
            f"{date.today().isoformat()}_{mode}"
        )

        docx_path, cnic_pdf_path = generate_security_letter(
            interns=interns,
            department=department.name,
            start_date=start_date,
            end_date=end_date,
            signatory=signatory,
            include_signature=payload.include_signature,
            output_dir=package_dir,
            file_stub=file_stub,
        )

        zip_path = package_dir / f"{file_stub}.zip"
        with ZipFile(zip_path, "w", compression=ZIP_DEFLATED) as archive:
            archive.write(docx_path, arcname=docx_path.name)
            archive.write(cnic_pdf_path, arcname=cnic_pdf_path.name)

        # Only mark interns after BOTH files and the final ZIP exist.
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
                    "security letter while this package was being generated. "
                    "Refresh the list and try again."
                ),
            )

        db.commit()
    except HTTPException:
        shutil.rmtree(package_dir, ignore_errors=True)
        raise
    except ValueError as exc:
        db.rollback()
        shutil.rmtree(package_dir, ignore_errors=True)
        raise HTTPException(status_code=400, detail=str(exc))
    except RuntimeError as exc:
        db.rollback()
        shutil.rmtree(package_dir, ignore_errors=True)
        raise HTTPException(status_code=500, detail=str(exc))
    except Exception:
        db.rollback()
        shutil.rmtree(package_dir, ignore_errors=True)
        raise

    return FileResponse(
        str(zip_path),
        media_type="application/zip",
        filename=zip_path.name,
        background=BackgroundTask(
            shutil.rmtree,
            package_dir,
            ignore_errors=True,
        ),
    )
