from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship

from app.database import Base


class Department(Base):
    __tablename__ = "department"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, index=True, nullable=False)
    code = Column(String(10), unique=True, index=True, nullable=False)

    interns = relationship("Intern", back_populates="department")
    staff = relationship(
        "DepartmentStaff",
        back_populates="department",
        cascade="all, delete-orphan",
    )
