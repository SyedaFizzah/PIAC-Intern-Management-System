from __future__ import annotations

import hashlib
import json
from pathlib import Path
from tempfile import TemporaryDirectory

import fitz  # PyMuPDF
from docx2pdf import convert as docx2pdf_convert
from docxtpl import DocxTemplate, InlineImage
from docx.shared import Mm
from PIL import Image, ImageOps
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph

from app.services.documents.base import (
    ID_CARD_DIR,
    PHOTOS_DIR,
    QR_CODE_DIR,
    TEMPLATE_DIR,
)

TEMPLATE_PATH = TEMPLATE_DIR / "id_card" / "id_card.docx"

TERMS_HEADING = "TERMS & CONDITIONS"
TERMS_BODY = (
    "<b>Identification:</b> Interns must carry their ID card at all times "
    "within company premises for security and verification.<br/><br/>"
    "<b>Usage:</b> The ID card is company property, strictly personal, and "
    "must not be shared, duplicated, or used for unauthorized purposes."
)

CARD_W = 2.125 * inch
CARD_H = 3.303 * inch
GAP = 2.0 * inch
PHOTO_W_MM = 22
PHOTO_H_MM = 28
PHOTO_CANVAS_PX = (660, 840)


def _resolve_qr_path(intern: dict) -> Path:
    explicit_qr = intern.get("qr_code_path") or intern.get("qr_code")
    if explicit_qr:
        return Path(explicit_qr)
    if not intern.get("intern_unique_id"):
        raise ValueError("intern_unique_id is required to locate a default QR code path")
    return QR_CODE_DIR / f"{intern['intern_unique_id']}.png"


def _resolve_photo_path(intern: dict) -> Path:
    explicit = (
        intern.get("intern_photo_path")
        or intern.get("photo_path")
        or intern.get("photo")
    )
    if explicit:
        return Path(explicit)

    unique = intern.get("intern_unique_id") or intern.get("unique_id")
    if not unique:
        raise ValueError(
            "intern_unique_id is required to locate a default photo in PHOTOS_DIR"
        )

    PHOTOS_DIR.mkdir(parents=True, exist_ok=True)
    matches = list(PHOTOS_DIR.glob(f"{unique}_*"))
    if matches:
        return matches[0]

    raise FileNotFoundError(f"No photo found for intern {unique} in {PHOTOS_DIR}")


def _intern_to_dict(intern: object | dict) -> dict:
    if isinstance(intern, dict):
        return dict(intern)

    department = getattr(intern, "department", None)
    department_label = ""
    if department is not None:
        # Intern-facing screens and generated ID cards use the compact
        # department code. Department Details still retains the full name.
        department_label = getattr(department, "code", None) or getattr(
            department, "name", ""
        )

    return {
        "intern_name": getattr(intern, "name", ""),
        "intern_unique_id": getattr(intern, "unique_id", ""),
        "intern_father_name": getattr(intern, "father_name", ""),
        "intern_cnic": getattr(intern, "cnic", "") or "",
        "intern_department": department_label,
        "intern_start_date": (
            intern.start_date.strftime("%d-%m-%Y")
            if getattr(intern, "start_date", None)
            else ""
        ),
        "intern_valid_until": (
            intern.valid_until.strftime("%d-%m-%Y")
            if getattr(intern, "valid_until", None)
            else ""
        ),
        "intern_photo_path": getattr(intern, "photo_path", None),
        "qr_code_path": getattr(intern, "qr_code_path", None),
    }


def _prepare_photo_for_card(photo_path: Path, out_dir: Path) -> Path:
    """Fit the full source photo into the fixed card frame without cropping."""
    out_dir.mkdir(parents=True, exist_ok=True)
    prepared_path = out_dir / f"{photo_path.stem}_id_card_fit.png"
    resampling = getattr(Image, "Resampling", Image).LANCZOS

    with Image.open(photo_path) as source:
        source = ImageOps.exif_transpose(source)
        if source.mode not in ("RGB", "RGBA"):
            source = source.convert("RGBA")

        fitted = ImageOps.contain(source, PHOTO_CANVAS_PX, method=resampling)
        canvas_image = Image.new("RGB", PHOTO_CANVAS_PX, "white")
        x = (PHOTO_CANVAS_PX[0] - fitted.width) // 2
        y = (PHOTO_CANVAS_PX[1] - fitted.height) // 2

        if fitted.mode == "RGBA":
            canvas_image.paste(fitted, (x, y), fitted)
        else:
            canvas_image.paste(fitted, (x, y))

        canvas_image.save(prepared_path, format="PNG", optimize=True)

    return prepared_path


