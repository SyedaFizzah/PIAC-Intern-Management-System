import os
import subprocess
from datetime import date

from jinja2 import Environment, FileSystemLoader
from sqlalchemy import func

from app.models.supervisor import Supervisor
from app.models.department import Department
from app.services.documents.base import SECURITY_LETTER_DIR, TEMPLATE_DIR

TEMPLATE_PATH = TEMPLATE_DIR / "security_letter" / "security_letter.tex.jinja"


MAX_CANDIDATES = 15

_env = Environment(
    block_start_string=r'\BLOCK{', block_end_string='}',
    variable_start_string=r'\VAR{', variable_end_string='}',
    comment_start_string=r'\#{', comment_end_string='}',
    line_statement_prefix='%%', line_comment_prefix='%#',
    trim_blocks=True, autoescape=False,
    loader=FileSystemLoader(TEMPLATE_PATH.parent),
)

_LATEX_ESCAPES = {
    '\\': r'\textbackslash{}',
    '&': r'\&',
    '%': r'\%',
    '$': r'\$',
    '#': r'\#',
    '_': r'\_',
    '{': r'\{',
    '}': r'\}',
    '^': r'\textasciicircum{}',
    '~': r'\textasciitilde{}',
}


def _escape(s):
    if not isinstance(s, str):
        return s
    for k, v in _LATEX_ESCAPES.items():
        s = s.replace(k, v)
    return s


def _resolve_signatory(session, department: str):
    """
    Find the Supervisor responsible for the given department (by Department.name,
    case-insensitive, whitespace-trimmed). Raises if zero or more than one
    supervisor is found, since either case means the letter can't be signed
    unambiguously.
    """
    department = department.strip()
    supervisors = (
        session.query(Supervisor)
        .join(Department, Supervisor.department_id == Department.id)
        .filter(func.lower(func.trim(Department.name)) == department.lower())
        .all()
    )
    if not supervisors:
        raise ValueError(f"No supervisor found for department '{department}'.")
    if len(supervisors) > 1:
        names = ', '.join(s.name for s in supervisors)
        raise ValueError(
            f"Multiple supervisors found for department '{department}': {names}. "
            "Department-to-supervisor mapping must be unique to auto-resolve a signatory."
        )
    return supervisors[0]


def _cleanup_latex_artifacts(output_dir: str, file_stub: str) -> None:
    for ext in (".aux", ".log", ".out"):
        path = os.path.join(output_dir, f"{file_stub}{ext}")
        if os.path.exists(path):
            os.remove(path)


def generate_security_letter(interns: list, department: str,
                              start_date: date, end_date: date,
                              session, output_dir: str = None,
                              file_stub: str = None) -> str:
    """
    interns: list of Intern ORM objects (needs .name and .cnic) — 0 to 15 of them,
             all belonging to the SAME department.
    department: the intern department name (used as section_name in the letter,
                and to look up the correct Supervisor).
    session: SQLAlchemy session, used to resolve the correct signatory.
    output_dir: where to write the .tex/.pdf. Defaults to SECURITY_LETTER_DIR from base.py.
    Returns path to the generated PDF.
    """
    department = department.strip()
    output_dir = output_dir or str(SECURITY_LETTER_DIR)

    if len(interns) > MAX_CANDIDATES:
        raise ValueError(f"Too many candidates: got {len(interns)}, max is {MAX_CANDIDATES}.")

    dept_key = department.lower()
    mismatched = [i for i in interns if i.department.name.strip().lower() != dept_key]
    if mismatched:
        names = ', '.join(i.name for i in mismatched)
        raise ValueError(
            f"These interns don't belong to department '{department}': {names}. "
            "Group interns by department before generating a letter."
        )

    missing_cnic = [i.name for i in interns if not i.cnic]
    if missing_cnic:
        raise ValueError(
            f"These interns are missing a CNIC, required for the security letter: "
            f"{', '.join(missing_cnic)}"
        )

    supervisor = _resolve_signatory(session, department)

    os.makedirs(output_dir, exist_ok=True)
    template = _env.get_template(TEMPLATE_PATH.name)

    file_stub = file_stub or f"{department.replace(' ', '_')}_security_letter_{date.today().isoformat()}"

    ctx = {
        'issue_date': date.today().strftime('%d-%B-%Y'),
        'subject_line': _escape('Permission for Entry of Internship Students'),
        'section_name': _escape(department),
        'supervisor_title': _escape(supervisor.designation),
        'start_date': start_date.strftime('%B %d, %Y'),
        'end_date': end_date.strftime('%B %d, %Y'),
        'signatory_name': _escape(supervisor.name),
        'signatory_title': _escape(supervisor.designation),
        'candidates': [{'name': _escape(i.name), 'cnic': _escape(i.cnic)} for i in interns],
    }

    tex_source = template.render(**ctx)
    tex_path = os.path.join(output_dir, f"{file_stub}.tex")
    with open(tex_path, 'w', encoding='utf-8') as f:
        f.write(tex_source)

    result = subprocess.run(
        ['xelatex', '-interaction=nonstopmode', '-halt-on-error', os.path.basename(tex_path)],
        cwd=output_dir, capture_output=True, text=True
    )
    if result.returncode != 0:
        combined_output = (result.stdout or '') + (result.stderr or '')
        raise RuntimeError(f"xelatex failed for {file_stub}:\n{combined_output[-2000:]}")

    _cleanup_latex_artifacts(output_dir, file_stub)

    return os.path.join(output_dir, f"{file_stub}.pdf")