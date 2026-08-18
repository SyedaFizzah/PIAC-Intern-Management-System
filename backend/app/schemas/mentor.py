from pydantic import BaseModel


class MentorBase(BaseModel):
    name: str
    designation: str
    department_id: int


class MentorCreate(MentorBase):
    pass


class MentorResponse(MentorBase):
    id: int
    department_name: str

    class Config:
        from_attributes = True