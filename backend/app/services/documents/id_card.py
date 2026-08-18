from pathlib import Path

import fitz  # PyMuPDF
from docx2pdf import convert as docx2pdf_convert
from docxtpl import DocxTemplate, InlineImage
from docx.shared import Mm
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import inch
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.platypus import Paragraph
from reportlab.pdfgen import canvas

from app.services.documents.base import ID_CARD_DIR, QR_CODE_DIR, TEMPLATE_DIR, PHOTOS_DIR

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


def _resolve_qr_path(intern: dict) -> Path:
    explicit_qr = intern.get("qr_code_path") or intern.get("qr_code")
    if explicit_qr:
        return Path(explicit_qr)
    if not intern.get("intern_unique_id"):
        raise ValueError("intern_unique_id is required to locate a default QR code path")
    return QR_CODE_DIR / f"{intern['intern_unique_id']}.png"


def _resolve_photo_path(intern: dict) -> Path:
    """Resolve the intern photo path.

    Preference order:
      1. explicit `intern_photo_path` or `photo_path` or `photo` in the dict
      2. search `PHOTOS_DIR` for files starting with `{unique_id}_`
    """
    explicit = intern.get("intern_photo_path") or intern.get("photo_path") or intern.get("photo")
    if explicit:
        return Path(explicit)

    unique = intern.get("intern_unique_id") or intern.get("unique_id")
    if not unique:
        raise ValueError("intern_unique_id is required to locate a default photo in PHOTOS_DIR")

    PHOTOS_DIR.mkdir(parents=True, exist_ok=True)
    matches = list(PHOTOS_DIR.glob(f"{unique}_*"))
    if matches:
        return matches[0]

    raise FileNotFoundError(f"No photo found for intern {unique} in {PHOTOS_DIR}")


def render_card_docx(intern: dict, out_dir: Path, template_path: Path | None = None) -> Path:
    """Render the ID card DOCX for the given intern."""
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
        raise FileNotFoundError(
            f"QR code not found: {qr_path}. Generate it with app.services.interns.qr_code.generate_qr_code or set qr_code_path."
        )

    photo = InlineImage(doc, str(photo_path), width=Mm(22), height=Mm(28))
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
    """Convert a rendered DOCX to PDF via docx2pdf."""
    pdf_path = out_dir / f"{docx_path.stem}.pdf"
    docx2pdf_convert(str(docx_path), str(pdf_path))
    if not pdf_path.exists():
        raise RuntimeError(f"docx2pdf did not produce {pdf_path}")
    return pdf_path


def pdf_pages_to_png(pdf_path: Path, out_dir: Path, dpi: int = 300) -> list[Path]:
    """Rasterize each PDF page to PNG using PyMuPDF."""
    zoom = dpi / 72.0
    matrix = fitz.Matrix(zoom, zoom)
    pngs = []
    with fitz.open(str(pdf_path)) as doc:
        for index, page in enumerate(doc):
            pix = page.get_pixmap(matrix=matrix)
            png_path = out_dir / f"{pdf_path.stem}_page{index + 1}.png"
            pix.save(str(png_path))
            pngs.append(png_path)
    return pngs


def build_final_sheet(front_png: Path, back_png: Path, out_path: Path) -> Path:
    """Compose the final A4 PDF with the card images and instructions below."""
    page_w, page_h = A4
    c = canvas.Canvas(str(out_path), pagesize=A4)

    top_margin = 0.5 * inch
    side_margin = 1.0 * inch
    total_w = CARD_W * 2 + GAP
    start_x = (page_w - total_w) / 2
    y = page_h - top_margin - CARD_H

    c.drawImage(ImageReader(str(front_png)), start_x, y, width=CARD_W, height=CARD_H)
    c.drawImage(ImageReader(str(back_png)), start_x + CARD_W + GAP, y, width=CARD_W, height=CARD_H)

    c.setDash(3, 2)
    c.setLineWidth(0.75)
    c.line(start_x + CARD_W + GAP / 2, y, start_x + CARD_W + GAP / 2, y + CARD_H)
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
    body_style = ParagraphStyle("terms_body", parent=styles["Normal"], fontSize=10, leading=14)
    para = Paragraph(TERMS_BODY, body_style)
    text_w = page_w - 2 * side_margin
    _, text_h = para.wrap(text_w, page_h)
    para.drawOn(c, side_margin, heading_y - 0.25 * inch - text_h)

    c.save()
    return out_path


def generate_id_card(intern: object, out_dir: Path | None = None, template_path: Path | None = None) -> Path:
    """Create the ID card document and a final PDF with instructions.

    Accepts either a dict (legacy) or an `Intern` model instance. When a model
    is provided, fields are inferred from the model and passed through to the
    same rendering pipeline.
    """
    if not isinstance(intern, dict):
        model = intern
        intern_dict = {
            "intern_name": getattr(model, "name", ""),
            "intern_unique_id": getattr(model, "unique_id", ""),
            "intern_father_name": getattr(model, "father_name", ""),
            "intern_cnic": getattr(model, "cnic", "") or "",
            "intern_department": (model.department.name if getattr(model, "department", None) else ""),
            "intern_start_date": (model.start_date.strftime("%d-%m-%Y") if getattr(model, "start_date", None) else ""),
            "intern_valid_until": (model.valid_until.strftime("%d-%m-%Y") if getattr(model, "valid_until", None) else ""),
            "intern_photo_path": getattr(model, "photo_path", None),
            "qr_code_path": getattr(model, "qr_code_path", None),
        }
    else:
        intern_dict = intern

    if out_dir is None:
        out_dir = ID_CARD_DIR
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    docx_path = render_card_docx(intern_dict, out_dir, template_path=template_path)
    card_pdf = convert_docx_to_pdf(docx_path, out_dir)
    pngs = pdf_pages_to_png(card_pdf, out_dir)

    if len(pngs) < 2:
        raise RuntimeError(f"Expected 2 pages in {card_pdf.name}, got {len(pngs)}")

    front_png, back_png = pngs[0], pngs[1]
    final_pdf = out_dir / f"{intern_dict.get('intern_unique_id','unknown')}_id_card.pdf"
    build_final_sheet(front_png, back_png, final_pdf)

    docx_path.unlink(missing_ok=True)
    card_pdf.unlink(missing_ok=True)
    for png_path in pngs:
        png_path.unlink(missing_ok=True)

    return final_pdf