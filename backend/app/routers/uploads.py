import re
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_admin
from app.models.admin import Admin
from app.models.intern import Intern
from app.services.documents.base import (
    CNIC_DIR,
    CV_DIR,
    PHOTOS_DIR,
    UNIVERSITY_ID_CARD_DIR,
)

router = APIRouter(prefix="/uploads", tags=["Uploads"])

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
IMAGE_OR_PDF_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".pdf"}
PHOTO_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
PDF_EXTENSIONS = {".pdf"}
CV_EXTENSIONS = {".pdf", ".doc", ".docx"}


def _get_intern_or_404(db: Session, intern_id: int) -> Intern:
    intern = db.query(Intern).filter(Intern.id == intern_id).first()
    if not intern:
        raise HTTPException(status_code=404, detail="Intern not found")
    return intern


def _safe_original_filename(upload: UploadFile) -> str:
    original = Path(upload.filename or "upload").name
    safe = re.sub(r"[^A-Za-z0-9._ -]+", "_", original).strip(" .")
    return safe or "upload"


def _save_upload(
    upload: UploadFile,
    dest_dir: Path,
    prefix: str,
    allowed_extensions: set[str],
    *,
    require_pdf_signature: bool = False,
) -> Path:
    safe_name = _safe_original_filename(upload)
    suffix = Path(safe_name).suffix.lower()

    if suffix not in allowed_extensions:
        allowed = ", ".join(sorted(allowed_extensions))
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type. Allowed types: {allowed}",
        )

    dest_dir.mkdir(parents=True, exist_ok=True)
    dest_path = dest_dir / f"{prefix}_{uuid4().hex[:8]}_{safe_name}"
    bytes_written = 0

    try:
        with dest_path.open("wb") as out_f:
            while True:
                chunk = upload.file.read(1024 * 1024)
                if not chunk:
                    break
                bytes_written += len(chunk)
                if bytes_written > MAX_UPLOAD_BYTES:
                    raise HTTPException(
                        status_code=413,
                        detail="File is too large. Maximum upload size is 10 MB.",
                    )
                out_f.write(chunk)
    except Exception:
        if dest_path.exists():
            dest_path.unlink()
        raise

    if require_pdf_signature:
        try:
            with dest_path.open("rb") as stored_file:
                if stored_file.read(5) != b"%PDF-":
                    raise HTTPException(
                        status_code=400,
                        detail="CNIC document must be a valid PDF file.",
                    )
        except Exception:
            if dest_path.exists():
                dest_path.unlink()
            raise

    return dest_path


def _delete_if_exists(path_str: str | None) -> None:
    """Remove a previously uploaded file, if one is recorded and still present."""
    if not path_str:
        return
    old_path = Path(path_str)
    if old_path.exists() and old_path.is_file():
        old_path.unlink()


def _stored_file_response(path_str: str | None, missing_message: str) -> FileResponse:
    if not path_str:
        raise HTTPException(status_code=404, detail=missing_message)

    file_path = Path(path_str)
    if not file_path.exists() or not file_path.is_file():
        raise HTTPException(status_code=404, detail="Stored file was not found on disk")

    return FileResponse(str(file_path), filename=file_path.name)


@router.post("/interns/{intern_id}/photo")
def upload_photo(
    intern_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    intern = _get_intern_or_404(db, intern_id)
    old_path = intern.photo_path

    dest = _save_upload(
        file,
        PHOTOS_DIR,
        intern.unique_id or str(intern.id),
        PHOTO_EXTENSIONS,
    )

    intern.photo_path = str(dest)
    try:
        db.commit()
    except Exception:
        db.rollback()
        _delete_if_exists(str(dest))
        raise
    _delete_if_exists(old_path)
    db.refresh(intern)
    return {"path": intern.photo_path}


@router.post("/interns/{intern_id}/cnic")
def upload_cnic(
    intern_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    intern = _get_intern_or_404(db, intern_id)
    old_path = intern.cnic_path

    dest = _save_upload(
        file,
        CNIC_DIR,
        intern.unique_id or str(intern.id),
        PDF_EXTENSIONS,
        require_pdf_signature=True,
    )

    intern.cnic_path = str(dest)
    try:
        db.commit()
    except Exception:
        db.rollback()
        _delete_if_exists(str(dest))
        raise
    _delete_if_exists(old_path)
    db.refresh(intern)
    return {"path": intern.cnic_path}


@router.get("/interns/{intern_id}/cnic")
def download_cnic(
    intern_id: int,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    intern = _get_intern_or_404(db, intern_id)
    return _stored_file_response(intern.cnic_path, "No CNIC PDF uploaded for this intern")


@router.post("/interns/{intern_id}/cv")
def upload_cv(
    intern_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    intern = _get_intern_or_404(db, intern_id)
    old_path = intern.CV_path

    dest = _save_upload(
        file,
        CV_DIR,
        intern.unique_id or str(intern.id),
        CV_EXTENSIONS,
    )

    intern.CV_path = str(dest)
    try:
        db.commit()
    except Exception:
        db.rollback()
        _delete_if_exists(str(dest))
        raise
    _delete_if_exists(old_path)
    db.refresh(intern)
    return {"path": intern.CV_path}


@router.get("/interns/{intern_id}/cv")
def download_cv(
    intern_id: int,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    intern = _get_intern_or_404(db, intern_id)
    return _stored_file_response(intern.CV_path, "No CV uploaded for this intern")


@router.post("/interns/{intern_id}/university-id-card")
def upload_university_id_card(
    intern_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    intern = _get_intern_or_404(db, intern_id)
    old_path = intern.university_id_card_path

    dest = _save_upload(
        file,
        UNIVERSITY_ID_CARD_DIR,
        intern.unique_id or str(intern.id),
        IMAGE_OR_PDF_EXTENSIONS,
    )

    intern.university_id_card_path = str(dest)
    try:
        db.commit()
    except Exception:
        db.rollback()
        _delete_if_exists(str(dest))
        raise
    _delete_if_exists(old_path)
    db.refresh(intern)
    return {"path": intern.university_id_card_path}


@router.get("/interns/{intern_id}/university-id-card")
def download_university_id_card(
    intern_id: int,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    intern = _get_intern_or_404(db, intern_id)
    return _stored_file_response(
        intern.university_id_card_path,
        "No university ID card uploaded for this intern",
    )
