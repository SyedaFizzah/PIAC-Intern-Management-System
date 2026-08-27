from typing import Optional

from pydantic import BaseModel, ConfigDict


class DepartmentStaffBase(BaseModel):
    name: str
    designation: str
    department_id: int
    is_default_supervisor: bool = False
    active: bool = True


class DepartmentStaffCreate(DepartmentStaffBase):
    pass


class DepartmentStaffUpdate(BaseModel):
    name: Optional[str] = None
    designation: Optional[str] = None
    department_id: Optional[int] = None
    is_default_supervisor: Optional[bool] = None
    active: Optional[bool] = None


class DepartmentStaffResponse(DepartmentStaffBase):
    id: int
    department_name: str
    has_signature: bool

    model_config = ConfigDict(from_attributes=True)


class DocumentSignatoryOptions(BaseModel):
    department_id: int
    document_type: str
    default_staff_id: Optional[int] = None
    staff: list[DepartmentStaffResponse]


class DocumentGenerationRequest(BaseModel):
    signatory_id: int
    include_signature: bool = False
