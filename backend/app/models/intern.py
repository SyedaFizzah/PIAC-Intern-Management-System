from sqlalchemy import (
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class Intern(Base):
    __tablename__ = "interns"

    id = Column(Integer, primary_key=True, index=True)
    unique_id = Column(String(50), unique=True, index=True, nullable=False)

    # Personal Information
    name = Column(String(100), index=True, nullable=False)
    father_name = Column(String(100), nullable=False)
    gender = Column(String(30), nullable=False)
    cnic = Column(String(15), nullable=False, unique=True)
    email = Column(String(255), nullable=True)
    mobile_number = Column(String(30), nullable=True)

    # Education
    university = Column(String(200), nullable=False)
    discipline = Column(String(100), nullable=False)

    # Department
    department_id = Column(
        Integer,
        ForeignKey("department.id"),
        nullable=False,
    )
    department = relationship("Department", back_populates="interns")

    # Certificate / project
    project_name = Column(String(255), nullable=True)

    # Documents
    cnic_path = Column(String(255), nullable=True)
    # Set only after a security letter containing this intern has been
    # generated successfully. A non-null value prevents duplicate inclusion.
    security_letter_issued_at = Column(DateTime(timezone=True), nullable=True)
    skills = Column(Text, nullable=True)

    # Internship
    start_date = Column(Date, nullable=False)
    duration_weeks = Column(Integer, nullable=False)
    valid_until = Column(Date, nullable=False)

    # Files
    photo_path = Column(String(255), nullable=True)
    ID_card_path = Column(String(255), nullable=True)
    university_id_card_path = Column(String(255), nullable=True)
    CV_path = Column(String(255), nullable=True)
    qr_code_path = Column(String(255), nullable=True)

    # Manager, supervisor and mentor are assignments to department staff.
    mentor_id = Column(Integer, ForeignKey("department_staff.id"), nullable=True)
    supervisor_id = Column(Integer, ForeignKey("department_staff.id"), nullable=True)
    manager_id = Column(Integer, ForeignKey("department_staff.id"), nullable=True)

    mentor = relationship(
        "DepartmentStaff",
        back_populates="interns_as_mentor",
        foreign_keys=[mentor_id],
    )
    supervisor = relationship(
        "DepartmentStaff",
        back_populates="interns_as_supervisor",
        foreign_keys=[supervisor_id],
    )
    manager = relationship(
        "DepartmentStaff",
        back_populates="interns_as_manager",
        foreign_keys=[manager_id],
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    @property
    def department_name(self) -> str | None:
        return self.department.name if self.department else None

    @property
    def department_code(self) -> str | None:
        return self.department.code if self.department else None
