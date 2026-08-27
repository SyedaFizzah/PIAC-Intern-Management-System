import os
import subprocess
from datetime import date, datetime
from pathlib import Path
from uuid import uuid4

import fitz
from jinja2 import Environment, FileSystemLoader

from app.models.department_staff import DepartmentStaff
from app.services.documents.base import SECURITY_LETTER_DIR, TEMPLATE_DIR
from app.services.documents.signatory import overlay_signature_on_pdf

TEMPLATE_PATH = TEMPLATE_DIR / "security_letter" / "security_letter.tex.jinja"
MAX_CANDIDATES = 15

_env = Environment(
    block_start_string=r"\BLOCK{",
    block_end_string="}",
    variable_start_string=r"\VAR{",
    variable_end_string="}",
    comment_start_string=r"\#{",
    comment_end_string="}",
    line_statement_prefix="%%",
    line_comment_prefix="%#",
    trim_blocks=True,
    autoescape=False,
    loader=FileSystemLoader(TEMPLATE_PATH.parent),
)

_LATEX_ESCAPES = {
    "\\": r"\textbackslash{}",
    "&": r"\&",
    "%": r"\%",
    "$": r"\$",
    "#": r"\#",
    "_": r"\_",
    "{": r"\{",
    "}": r"\}",
    "^": r"\textasciicircum{}",
    "~": r"\textasciitilde{}",
}


def _escape(value):
    if not isinstance(value, str):
        return value
    for source, replacement in _LATEX_ESCAPES.items():
        value = value.replace(source, replacement)
    return value


def _cleanup_latex_artifacts(output_dir: str, file_stub: str) -> None:
    for ext in (".aux", ".log", ".out"):
        path = os.path.join(output_dir, f"{file_stub}{ext}")
        if os.path.exists(path):
            os.remove(path)


def _validate_cnic_documents(interns: list) -> list[Path]:
    paths: list[Path] = []
    missing: list[str] = []

    for intern in interns:
        raw_path = getattr(intern, "cnic_path", None)
        path = Path(raw_path) if raw_path else None
        if (
            path is None
            or not path.is_file()
            or path.suffix.lower() != ".pdf"
        ):
            missing.append(intern.unique_id or intern.name)
            continue
        paths.append(path)

    if missing:
        raise ValueError(
            "A stored CNIC PDF is required for every intern included in a "
            "security letter. Missing: " + ", ".join(missing)
        )

    return paths


def _append_cnic_copies(
    security_letter_path: Path,
    interns: list,
    cnic_paths: list[Path],
) -> Path:
    """Append each selected intern's CNIC PDF after the security letter."""
    temp_path = security_letter_path.with_name(
        f"{security_letter_path.stem}_with_cnic{security_letter_path.suffix}"
    )

    output = fitz.open()
    try:
        with fitz.open(str(security_letter_path)) as letter:
            output.insert_pdf(letter)

        for intern, cnic_path in zip(interns, cnic_paths):
            try:
                with fitz.open(str(cnic_path)) as cnic:
                    if cnic.page_count < 1:
                        raise ValueError(
                            f"CNIC PDF for {intern.unique_id} has no pages."
                        )
                    output.insert_pdf(cnic)
            except (fitz.FileDataError, RuntimeError, ValueError) as exc:
                raise ValueError(
                    f"CNIC PDF for {intern.unique_id} could not be read."
                ) from exc

        output.save(str(temp_path), garbage=4, deflate=True)
    finally:
        output.close()

    temp_path.replace(security_letter_path)
    return security_letter_path


def generate_security_letter(
    interns: list,
    department: str,
    start_date: date,
    end_date: date,
    *,
    signatory: DepartmentStaff,
    include_signature: bool = False,
    output_dir: str | None = None,
    file_stub: str | None = None,
) -> str:
    """Generate a security letter and append selected interns' CNIC PDFs."""
    department = department.strip()
    output_dir = output_dir or str(SECURITY_LETTER_DIR)

    if not interns:
        raise ValueError("Select at least one intern for the security letter.")

    if len(interns) > MAX_CANDIDATES:
        raise ValueError(
            f"Too many candidates: got {len(interns)}, max is {MAX_CANDIDATES}."
        )

    dept_key = department.lower()
    mismatched = [
        intern
        for intern in interns
        if not intern.department
        or intern.department.name.strip().lower() != dept_key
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

    # Validate all copies before generating the letter so we never produce a
    # security-letter PDF that is missing an intern's required CNIC attachment.
    cnic_paths = _validate_cnic_documents(interns)

    os.makedirs(output_dir, exist_ok=True)
    template = _env.get_template(TEMPLATE_PATH.name)

    mode = "signed" if include_signature else "unsigned"
    file_stub = file_stub or (
        f"{department.replace(' ', '_')}_security_letter_"
        f"{datetime.now().strftime('%Y%m%d_%H%M%S')}_"
        f"{uuid4().hex[:6]}_{mode}"
    )

    ctx = {
        "issue_date": date.today().strftime("%d-%B-%Y"),
        "subject_line": _escape("Permission for Entry of Internship Students"),
        "section_name": _escape(department),
        # Keep legacy field names used by the current template.
        "supervisor_title": _escape(signatory.designation),
        "start_date": start_date.strftime("%B %d, %Y"),
        "end_date": end_date.strftime("%B %d, %Y"),
        "signatory_name": _escape(signatory.name),
        "signatory_title": _escape(signatory.designation),
        "candidates": [
            {"name": _escape(intern.name), "cnic": _escape(intern.cnic)}
            for intern in interns
        ],
    }

    tex_source = template.render(**ctx)
    tex_path = os.path.join(output_dir, f"{file_stub}.tex")
    with open(tex_path, "w", encoding="utf-8") as handle:
        handle.write(tex_source)

    result = subprocess.run(
        [
            "xelatex",
            "-interaction=nonstopmode",
            "-halt-on-error",
            os.path.basename(tex_path),
        ],
        cwd=output_dir,
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        combined_output = (result.stdout or "") + (result.stderr or "")
        raise RuntimeError(
            f"xelatex failed for {file_stub}:\n{combined_output[-2000:]}"
        )

    _cleanup_latex_artifacts(output_dir, file_stub)
    pdf_path = Path(output_dir) / f"{file_stub}.pdf"

    try:
        if include_signature:
            overlay_signature_on_pdf(
                pdf_path,
                signatory_name=signatory.name,
                signature_path=signatory.signature_path,
            )

        _append_cnic_copies(pdf_path, interns, cnic_paths)
    except Exception:
        pdf_path.unlink(missing_ok=True)
        raise
    finally:
        Path(tex_path).unlink(missing_ok=True)

    return str(pdf_path)
