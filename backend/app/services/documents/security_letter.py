from __future__ import annotations

import re
from datetime import date
from pathlib import Path

from docx import Document
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Mm, Pt

from app.models.department_staff import DepartmentStaff
from app.services.documents.base import SECURITY_LETTER_DIR
from app.services.documents.cnic_bundle import build_cnic_bundle_pdf
from app.services.documents.signatory import insert_signature_in_docx

MAX_CANDIDATES = 15


def _safe_filename_part(value: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_-]+", "_", (value or "").strip())
    return cleaned.strip("_") or "Department"


def _set_cell_margins(cell, top=90, start=110, bottom=90, end=110) -> None:
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)

    for margin_name, value in (
        ("top", top),
        ("start", start),
        ("bottom", bottom),
        ("end", end),
    ):
        node = tc_mar.find(qn(f"w:{margin_name}"))
        if node is None:
            node = OxmlElement(f"w:{margin_name}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(value))
        node.set(qn("w:type"), "dxa")


def _set_document_defaults(document: Document) -> None:
    section = document.sections[0]
    section.page_width = Mm(210)
    section.page_height = Mm(297)
    section.top_margin = Mm(25)
    section.bottom_margin = Mm(25)
    section.left_margin = Mm(23)
    section.right_margin = Mm(23)

    normal = document.styles["Normal"]
    normal.font.name = "Times New Roman"
    normal.font.size = Pt(12)
    normal._element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")

    paragraph_format = normal.paragraph_format
    paragraph_format.space_after = Pt(0)
    paragraph_format.line_spacing = 1.2


def _add_line(document: Document, text: str = "", *, bold: bool = False):
    paragraph = document.add_paragraph()
    run = paragraph.add_run(text)
    run.bold = bold
    run.font.name = "Times New Roman"
    run.font.size = Pt(12)
    return paragraph


def _add_body_paragraph(document: Document, text: str, *, before=0, after=7):
    paragraph = document.add_paragraph()
    paragraph.paragraph_format.space_before = Pt(before)
    paragraph.paragraph_format.space_after = Pt(after)
    paragraph.paragraph_format.line_spacing = 1.2
    run = paragraph.add_run(text)
    run.font.name = "Times New Roman"
    run.font.size = Pt(12)
    return paragraph


def _add_candidate_table(document: Document, interns: list) -> None:
    table = document.add_table(rows=1, cols=3)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.style = "Table Grid"
    table.autofit = False

    compact = len(interns) >= 11
    font_size = Pt(10 if compact else 11)
    vertical_margin = 50 if compact else 90

    widths = (Mm(18), Mm(92), Mm(54))
    headers = ("S.NO", "Student Name", "CNIC Number")

    for index, (cell, header, width) in enumerate(
        zip(table.rows[0].cells, headers, widths)
    ):
        cell.width = width
        cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        _set_cell_margins(cell, top=vertical_margin, bottom=vertical_margin)
        paragraph = cell.paragraphs[0]
        paragraph.alignment = (
            WD_ALIGN_PARAGRAPH.CENTER if index != 1 else WD_ALIGN_PARAGRAPH.LEFT
        )
        run = paragraph.add_run(header)
        run.bold = True
        run.font.name = "Times New Roman"
        run.font.size = font_size

    for serial, intern in enumerate(interns, start=1):
        row = table.add_row()
        values = (str(serial), intern.name, intern.cnic)
        for index, (cell, value, width) in enumerate(zip(row.cells, values, widths)):
            cell.width = width
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            _set_cell_margins(cell, top=vertical_margin, bottom=vertical_margin)
            paragraph = cell.paragraphs[0]
            paragraph.alignment = (
                WD_ALIGN_PARAGRAPH.CENTER if index != 1 else WD_ALIGN_PARAGRAPH.LEFT
            )
            run = paragraph.add_run(str(value or ""))
            run.font.name = "Times New Roman"
            run.font.size = font_size

    trailing = document.add_paragraph()
    trailing.paragraph_format.space_after = Pt(1 if compact else 3)


def _build_security_letter_docx(
    *,
    interns: list,
    department: str,
    start_date: date,
    end_date: date,
    signatory: DepartmentStaff,
    output_path: Path,
) -> Path:
    document = Document()
    _set_document_defaults(document)

    issue = _add_line(document, date.today().strftime("%d-%B-%Y"), bold=True)
    issue.paragraph_format.space_after = Pt(12)

    _add_line(document, "To", bold=True)
    _add_line(document, "The Security Incharge")
    to_last = _add_line(document, "PIA Head Office")
    to_last.paragraph_format.space_after = Pt(12)

    subject = document.add_paragraph()
    subject.paragraph_format.space_after = Pt(12)
    subject_run = subject.add_run(
        "Subject: Permission for Entry of Internship Students"
    )
    subject_run.bold = True
    subject_run.font.name = "Times New Roman"
    subject_run.font.size = Pt(12)

    dear = _add_line(document, "Dear Sir/Madam,")
    dear.paragraph_format.space_after = Pt(7)

    _add_body_paragraph(
        document,
        "We are pleased to inform you that the following students will be "
        f"undertaking their internship in the {department} at PIA Head Office:",
        after=10,
    )

    _add_candidate_table(document, interns)

    _add_body_paragraph(
        document,
        "These students will be undertaking an internship under the supervision "
        f"of the {signatory.designation} in the {department} from "
        f"{start_date.strftime('%B %d, %Y')} to "
        f"{end_date.strftime('%B %d, %Y')}. Their presence is authorized for "
        "the purpose of gaining practical experience within our organization.",
        after=7,
    )

    _add_body_paragraph(
        document,
        "We kindly request you to grant them access permission and ensure that "
        "their entry and exit are recorded in accordance with the organization's "
        "security policies.",
        after=7,
    )

    compact = len(interns) >= 11
    _add_body_paragraph(
        document,
        "Thank you for your cooperation.",
        after=12 if compact else 24,
    )

    signatory_name = _add_line(document, signatory.name, bold=True)
    signatory_name.paragraph_format.space_before = Pt(4 if compact else 12)
    _add_line(document, signatory.designation, bold=True)
    _add_line(document, "Pakistan International Airline")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    document.save(str(output_path))
    return output_path


def generate_security_letter(
    interns: list,
    department: str,
    start_date: date,
    end_date: date,
    *,
    signatory: DepartmentStaff,
    include_signature: bool = False,
    output_dir: str | Path | None = None,
    file_stub: str | None = None,
) -> tuple[Path, Path]:
    """Generate the Security Letter DOCX and a separate CNIC-image PDF."""
    department = (department or "").strip()
    output_dir = Path(output_dir) if output_dir is not None else SECURITY_LETTER_DIR

    if not interns:
        raise ValueError("Select at least one intern for the security letter.")

    if len(interns) > MAX_CANDIDATES:
        raise ValueError(
            f"Too many candidates: got {len(interns)}, max is {MAX_CANDIDATES}."
        )

    dept_key = department.casefold()
    mismatched = [
        intern
        for intern in interns
        if not intern.department
        or intern.department.name.strip().casefold() != dept_key
    ]
    if mismatched:
        names = ", ".join(intern.name for intern in mismatched)
        raise ValueError(
            f"These interns do not belong to department '{department}': {names}."
        )

    missing_cnic_numbers = [intern.name for intern in interns if not intern.cnic]
    if missing_cnic_numbers:
        raise ValueError(
            "These interns are missing a CNIC number: "
            + ", ".join(missing_cnic_numbers)
        )

    output_dir.mkdir(parents=True, exist_ok=True)
    mode = "signed" if include_signature else "unsigned"
    file_stub = file_stub or (
        f"Security_Letter_{_safe_filename_part(department)}_"
        f"{date.today().isoformat()}_{mode}"
    )

    docx_path = output_dir / f"{file_stub}.docx"
    cnic_pdf_path = output_dir / f"{file_stub}_CNICs.pdf"

    try:
        # Build the attachment bundle first. A missing/corrupt CNIC prevents
        # issuance before the official letter is considered successful.
        build_cnic_bundle_pdf(interns, cnic_pdf_path)

        _build_security_letter_docx(
            interns=interns,
            department=department,
            start_date=start_date,
            end_date=end_date,
            signatory=signatory,
            output_path=docx_path,
        )

        if include_signature:
            insert_signature_in_docx(
                docx_path,
                signatory_name=signatory.name,
                signature_path=signatory.signature_path,
            )
    except Exception:
        docx_path.unlink(missing_ok=True)
        cnic_pdf_path.unlink(missing_ok=True)
        raise

    return docx_path, cnic_pdf_path
