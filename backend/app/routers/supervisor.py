from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import get_current_admin
from app.models.department import Department
from app.models.supervisor import Supervisor
from app.schemas.supervisor import SupervisorCreate, SupervisorResponse

router = APIRouter(
    prefix="/supervisors",
    tags=["Supervisors"],
    dependencies=[Depends(get_current_admin)],
)


def _get_department(db: Session, department_id: int) -> Department:
    department = db.query(Department).filter(Department.id == department_id).first()
    if not department:
        raise HTTPException(status_code=400, detail="Selected department does not exist.")
    return department


@router.get("/", response_model=list[SupervisorResponse])
def list_supervisors(db: Session = Depends(get_db)):
    return (
        db.query(Supervisor)
        .options(joinedload(Supervisor.department))
        .order_by(Supervisor.name.asc())
        .all()
    )


@router.post("/", response_model=SupervisorResponse, status_code=status.HTTP_201_CREATED)
def create_supervisor(payload: SupervisorCreate, db: Session = Depends(get_db)):
    _get_department(db, payload.department_id)

    supervisor = Supervisor(
        name=payload.name.strip(),
        designation=payload.designation.strip(),
        department_id=payload.department_id,
    )
    if not supervisor.name or not supervisor.designation:
        raise HTTPException(status_code=400, detail="Name and designation are required.")

    db.add(supervisor)
    db.commit()
    db.refresh(supervisor)
    return supervisor


@router.put("/{supervisor_id}", response_model=SupervisorResponse)
def update_supervisor(
    supervisor_id: int,
    payload: SupervisorCreate,
    db: Session = Depends(get_db),
):
    supervisor = db.query(Supervisor).filter(Supervisor.id == supervisor_id).first()
    if not supervisor:
        raise HTTPException(status_code=404, detail="Supervisor not found.")

    _get_department(db, payload.department_id)
    if payload.department_id != supervisor.department_id and supervisor.interns:
        raise HTTPException(
            status_code=409,
            detail="This supervisor is assigned to interns. Reassign those interns before changing the department.",
        )

    name = payload.name.strip()
    designation = payload.designation.strip()
    if not name or not designation:
        raise HTTPException(status_code=400, detail="Name and designation are required.")

    supervisor.name = name
    supervisor.designation = designation
    supervisor.department_id = payload.department_id
    db.commit()
    db.refresh(supervisor)
    return supervisor


@router.delete("/{supervisor_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_supervisor(supervisor_id: int, db: Session = Depends(get_db)):
    supervisor = (
        db.query(Supervisor)
        .options(joinedload(Supervisor.interns))
        .filter(Supervisor.id == supervisor_id)
        .first()
    )
    if not supervisor:
        raise HTTPException(status_code=404, detail="Supervisor not found.")
    if supervisor.interns:
        raise HTTPException(
            status_code=409,
            detail="This supervisor is assigned to interns. Reassign those interns before deleting the supervisor.",
        )

    db.delete(supervisor)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