def render_card_docx(
    intern: dict,
    out_dir: Path,
    template_path: Path | None = None,
) -> Path:
    if template_path is None:
        template_path = TEMPLATE_PATH

    if not template_path.exists():
        raise FileNotFoundError(f"Card template not found: {template_path}")

    out_dir.mkdir(parents=True, exist_ok=True)
    doc = DocxTemplate(str(template_path))

    photo_path = _resolve_photo_path(intern)
    qr_path = _resolve_qr_path(intern)

    if not photo_path.exists():
        raise FileNotFoundError(f"Photo not found: {photo_path}")
    if not qr_path.exists():
        raise FileNotFoundError(f"QR code not found: {qr_path}")

    fitted_photo_path = _prepare_photo_for_card(photo_path, out_dir)
    photo = InlineImage(
        doc,
        str(fitted_photo_path),
        width=Mm(PHOTO_W_MM),
        height=Mm(PHOTO_H_MM),
    )
    qr = InlineImage(doc, str(qr_path), width=Mm(18), height=Mm(18))

    context = {
        "intern_name": intern["intern_name"],
        "intern_unique_id": intern["intern_unique_id"],
        "intern_father_name": intern["intern_father_name"],
        "intern_cnic": intern["intern_cnic"],
        "intern_department": intern["intern_department"],
        "intern_start_date": intern["intern_start_date"],
        "intern_valid_until": intern["intern_valid_until"],
        "intern_photo_path": photo,
        "qr_code": qr,
    }

    doc.render(context)
    out_path = out_dir / f"{intern['intern_unique_id']}_id_card.docx"
    doc.save(str(out_path))
    return out_path


def convert_docx_to_pdf(docx_path: Path, out_dir: Path) -> Path:
    """Convert one rendered DOCX through Microsoft Word/docx2pdf."""
    pdf_path = out_dir / f"{docx_path.stem}.pdf"
    docx2pdf_convert(str(docx_path), str(pdf_path))
    if not pdf_path.exists():
        raise RuntimeError(f"docx2pdf did not produce {pdf_path}")
    return pdf_path


def pdf_pages_to_png(pdf_path: Path, out_dir: Path, dpi: int = 300) -> list[Path]:
    zoom = dpi / 72.0
    matrix = fitz.Matrix(zoom, zoom)
    pngs: list[Path] = []
    with fitz.open(str(pdf_path)) as doc:
        for index, page in enumerate(doc):
            pix = page.get_pixmap(matrix=matrix)
            png_path = out_dir / f"{pdf_path.stem}_page{index + 1}.png"
            pix.save(str(png_path))
            pngs.append(png_path)
    return pngs


def build_final_sheet(front_png: Path, back_png: Path, out_path: Path) -> Path:
    page_w, page_h = A4
    c = canvas.Canvas(str(out_path), pagesize=A4)

    top_margin = 0.5 * inch
    side_margin = 1.0 * inch
    total_w = CARD_W * 2 + GAP
    start_x = (page_w - total_w) / 2
    y = page_h - top_margin - CARD_H

    c.drawImage(
        ImageReader(str(front_png)), start_x, y, width=CARD_W, height=CARD_H
    )
    c.drawImage(
        ImageReader(str(back_png)),
        start_x + CARD_W + GAP,
        y,
        width=CARD_W,
        height=CARD_H,
    )

    c.setDash(3, 2)
    c.setLineWidth(0.75)
    c.line(
        start_x + CARD_W + GAP / 2,
        y,
        start_x + CARD_W + GAP / 2,
        y + CARD_H,
    )
    c.setDash()

    separator_y = y - 0.35 * inch
    c.setDash(4, 3)
    c.line(0.3 * inch, separator_y, page_w - 0.3 * inch, separator_y)
    c.setDash()

    heading_y = separator_y - 0.45 * inch
    c.setFont("Helvetica-Bold", 14)
    c.setFillColorRGB(0.7, 0, 0)
    c.drawString(side_margin, heading_y, TERMS_HEADING)
    c.setFillColorRGB(0, 0, 0)

    styles = getSampleStyleSheet()
    body_style = ParagraphStyle(
        "terms_body", parent=styles["Normal"], fontSize=10, leading=14
    )
    para = Paragraph(TERMS_BODY, body_style)
    text_w = page_w - 2 * side_margin
    _, text_h = para.wrap(text_w, page_h)
    para.drawOn(c, side_margin, heading_y - 0.25 * inch - text_h)

    c.save()
    return out_path


