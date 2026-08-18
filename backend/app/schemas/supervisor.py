from pydantic import BaseModel


class SupervisorBase(BaseModel):
    name: str
    designation: str
    department_id: int


class SupervisorCreate(SupervisorBase):
    pass


class SupervisorResponse(SupervisorBase):
    id: int
    department_name: str

    class Config:
        from_attributes = True