from __future__ import annotations

import os
from pathlib import Path
from urllib.parse import quote

import qrcode
from sqlalchemy.orm import Session

from app.services.documents.base import QR_CODE_DIR


def _public_frontend_url() -> str:
    """Frontend origin embedded in intern QR codes.

    For a phone/scanner to open the page, this value must be reachable from
    that device (a deployed HTTPS origin or the laptop's LAN address during a
    local demo). Example: http://192.168.1.25:5174
    """
    return (
        os.getenv("PUBLIC_FRONTEND_URL")
        or os.getenv("PIAC_PUBLIC_FRONTEND_URL")
        or "http://localhost:5173"
    ).strip().rstrip("/")


def verification_url_for_intern(intern) -> str:
    unique_id = str(getattr(intern, "unique_id", "") or "").strip()
    if not unique_id:
        raise ValueError("Intern must have a PIAC unique ID before QR generation.")
    return f"{_public_frontend_url()}/verify/{quote(unique_id, safe='')}"


def _url_sidecar(qr_path: Path) -> Path:
    return qr_path.with_suffix(".url.txt")


def _qr_is_current(qr_path: Path, expected_url: str) -> bool:
    sidecar = _url_sidecar(qr_path)
    if not qr_path.is_file() or qr_path.stat().st_size == 0 or not sidecar.is_file():
        return False
    try:
        return sidecar.read_text(encoding="utf-8").strip() == expected_url
    except OSError:
        return False


def generate_and_save_qr_code(
    db: Session,
    intern,
    *,
    commit: bool = True,
) -> Path:
    """Generate a URL QR and save its path on the intern record.

    Existing URL QR images are reused when the target URL is unchanged. Older
    text-only QR images have no sidecar metadata, so the next ID-card generation
    automatically replaces them with the new verification URL QR.
    """
    verification_url = verification_url_for_intern(intern)
    QR_CODE_DIR.mkdir(parents=True, exist_ok=True)

    qr_path = QR_CODE_DIR / f"{intern.unique_id}.png"
    sidecar = _url_sidecar(qr_path)

    if not _qr_is_current(qr_path, verification_url):
        temporary_qr = qr_path.with_name(f".{qr_path.stem}.tmp.png")
        temporary_sidecar = sidecar.with_name(f".{sidecar.name}.tmp")

        image = qrcode.make(verification_url)
        image.save(temporary_qr, format="PNG")
        temporary_sidecar.write_text(verification_url, encoding="utf-8")

        temporary_qr.replace(qr_path)
        temporary_sidecar.replace(sidecar)

    intern.qr_code_path = str(qr_path)
    db.add(intern)

    if commit:
        try:
            db.commit()
            db.refresh(intern)
        except Exception:
            db.rollback()
            raise
    else:
        db.flush()

    return qr_path


def generate_qr_code(db: Session, intern) -> Path:
    """Backward-compatible alias used by older project code."""
    return generate_and_save_qr_code(db, intern)
