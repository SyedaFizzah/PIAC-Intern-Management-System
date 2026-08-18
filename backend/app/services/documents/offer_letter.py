from datetime import datetime
from pathlib import Path

from docxtpl import DocxTemplate
from sqlalchemy.orm import Session

from app.services.documents.base import TEMPLATE_DIR, OFFER_LETTER_DIR

TEMPLATE_PATH = TEMPLATE_DIR / "offer_letter" / "Internship_Offer_Letter.docx"


def generate_offer_letter(db: Session, intern_id: int, template_path: Path | None = None) -> Path:
    context, file_stub = _build_context(db, intern_id)
    docx_path = _render_docx(context, file_stub, template_path)
    return docx_path


def _build_context(db: Session, intern_id: int) -> tuple[dict, str]:
    from app.models.intern import Intern

    intern = db.query(Intern).filter(Intern.id == intern_id).first()

    if not intern:
        raise ValueError(f"Intern with id={intern_id} not found")

    context = {
        "intern_name": intern.name,
        "intern_university": intern.university,
        "intern_discipline": intern.discipline,
        "manager_name": intern.manager.name if intern.manager else "",
        "supervisor_name": intern.supervisor.name if intern.supervisor else "",
        "supervisor_designation": intern.supervisor.designation if intern.supervisor else "",
        "department_name": intern.department.name if intern.department else "",
        "today": datetime.today().strftime("%d %B %Y"),
        "intern_start_date": intern.start_date.strftime("%d %B %Y"),
        "intern_valid_until": intern.valid_until.strftime("%d %B %Y"),
        "intern": intern,
        "manager": intern.manager if intern.manager else None,
        "supervisor": intern.supervisor if intern.supervisor else None,
        "department": intern.department if intern.department else None,
    }

    file_stub = intern.unique_id
    return context, file_stub


def _render_docx(context: dict, file_stub: str, template_path: Path | None = None) -> Path:
    if template_path is None:
        template_path = TEMPLATE_PATH

    if not template_path.exists():
        raise FileNotFoundError(f"Offer letter template not found: {template_path}")

    doc = DocxTemplate(template_path)
    doc.render(context)

    OFFER_LETTER_DIR.mkdir(parents=True, exist_ok=True)
    output_path = OFFER_LETTER_DIR / f"{file_stub}_offer_letter.docx"
    doc.save(output_path)

    return output_path