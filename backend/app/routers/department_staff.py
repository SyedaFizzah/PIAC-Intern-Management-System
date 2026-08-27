import re
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, Query, Response, UploadFile, status
from PIL import Image, ImageOps
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.crud.department_staff import (
    get_department_staff,
    list_department_staff,
    set_default_supervisor,
)
from app.database import get_db
from app.dependencies import get_current_admin
from app.models.admin import Admin
from app.models.department import Department
from app.models.department_staff import DepartmentStaff
from app.models.document_signatory_default import DocumentSignatoryDefault
from app.schemas.department_staff import (
    DepartmentStaffCreate,
    DepartmentStaffResponse,
    DepartmentStaffUpdate,
    DocumentSignatoryOptions,
)
from app.services.documents.base import SIGNATURE_DIR
from app.services.documents.signatory import DOCUMENT_TYPES, get_default_signatory_id

router = APIRouter(
    prefix="/department-staff",
    tags=["Department Staff"],
    dependencies=[Depends(get_current_admin)],
)

MAX_SIGNATURE_BYTES = 5 * 1024 * 1024
SIGNATURE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


def _department_or_400(db: Session, department_id: int) -> Department:
    department = db.query(Department).filter(Department.id == department_id).first()
    if not department:
        raise HTTPException(status_code=400, detail="Selected department does not exist.")
    return department


def _clean_required(value: str, label: str) -> str:
    cleaned = " ".join((value or "").split())
    if not cleaned:
        raise HTTPException(status_code=400, detail=f"{label} is required.")
    return cleaned


def _assigned_count(staff: DepartmentStaff) -> int:
    return (
        len(staff.interns_as_manager)
        + len(staff.interns_as_supervisor)
        + len(staff.interns_as_mentor)
    )


def _delete_file(path_value: str | None) -> None:
    if not path_value:
        return
    try:
        path = Path(path_value)
        if path.is_file():
            path.unlink()
    except OSError:
        pass


def _safe_filename(upload: UploadFile) -> str:
    name = Path(upload.filename or "signature").name
    safe = re.sub(r"[^A-Za-z0-9._ -]+", "_", name).strip(" .")
    return safe or "signature"


def _save_signature(upload: UploadFile, staff: DepartmentStaff) -> Path:
    safe_name = _safe_filename(upload)
    suffix = Path(safe_name).suffix.lower()
    if suffix not in SIGNATURE_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Signature must be a JPG, JPEG, PNG or WEBP image.",
        )

    SIGNATURE_DIR.mkdir(parents=True, exist_ok=True)
    source_path = SIGNATURE_DIR / (
        f".staff_{staff.id}_{uuid4().hex[:10]}_upload{suffix}"
    )
    destination = SIGNATURE_DIR / (
        f"staff_{staff.id}_{uuid4().hex[:10]}.png"
    )

    total = 0
    try:
        with source_path.open("wb") as output:
            while True:
                chunk = upload.file.read(1024 * 1024)
                if not chunk:
                    break
                total += len(chunk)
                if total > MAX_SIGNATURE_BYTES:
                    raise HTTPException(
                        status_code=413,
                        detail="Signature image is too large. Maximum size is 5 MB.",
                    )
                output.write(chunk)

        try:
            with Image.open(source_path) as image:
                image.verify()

            with Image.open(source_path) as image:
                image = ImageOps.exif_transpose(image)
                if image.mode not in ("RGB", "RGBA"):
                    image = image.convert("RGBA")
                image.save(destination, format="PNG", optimize=True)
        except Exception as exc:
            raise HTTPException(
                status_code=400,
                detail="The uploaded signature is not a valid image.",
            ) from exc
    except Exception:
        if destination.exists():
            destination.unlink()
        raise
    finally:
        if source_path.exists():
            source_path.unlink()

    return destination


@router.get("/", response_model=list[DepartmentStaffResponse])
def list_staff(
    department_id: int | None = Query(default=None, ge=1),
    db: Session = Depends(get_db),
):
    return list_department_staff(db, department_id)


@router.get("/document-options", response_model=DocumentSignatoryOptions)
def document_signatory_options(
    department_id: int = Query(..., ge=1),
    document_type: str = Query(...),
    db: Session = Depends(get_db),
):
    if document_type not in DOCUMENT_TYPES:
        raise HTTPException(status_code=400, detail="Unsupported document type.")
    _department_or_400(db, department_id)

    staff = list_department_staff(db, department_id, active_only=True)
    default_staff_id = get_default_signatory_id(
        db,
        department_id=department_id,
        document_type=document_type,
    )

    if default_staff_id is None:
        default_supervisor = next(
            (member for member in staff if member.is_default_supervisor),
            None,
        )
        if default_supervisor:
            default_staff_id = default_supervisor.id
        elif staff:
            default_staff_id = staff[0].id

    return {
        "department_id": department_id,
        "document_type": document_type,
        "default_staff_id": default_staff_id,
        "staff": staff,
    }


