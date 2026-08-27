from pathlib import Path

import fitz
from docx import Document
from docx.shared import Mm
from sqlalchemy.orm import Session

from app.models.department_staff import DepartmentStaff
from app.models.document_signatory_default import DocumentSignatoryDefault


DOCUMENT_TYPES = {"security", "offer", "certificate"}


def resolve_signatory(
    db: Session,
    *,
    department_id: int,
    document_type: str,
    signatory_id: int,
    include_signature: bool,
) -> DepartmentStaff:
    if document_type not in DOCUMENT_TYPES:
        raise ValueError("Unsupported document type.")

    staff = (
        db.query(DepartmentStaff)
        .filter(
            DepartmentStaff.id == signatory_id,
            DepartmentStaff.department_id == department_id,
            DepartmentStaff.active == True,
        )
        .first()
    )
    if not staff:
        raise ValueError("Selected signatory does not belong to this department.")

    if include_signature:
        if not staff.signature_path:
            raise ValueError(
                f"No stored signature is available for {staff.name}. "
                "Upload a signature or generate the document without a signature."
            )
        signature_path = Path(staff.signature_path)
        if not signature_path.is_file():
            raise ValueError(
                f"The stored signature file for {staff.name} could not be found."
            )

    remember_signatory(
        db,
        department_id=department_id,
        document_type=document_type,
        staff_id=staff.id,
    )
    return staff


def remember_signatory(
    db: Session,
    *,
    department_id: int,
    document_type: str,
    staff_id: int,
) -> None:
    record = (
        db.query(DocumentSignatoryDefault)
        .filter(
            DocumentSignatoryDefault.department_id == department_id,
            DocumentSignatoryDefault.document_type == document_type,
        )
        .first()
    )
    if record:
        record.staff_id = staff_id
    else:
        db.add(
            DocumentSignatoryDefault(
                department_id=department_id,
                document_type=document_type,
                staff_id=staff_id,
            )
        )
    db.commit()


def get_default_signatory_id(
    db: Session,
    *,
    department_id: int,
    document_type: str,
) -> int | None:
    record = (
        db.query(DocumentSignatoryDefault)
        .join(DepartmentStaff, DocumentSignatoryDefault.staff_id == DepartmentStaff.id)
        .filter(
            DocumentSignatoryDefault.department_id == department_id,
            DocumentSignatoryDefault.document_type == document_type,
            DepartmentStaff.active == True,
            DepartmentStaff.department_id == department_id,
        )
        .first()
    )
    return record.staff_id if record else None


def _iter_docx_paragraphs(document: Document):
    for paragraph in document.paragraphs:
        yield paragraph
    for table in document.tables:
        for row in table.rows:
            for cell in row.cells:
                for paragraph in cell.paragraphs:
                    yield paragraph


def insert_signature_in_docx(
    docx_path: Path,
    *,
    signatory_name: str,
    signature_path: str | Path,
) -> Path:
    """Insert the stored signature immediately before the signatory name.

    This keeps existing DOCX templates usable without requiring a new image
    placeholder. If the signatory name cannot be found in normal paragraphs
    or table cells, generation fails instead of silently producing a document
    that was requested as signed but is actually unsigned.
    """
    document = Document(str(docx_path))
    needle = " ".join(signatory_name.lower().split())
    target = None

    for paragraph in _iter_docx_paragraphs(document):
        haystack = " ".join((paragraph.text or "").lower().split())
        if needle and needle in haystack:
            target = paragraph
            break

    if target is None:
        raise RuntimeError(
            "The signatory name could not be located in the generated DOCX. "
            "The document template needs a visible signatory-name field before "
            "a stored signature can be inserted."
        )

    signature_paragraph = target.insert_paragraph_before()
    signature_paragraph.alignment = target.alignment
    signature_paragraph.add_run().add_picture(str(signature_path), width=Mm(30))
    document.save(str(docx_path))
    return docx_path


def overlay_signature_on_pdf(
    pdf_path: str | Path,
    *,
    signatory_name: str,
    signature_path: str | Path,
) -> Path:
    """Overlay a signature image above the printed signatory name in a PDF."""
    pdf_path = Path(pdf_path)
    signature_path = Path(signature_path)
    temp_path = pdf_path.with_name(f"{pdf_path.stem}_signed{pdf_path.suffix}")

    doc = fitz.open(str(pdf_path))
    placed = False
    try:
        for page in doc:
            matches = page.search_for(signatory_name)
            if not matches:
                continue

            name_rect = matches[-1]
            width = min(115.0, max(82.0, name_rect.width * 1.8))
            height = 36.0
            left = name_rect.x0
            bottom = max(0.0, name_rect.y0 - 3.0)
            top = max(0.0, bottom - height)
            rect = fitz.Rect(left, top, left + width, bottom)
            page.insert_image(
                rect,
                filename=str(signature_path),
                keep_proportion=True,
                overlay=True,
            )
            placed = True
            break

        if not placed:
            raise RuntimeError(
                "The signatory name could not be located in the generated PDF, "
                "so the stored signature was not applied."
            )

        doc.save(str(temp_path), garbage=4, deflate=True)
    finally:
        doc.close()

    temp_path.replace(pdf_path)
    return pdf_path
