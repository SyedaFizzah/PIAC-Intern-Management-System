from pydantic import BaseModel


class ManagerBase(BaseModel):
    name: str
    designation: str
    department_id: int


class ManagerCreate(ManagerBase):
    pass


class ManagerResponse(ManagerBase):
    id: int
    department_name: str

    class Config:
        from_attributes = True