@router.post(
    "/",
    response_model=DepartmentStaffResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_staff(
    payload: DepartmentStaffCreate,
    db: Session = Depends(get_db),
):
    _department_or_400(db, payload.department_id)

    member = DepartmentStaff(
        name=_clean_required(payload.name, "Name"),
        designation=_clean_required(payload.designation, "Designation"),
        department_id=payload.department_id,
        active=payload.active,
        is_default_supervisor=False,
    )
    db.add(member)
    db.flush()

    if payload.is_default_supervisor and member.active:
        set_default_supervisor(db, member, True)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail=(
                "A staff member with the same name and designation already "
                "exists in this department."
            ),
        )
    db.refresh(member)
    return member


@router.put("/{staff_id}", response_model=DepartmentStaffResponse)
def update_staff(
    staff_id: int,
    payload: DepartmentStaffUpdate,
    db: Session = Depends(get_db),
):
    member = (
        db.query(DepartmentStaff)
        .options(
            joinedload(DepartmentStaff.interns_as_manager),
            joinedload(DepartmentStaff.interns_as_supervisor),
            joinedload(DepartmentStaff.interns_as_mentor),
        )
        .filter(DepartmentStaff.id == staff_id)
        .first()
    )
    if not member:
        raise HTTPException(status_code=404, detail="Staff member not found.")

    data = payload.model_dump(exclude_unset=True)

    if "department_id" in data and data["department_id"] != member.department_id:
        _department_or_400(db, data["department_id"])
        if _assigned_count(member):
            raise HTTPException(
                status_code=409,
                detail=(
                    "This staff member is assigned to interns. Reassign those "
                    "interns before changing the department."
                ),
            )
        default_usage = (
            db.query(DocumentSignatoryDefault)
            .filter(DocumentSignatoryDefault.staff_id == member.id)
            .count()
        )
        if default_usage:
            raise HTTPException(
                status_code=409,
                detail=(
                    "This staff member is a saved document signatory. Change the "
                    "document signatory before moving them to another department."
                ),
            )
        member.department_id = data["department_id"]

    if "name" in data:
        member.name = _clean_required(data["name"], "Name")
    if "designation" in data:
        member.designation = _clean_required(data["designation"], "Designation")
    if "active" in data:
        member.active = bool(data["active"])
        if not member.active:
            member.is_default_supervisor = False

    if "is_default_supervisor" in data:
        if data["is_default_supervisor"] and not member.active:
            raise HTTPException(
                status_code=400,
                detail="An inactive staff member cannot be the default supervisor.",
            )
        set_default_supervisor(
            db,
            member,
            bool(data["is_default_supervisor"]),
        )

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail=(
                "A staff member with the same name and designation already "
                "exists in this department."
            ),
        )
    db.refresh(member)
    return member


@router.delete("/{staff_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_staff(
    staff_id: int,
    db: Session = Depends(get_db),
):
    member = (
        db.query(DepartmentStaff)
        .options(
            joinedload(DepartmentStaff.interns_as_manager),
            joinedload(DepartmentStaff.interns_as_supervisor),
            joinedload(DepartmentStaff.interns_as_mentor),
        )
        .filter(DepartmentStaff.id == staff_id)
        .first()
    )
    if not member:
        raise HTTPException(status_code=404, detail="Staff member not found.")

    if _assigned_count(member):
        raise HTTPException(
            status_code=409,
            detail=(
                "This staff member is assigned to interns. Reassign those interns "
                "before deleting the staff record."
            ),
        )

    signature_path = member.signature_path
    (
        db.query(DocumentSignatoryDefault)
        .filter(DocumentSignatoryDefault.staff_id == member.id)
        .delete(synchronize_session=False)
    )
    db.delete(member)
    db.commit()
    _delete_file(signature_path)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{staff_id}/signature", response_model=DepartmentStaffResponse)
def upload_signature(
    staff_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    member = get_department_staff(db, staff_id)
    if not member:
        raise HTTPException(status_code=404, detail="Staff member not found.")

    old_path = member.signature_path
    destination = _save_signature(file, member)
    member.signature_path = str(destination)

    try:
        db.commit()
    except Exception:
        db.rollback()
        _delete_file(str(destination))
        raise

    _delete_file(old_path)
    db.refresh(member)
    return member


@router.delete("/{staff_id}/signature", status_code=status.HTTP_204_NO_CONTENT)
def delete_signature(
    staff_id: int,
    db: Session = Depends(get_db),
):
    member = get_department_staff(db, staff_id)
    if not member:
        raise HTTPException(status_code=404, detail="Staff member not found.")

    old_path = member.signature_path
    member.signature_path = None
    db.commit()
    _delete_file(old_path)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
