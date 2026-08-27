from __future__ import annotations

from datetime import datetime
from pathlib import Path
from uuid import uuid4
from zipfile import ZIP_DEFLATED, ZipFile

from sqlalchemy.orm import Session, joinedload

from app.models.intern import Intern
from app.services.documents.base import GENERATED_DIR
from app.services.documents.signatory import resolve_signatory


MAX_BULK_DOCUMENTS = 100


def missing_assignments(intern: Intern) -> list[str]:
    missing: list[str] = []
    if intern.manager_id is None:
        missing.append("Manager")
    if intern.supervisor_id is None:
        missing.append("Supervisor")
    if intern.mentor_id is None:
        missing.append("Mentor")
    return missing


def load_bulk_interns(
    db: Session,
    intern_ids: list[int],
    *,
    require_assignments: bool = True,
) -> list[Intern]:
    ordered_ids: list[int] = []
    seen: set[int] = set()

    for raw_id in intern_ids:
        intern_id = int(raw_id)
        if intern_id in seen:
            continue
        seen.add(intern_id)
        ordered_ids.append(intern_id)

    if not ordered_ids:
        raise ValueError("Select at least one intern.")

    if len(ordered_ids) > MAX_BULK_DOCUMENTS:
        raise ValueError(
            f"A maximum of {MAX_BULK_DOCUMENTS} interns can be generated at once."
        )

    rows = (
        db.query(Intern)
        .options(
            joinedload(Intern.department),
            joinedload(Intern.manager),
            joinedload(Intern.supervisor),
            joinedload(Intern.mentor),
        )
        .filter(Intern.id.in_(ordered_ids))
        .all()
    )
    by_id = {intern.id: intern for intern in rows}

    missing_ids = [intern_id for intern_id in ordered_ids if intern_id not in by_id]
    if missing_ids:
        raise ValueError(
            "Some selected intern records no longer exist: "
            + ", ".join(str(value) for value in missing_ids)
        )

    interns = [by_id[intern_id] for intern_id in ordered_ids]

    if require_assignments:
        incomplete: list[str] = []
        for intern in interns:
            missing = missing_assignments(intern)
            if missing:
                incomplete.append(
                    f"{intern.unique_id} ({', '.join(missing)})"
                )

        if incomplete:
            preview = "; ".join(incomplete[:8])
            if len(incomplete) > 8:
                preview += f"; and {len(incomplete) - 8} more"
            raise ValueError(
                "Manager, Supervisor and Mentor must be assigned before bulk "
                f"generation. Incomplete: {preview}"
            )

    return interns


def resolve_bulk_signatories(
    db: Session,
    *,
    interns: list[Intern],
    document_type: str,
    selections,
    include_signature: bool,
):
    selected_by_department: dict[int, int] = {}

    for selection in selections:
        department_id = int(selection.department_id)
        if department_id in selected_by_department:
            raise ValueError(
                "Only one signatory can be selected for each department."
            )
        selected_by_department[department_id] = int(selection.signatory_id)

    department_ids = sorted({intern.department_id for intern in interns})
    missing_departments = [
        department_id
        for department_id in department_ids
        if department_id not in selected_by_department
    ]
    if missing_departments:
        raise ValueError(
            "Choose a closing signatory for every department in the bulk selection."
        )

    resolved = {}
    for department_id in department_ids:
        resolved[department_id] = resolve_signatory(
            db,
            department_id=department_id,
            document_type=document_type,
            signatory_id=selected_by_department[department_id],
            include_signature=include_signature,
        )

    return resolved


def build_document_zip(paths: list[Path], filename_prefix: str) -> Path:
    if not paths:
        raise ValueError("No generated files were available to package.")

    bulk_dir = GENERATED_DIR / "bulk"
    bulk_dir.mkdir(parents=True, exist_ok=True)

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    zip_path = bulk_dir / (
        f"{filename_prefix}_{timestamp}_{uuid4().hex[:8]}.zip"
    )

    with ZipFile(zip_path, "w", compression=ZIP_DEFLATED) as archive:
        used_names: set[str] = set()

        for path in paths:
            path = Path(path)
            if not path.is_file():
                raise FileNotFoundError(
                    f"Generated document could not be found: {path.name}"
                )

            archive_name = path.name
            if archive_name in used_names:
                archive_name = f"{path.stem}_{uuid4().hex[:6]}{path.suffix}"
            used_names.add(archive_name)
            archive.write(path, arcname=archive_name)

    return zip_path


def remove_generated_zip(path: str | Path) -> None:
    try:
        Path(path).unlink(missing_ok=True)
    except OSError:
        pass
