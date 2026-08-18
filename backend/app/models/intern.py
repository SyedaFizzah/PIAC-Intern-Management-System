from sqlalchemy import (
    Column,
    Integer,
    String,
    Date,
    DateTime,
    ForeignKey,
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
    gender = Column(String(10), nullable=False)
    cnic = Column(String(15), nullable=False, unique=True)

    # Education
    university = Column(String(200), nullable=False)
    discipline = Column(String(100), nullable=False)

    # Department — single FK, matches Manager/Supervisor/Mentor pattern
    department_id = Column(
        Integer,
        ForeignKey("department.id"),
        nullable=False,
    )
    department = relationship("Department", back_populates="interns")

    # Certificate
    project_name = Column(String(255), nullable=True)

    # Identity
    cnic_path = Column(String(15), nullable=True)

    # Optional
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
    
    # Relationships
    mentor_id = Column(Integer, ForeignKey("mentors.id"), nullable=True)
    supervisor_id = Column(Integer, ForeignKey("supervisors.id"), nullable=True)
    manager_id = Column(Integer, ForeignKey("managers.id"), nullable=True)

    mentor = relationship("Mentor", back_populates="interns")
    supervisor = relationship("Supervisor", back_populates="interns")
    manager = relationship("Manager", back_populates="interns")

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    # Convenience read-only accessors so response schemas can still expose
    # department_name / department_code without duplicating columns.
    @property
    def department_name(self) -> str:
        return self.department.name if self.department else None

    @property
    def department_code(self) -> str:
        return self.department.code if self.department else None