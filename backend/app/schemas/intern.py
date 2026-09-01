from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel


class InternBase(BaseModel):
    name: str
    father_name: str
    gender: str
    cnic: str
    email: Optional[str] = None
    mobile_number: Optional[str] = None

    university: str
    discipline: str
    department_id: int

    project_name: Optional[str] = None
    skills: Optional[str] = None

    start_date: date
    duration_weeks: int
    valid_until: date

    mentor_id: Optional[int] = None
    supervisor_id: Optional[int] = None
    manager_id: Optional[int] = None


class InternCreate(InternBase):
    pass


class InternUpdate(BaseModel):
    name: Optional[str] = None
    father_name: Optional[str] = None
    gender: Optional[str] = None
    cnic: Optional[str] = None
    email: Optional[str] = None
    mobile_number: Optional[str] = None

    university: Optional[str] = None
    discipline: Optional[str] = None
    department_id: Optional[int] = None

    project_name: Optional[str] = None
    cnic_path: Optional[str] = None
    photo_path: Optional[str] = None
    ID_card_path: Optional[str] = None
    university_id_card_path: Optional[str] = None
    CV_path: Optional[str] = None
    skills: Optional[str] = None

    start_date: Optional[date] = None
    duration_weeks: Optional[int] = None
    valid_until: Optional[date] = None

    mentor_id: Optional[int] = None
    supervisor_id: Optional[int] = None
    manager_id: Optional[int] = None


class InternResponse(InternBase):
    id: int
    unique_id: str

    department_name: str
    department_code: str

    photo_path: Optional[str] = None
    cnic_path: Optional[str] = None
    ID_card_path: Optional[str] = None
    university_id_card_path: Optional[str] = None
    CV_path: Optional[str] = None

    created_at: datetime

    class Config:
        from_attributes = True


class InternDashboardItem(BaseModel):
    """Compact dashboard payload with the fields shown in the intern register."""

    id: int
    unique_id: str
    name: str
    cnic: str
    email: Optional[str] = None
    mobile_number: Optional[str] = None
    university: str
    department_name: str
    department_code: str
    start_date: date
    valid_until: date
    photo_path: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class InternDashboardPage(BaseModel):
    items: list[InternDashboardItem]
    total: int
    page: int
    page_size: int
    pages: int


class InternDashboardFilterOptions(BaseModel):
    departments: list[str]
    genders: list[str]
    universities: list[str]


class InternFormOptions(BaseModel):
    universities: list[str]
    disciplines: list[str]
    skills: list[str]


class InternVerificationResponse(BaseModel):
    """Public, non-sensitive intern verification payload used by QR scans."""

    unique_id: str
    name: str
    department_name: str
    department_code: str
    university: str
    gender: str
    skills: Optional[str] = None
    project_name: Optional[str] = None
    start_date: date
    valid_until: date
    status: str

    class Config:
        from_attributes = True
