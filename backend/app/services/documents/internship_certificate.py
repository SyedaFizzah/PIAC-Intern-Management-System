from datetime import datetime
from pathlib import Path

from docxtpl import DocxTemplate
from sqlalchemy.orm import Session

from app.services.documents.base import TEMPLATE_DIR, INTERNSHIP_CERTIFICATE_DIR


def generate_internship_certificate(db: Session, intern_id: int, template_path: Path | None = None) -> Path:
    """Generate an internship certificate document for the given intern."""
    context, file_stub = _build_context(db, intern_id)
    docx_path = _render_docx(context, file_stub, template_path)
    return docx_path


def _build_context(db: Session, intern_id: int) -> tuple[dict, str]:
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
        "supervisor_name": intern.supervisor.name if intern.supervisor else "",
        "supervisor_designation": intern.supervisor.designation if intern.supervisor else "",
        "manager_name": intern.manager.name if intern.manager else "",
        "today": datetime.today().strftime("%d %B %Y"),
        "intern_subject_pronoun": pronoun_values["subject"],
        "intern_object_pronoun": pronoun_values["object"],
        "intern_possessive_pronoun": pronoun_values["possessive"],
        "intern_be_verb": pronoun_values["be"],
        # Objects for templates that use object-style access
        "intern": intern,
        "department": intern.department if intern.department else None,
        "mentor": intern.mentor if intern.mentor else None,
        "supervisor": intern.supervisor if intern.supervisor else None,
        "manager": intern.manager if intern.manager else None,
    }

    file_stub = intern.unique_id
    return context, file_stub


def _render_docx(context: dict, file_stub: str, template_path: Path | None = None) -> Path:
    if template_path is None:
        template_path = TEMPLATE_DIR / "internship_certifcate" / "internship_certificate.docx"

    doc = DocxTemplate(template_path)
    doc.render(context)

    output_path = INTERNSHIP_CERTIFICATE_DIR / f"{file_stub}_internship_certificate.docx"
    output_path.parent.mkdir(parents=True, exist_ok=True)
    doc.save(output_path)

    return output_path