def _file_state(path: Path) -> dict:
    if not path.is_file():
        return {"path": str(path), "exists": False}
    stat = path.stat()
    return {
        "path": str(path),
        "exists": True,
        "size": stat.st_size,
        "mtime_ns": stat.st_mtime_ns,
    }


def _fingerprint(intern: dict, template_path: Path) -> str:
    photo_path = _resolve_photo_path(intern)
    qr_path = _resolve_qr_path(intern)
    payload = {
        "fields": {
            key: str(intern.get(key) or "")
            for key in (
                "intern_name",
                "intern_unique_id",
                "intern_father_name",
                "intern_cnic",
                "intern_department",
                "intern_start_date",
                "intern_valid_until",
            )
        },
        "photo": _file_state(photo_path),
        "qr": _file_state(qr_path),
        "template": _file_state(template_path),
        "layout_version": 2,
    }
    serialized = json.dumps(payload, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(serialized.encode("utf-8")).hexdigest()


def _metadata_path(final_pdf: Path) -> Path:
    return final_pdf.with_suffix(".meta.json")


def _cached_id_card(
    intern: dict,
    final_pdf: Path,
    template_path: Path,
) -> Path | None:
    metadata_path = _metadata_path(final_pdf)
    if not final_pdf.is_file() or final_pdf.stat().st_size == 0:
        return None
    if not metadata_path.is_file():
        return None

    try:
        metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
        if metadata.get("fingerprint") != _fingerprint(intern, template_path):
            return None
    except (OSError, ValueError, TypeError, json.JSONDecodeError):
        return None

    return final_pdf


def _write_metadata(final_pdf: Path, fingerprint: str) -> None:
    metadata_path = _metadata_path(final_pdf)
    temporary = metadata_path.with_name(metadata_path.name + ".tmp")
    temporary.write_text(
        json.dumps({"fingerprint": fingerprint}, indent=2),
        encoding="utf-8",
    )
    temporary.replace(metadata_path)


def generate_id_card(
    intern: object,
    out_dir: Path | None = None,
    template_path: Path | None = None,
    *,
    force: bool = False,
) -> Path:
    """Create one final ID-card PDF, reusing a valid cached copy when possible.

    The expensive part of this pipeline is Microsoft Word startup through
    docx2pdf. The fingerprint cache makes repeat downloads effectively instant
    when the intern data, photo, QR code and template have not changed.
    """
    intern_dict = _intern_to_dict(intern)
    template_path = Path(template_path or TEMPLATE_PATH)
    out_dir = Path(out_dir or ID_CARD_DIR)
    out_dir.mkdir(parents=True, exist_ok=True)

    unique_id = str(intern_dict.get("intern_unique_id") or "").strip()
    if not unique_id:
        raise ValueError("intern_unique_id is required to generate an ID card")

    final_pdf = out_dir / f"{unique_id}_id_card.pdf"
    fingerprint = _fingerprint(intern_dict, template_path)
    if not force:
        cached = _cached_id_card(intern_dict, final_pdf, template_path)
        if cached:
            return cached

    with TemporaryDirectory(
        prefix=f"{unique_id}_id_card_work_",
        dir=str(out_dir),
        ignore_cleanup_errors=True,
    ) as work_dir_name:
        work_dir = Path(work_dir_name)
        docx_path = render_card_docx(
            intern_dict, work_dir, template_path=template_path
        )
        card_pdf = convert_docx_to_pdf(docx_path, work_dir)
        pngs = pdf_pages_to_png(card_pdf, work_dir)

        if len(pngs) < 2:
            raise RuntimeError(
                f"Expected 2 pages in {card_pdf.name}, got {len(pngs)}"
            )

        staged_pdf = work_dir / final_pdf.name
        build_final_sheet(pngs[0], pngs[1], staged_pdf)
        if not staged_pdf.is_file() or staged_pdf.stat().st_size == 0:
            raise RuntimeError(f"ID card generation did not produce {staged_pdf}")

        staged_pdf.replace(final_pdf)

    if not final_pdf.is_file() or final_pdf.stat().st_size == 0:
        raise RuntimeError(f"ID card PDF was not created: {final_pdf}")

    _write_metadata(final_pdf, fingerprint)
    return final_pdf


def generate_id_cards_bulk(
    interns: list[object],
    out_dir: Path | None = None,
    template_path: Path | None = None,
) -> list[Path]:
    """Generate multiple ID cards with one Microsoft Word conversion session.

    Previously bulk generation called ``generate_id_card`` once per intern,
    which repeatedly launched Microsoft Word and multiplied the ~20 second
    startup cost. This implementation renders stale DOCX files first, converts
    the entire folder in one docx2pdf/Word session, and reuses valid cached PDFs.
    """
    if not interns:
        raise ValueError("Select at least one intern.")

    template_path = Path(template_path or TEMPLATE_PATH)
    out_dir = Path(out_dir or ID_CARD_DIR)
    out_dir.mkdir(parents=True, exist_ok=True)

    rows: list[tuple[dict, Path, str]] = []
    result_by_id: dict[str, Path] = {}

    for intern in interns:
        intern_dict = _intern_to_dict(intern)
        unique_id = str(intern_dict.get("intern_unique_id") or "").strip()
        if not unique_id:
            raise ValueError("Every selected intern must have a PIAC intern ID.")

        final_pdf = out_dir / f"{unique_id}_id_card.pdf"
        fingerprint = _fingerprint(intern_dict, template_path)
        cached = _cached_id_card(intern_dict, final_pdf, template_path)
        if cached:
            result_by_id[unique_id] = cached
        else:
            rows.append((intern_dict, final_pdf, fingerprint))

    if rows:
        with TemporaryDirectory(
            prefix="piac_bulk_id_cards_",
            dir=str(out_dir),
            ignore_cleanup_errors=True,
        ) as work_dir_name:
            work_dir = Path(work_dir_name)
            docx_dir = work_dir / "docx"
            pdf_dir = work_dir / "pdf"
            raster_dir = work_dir / "raster"
            final_dir = work_dir / "final"
            for directory in (docx_dir, pdf_dir, raster_dir, final_dir):
                directory.mkdir(parents=True, exist_ok=True)

            rendered: dict[str, Path] = {}
            for intern_dict, _, _ in rows:
                docx_path = render_card_docx(
                    intern_dict,
                    docx_dir,
                    template_path=template_path,
                )
                rendered[intern_dict["intern_unique_id"]] = docx_path

            # Directory-to-directory conversion lets docx2pdf keep one Word
            # application alive for the whole batch instead of one launch per card.
            docx2pdf_convert(str(docx_dir), str(pdf_dir), keep_active=False)

            staged_rows: list[tuple[str, Path, Path, str]] = []
            for intern_dict, final_pdf, fingerprint in rows:
                unique_id = intern_dict["intern_unique_id"]
                docx_path = rendered[unique_id]
                card_pdf = pdf_dir / f"{docx_path.stem}.pdf"
                if not card_pdf.is_file():
                    raise RuntimeError(
                        f"Bulk DOCX conversion did not produce {card_pdf.name}."
                    )

                intern_raster_dir = raster_dir / unique_id
                intern_raster_dir.mkdir(parents=True, exist_ok=True)
                pngs = pdf_pages_to_png(card_pdf, intern_raster_dir)
                if len(pngs) < 2:
                    raise RuntimeError(
                        f"Expected 2 pages in {card_pdf.name}, got {len(pngs)}"
                    )

                staged_pdf = final_dir / final_pdf.name
                build_final_sheet(pngs[0], pngs[1], staged_pdf)
                if not staged_pdf.is_file() or staged_pdf.stat().st_size == 0:
                    raise RuntimeError(
                        f"ID card generation did not produce {staged_pdf.name}."
                    )
                staged_rows.append(
                    (unique_id, staged_pdf, final_pdf, fingerprint)
                )

            # Publish all newly generated cards only after the complete batch
            # has rendered successfully.
            for unique_id, staged_pdf, final_pdf, fingerprint in staged_rows:
                staged_pdf.replace(final_pdf)
                _write_metadata(final_pdf, fingerprint)
                result_by_id[unique_id] = final_pdf

    return [
        result_by_id[_intern_to_dict(intern)["intern_unique_id"]]
        for intern in interns
    ]
