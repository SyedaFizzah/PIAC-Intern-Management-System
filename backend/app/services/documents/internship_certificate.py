from datetime import datetime
from pathlib import Path

from docxtpl import DocxTemplate
from sqlalchemy.orm import Session

from app.models.department_staff import DepartmentStaff
from app.services.documents.base import INTERNSHIP_CERTIFICATE_DIR, TEMPLATE_DIR
from app.services.documents.signatory import insert_signature_in_docx


def generate_internship_certificate(
    db: Session,
    intern_id: int,
    *,
    signatory: DepartmentStaff,
    include_signature: bool = False,
    template_path: Path | None = None,
) -> Path:
    """Generate an internship certificate for the given intern."""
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

    gender = (intern.gender or "").strip().lower()
    pronouns = {
        "male": {
            "subject": "he",
            "object": "him",
            "possessive": "his",
            "be": "is",
        },
        "female": {
            "subject": "she",
            "object": "her",
            "possessive": "her",
            "be": "is",
        },
        "other": {
            "subject": "they",
            "object": "them",
            "possessive": "their",
            "be": "are",
        },
    }
    pronoun_key = "other"
    if gender in ("male", "m"):
        pronoun_key = "male"
    elif gender in ("female", "f"):
        pronoun_key = "female"

    pronoun_values = pronouns[pronoun_key]

    context = {
        "intern_name": intern.name,
        "intern_university": intern.university,
        "intern_discipline": intern.discipline,
        "intern_gender": intern.gender,
        "intern_start_date": intern.start_date.strftime("%d %B %Y"),
        "intern_valid_until": intern.valid_until.strftime("%d %B %Y"),
        "intern_department": intern.department.name if intern.department else "",
        "intern_project_name": getattr(intern, "project_name", ""),
        "intern_skills": getattr(intern, "skills", ""),
        "mentor_name": intern.mentor.name if intern.mentor else "",
        # Legacy certificate templates used supervisor_* for the closing
        # signatory, so keep those fields while making the selected person
        # explicit through signatory_* as well.
        "supervisor_name": signatory.name,
        "supervisor_designation": signatory.designation,
        "signatory_name": signatory.name,
        "signatory_title": signatory.designation,
        "signatory_designation": signatory.designation,
        "manager_name": intern.manager.name if intern.manager else "",
        "today": datetime.today().strftime("%d %B %Y"),
        "intern_subject_pronoun": pronoun_values["subject"],
        "intern_object_pronoun": pronoun_values["object"],
        "intern_possessive_pronoun": pronoun_values["possessive"],
        "intern_be_verb": pronoun_values["be"],
        "intern": intern,
        "department": intern.department if intern.department else None,
        "mentor": intern.mentor if intern.mentor else None,
        "assigned_supervisor": intern.supervisor if intern.supervisor else None,
        "supervisor": signatory,
        "signatory": signatory,
        "manager": intern.manager if intern.manager else None,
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
        template_path = (
            TEMPLATE_DIR
            / "internship_certifcate"
            / "internship_certificate.docx"
        )

    if not template_path.exists():
        raise FileNotFoundError(
            f"Internship certificate template not found: {template_path}"
        )

    doc = DocxTemplate(template_path)
    doc.render(context)

    mode = "signed" if include_signature else "unsigned"
    output_path = (
        INTERNSHIP_CERTIFICATE_DIR
        / f"{file_stub}_internship_certificate_{mode}.docx"
    )
    output_path.parent.mkdir(parents=True, exist_ok=True)
    doc.save(output_path)
    return output_path
