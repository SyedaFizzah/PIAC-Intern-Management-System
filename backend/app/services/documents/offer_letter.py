from datetime import datetime
from pathlib import Path

from docxtpl import DocxTemplate
from sqlalchemy.orm import Session

from app.models.department_staff import DepartmentStaff
from app.services.documents.base import OFFER_LETTER_DIR, TEMPLATE_DIR
from app.services.documents.signatory import insert_signature_in_docx

TEMPLATE_PATH = TEMPLATE_DIR / "offer_letter" / "Internship_Offer_Letter.docx"


def generate_offer_letter(
    db: Session,
    intern_id: int,
    *,
    signatory: DepartmentStaff,
    include_signature: bool = False,
    template_path: Path | None = None,
) -> Path:
    context, file_stub = _build_context(db, intern_id, signatory)
    docx_path = _render_docx(
        context,
        file_stub,
        include_signature=include_signature,
        template_path=template_path,
    )

    if include_signature:
        insert_signature_in_docx(
            docx_path,
            signatory_name=signatory.name,
            signature_path=signatory.signature_path,
        )

    return docx_path


def _build_context(
    db: Session,
    intern_id: int,
    signatory: DepartmentStaff,
) -> tuple[dict, str]:
    from app.models.intern import Intern

    intern = db.query(Intern).filter(Intern.id == intern_id).first()
    if not intern:
        raise ValueError(f"Intern with id={intern_id} not found")

    context = {
        "intern_name": intern.name,
        "intern_university": intern.university,
        "intern_discipline": intern.discipline,
        "manager_name": intern.manager.name if intern.manager else "",
        # Existing templates previously used supervisor_* for the closing
        # signatory. Point those legacy fields at the explicitly selected
        # document signatory while also exposing clearer signatory_* fields.
        "supervisor_name": signatory.name,
        "supervisor_designation": signatory.designation,
        "signatory_name": signatory.name,
        "signatory_title": signatory.designation,
        "signatory_designation": signatory.designation,
        "department_name": intern.department.name if intern.department else "",
        "today": datetime.today().strftime("%d %B %Y"),
        "intern_start_date": intern.start_date.strftime("%d %B %Y"),
        "intern_valid_until": intern.valid_until.strftime("%d %B %Y"),
        "intern": intern,
        "manager": intern.manager if intern.manager else None,
        "assigned_supervisor": intern.supervisor if intern.supervisor else None,
        "supervisor": signatory,
        "signatory": signatory,
        "department": intern.department if intern.department else None,
    }

    return context, intern.unique_id


def _render_docx(
    context: dict,
    file_stub: str,
    *,
    include_signature: bool,
    template_path: Path | None = None,
) -> Path:
    if template_path is None:
        template_path = TEMPLATE_PATH

    if not template_path.exists():
        raise FileNotFoundError(f"Offer letter template not found: {template_path}")

    doc = DocxTemplate(template_path)
    doc.render(context)

    OFFER_LETTER_DIR.mkdir(parents=True, exist_ok=True)
    mode = "signed" if include_signature else "unsigned"
    output_path = OFFER_LETTER_DIR / f"{file_stub}_offer_letter_{mode}.docx"
    doc.save(output_path)
    return output_path
