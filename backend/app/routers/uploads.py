import shutil
from pathlib import Path

from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.intern import Intern
from app.services.documents.base import (
    PHOTOS_DIR,
    CNIC_DIR,
    UNIVERSITY_ID_CARD_DIR,
    CV_DIR,
)

router = APIRouter(prefix="/uploads", tags=["Uploads"])


def _save_upload(upload: UploadFile, dest_dir: Path, filename: str) -> Path:
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest_path = dest_dir / filename
    with dest_path.open("wb") as out_f:
        shutil.copyfileobj(upload.file, out_f)
    return dest_path


def _delete_if_exists(path_str: str | None) -> None:
    """Remove a previously uploaded file, if one is recorded and still present."""
    if not path_str:
        return
    old_path = Path(path_str)
    if old_path.exists():
        old_path.unlink()


@router.post("/interns/{intern_id}/photo")
def upload_photo(intern_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    intern = db.query(Intern).filter(Intern.id == intern_id).first()
    if not intern:
        raise HTTPException(status_code=404, detail="Intern not found")

    _delete_if_exists(intern.photo_path)

    filename = f"{intern.unique_id or intern.id}_{file.filename}"
    dest = _save_upload(file, PHOTOS_DIR, filename)

    intern.photo_path = str(dest)
    db.commit()
    db.refresh(intern)

    return {"path": intern.photo_path}


@router.post("/interns/{intern_id}/cnic")
def upload_cnic(intern_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    intern = db.query(Intern).filter(Intern.id == intern_id).first()
    if not intern:
        raise HTTPException(status_code=404, detail="Intern not found")

    _delete_if_exists(intern.cnic_path)

    filename = f"{intern.unique_id or intern.id}_{file.filename}"
    dest = _save_upload(file, CNIC_DIR, filename)

    intern.cnic_path = str(dest)
    db.commit()
    db.refresh(intern)

    return {"path": intern.cnic_path}


@router.post("/interns/{intern_id}/cv")
def upload_cv(intern_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    intern = db.query(Intern).filter(Intern.id == intern_id).first()
    if not intern:
        raise HTTPException(status_code=404, detail="Intern not found")

    _delete_if_exists(intern.CV_path)

    filename = f"{intern.unique_id or intern.id}_{file.filename}"
    dest = _save_upload(file, CV_DIR, filename)

    intern.CV_path = str(dest)
    db.commit()
    db.refresh(intern)

    return {"path": intern.CV_path}


@router.post("/interns/{intern_id}/university-id-card")
def upload_university_id_card(intern_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    intern = db.query(Intern).filter(Intern.id == intern_id).first()
    if not intern:
        raise HTTPException(status_code=404, detail="Intern not found")

    _delete_if_exists(intern.university_id_card_path)

    filename = f"{intern.unique_id or intern.id}_{file.filename}"
    dest = _save_upload(file, UNIVERSITY_ID_CARD_DIR, filename)

    intern.university_id_card_path = str(dest)
    db.commit()
    db.refresh(intern)

    return {"path": intern.university_id_card_path}