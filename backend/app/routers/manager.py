from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import get_current_admin
from app.models.department import Department
from app.models.manager import Manager
from app.schemas.manager import ManagerCreate, ManagerResponse

router = APIRouter(
    prefix="/managers",
    tags=["Managers"],
    dependencies=[Depends(get_current_admin)],
)


def _get_department(db: Session, department_id: int) -> Department:
    department = db.query(Department).filter(Department.id == department_id).first()
    if not department:
        raise HTTPException(status_code=400, detail="Selected department does not exist.")
    return department


@router.get("/", response_model=list[ManagerResponse])
def list_managers(db: Session = Depends(get_db)):
    return (
        db.query(Manager)
        .options(joinedload(Manager.department))
        .order_by(Manager.name.asc())
        .all()
    )


@router.post("/", response_model=ManagerResponse, status_code=status.HTTP_201_CREATED)
def create_manager(payload: ManagerCreate, db: Session = Depends(get_db)):
    _get_department(db, payload.department_id)

    manager = Manager(
        name=payload.name.strip(),
        designation=payload.designation.strip(),
        department_id=payload.department_id,
    )
    if not manager.name or not manager.designation:
        raise HTTPException(status_code=400, detail="Name and designation are required.")

    db.add(manager)
    db.commit()
    db.refresh(manager)
    return manager


@router.put("/{manager_id}", response_model=ManagerResponse)
def update_manager(
    manager_id: int,
    payload: ManagerCreate,
    db: Session = Depends(get_db),
):
    manager = db.query(Manager).filter(Manager.id == manager_id).first()
    if not manager:
        raise HTTPException(status_code=404, detail="Manager not found.")

    _get_department(db, payload.department_id)
    if payload.department_id != manager.department_id and manager.interns:
        raise HTTPException(
            status_code=409,
            detail="This manager is assigned to interns. Reassign those interns before changing the department.",
        )

    name = payload.name.strip()
    designation = payload.designation.strip()
    if not name or not designation:
        raise HTTPException(status_code=400, detail="Name and designation are required.")

    manager.name = name
    manager.designation = designation
    manager.department_id = payload.department_id
    db.commit()
    db.refresh(manager)
    return manager


@router.delete("/{manager_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_manager(manager_id: int, db: Session = Depends(get_db)):
    manager = (
        db.query(Manager)
        .options(joinedload(Manager.interns))
        .filter(Manager.id == manager_id)
        .first()
    )
    if not manager:
        raise HTTPException(status_code=404, detail="Manager not found.")
    if manager.interns:
        raise HTTPException(
            status_code=409,
            detail="This manager is assigned to interns. Reassign those interns before deleting the manager.",
        )

    db.delete(manager)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
