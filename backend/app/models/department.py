from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship

from app.database import Base


class Department(Base):

    __tablename__ = "department"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, index=True, nullable=False)
    code = Column(String(10), unique=True, index=True, nullable=False)

    interns = relationship("Intern", back_populates="department")
    mentors = relationship("Mentor", back_populates="department")
    supervisors = relationship("Supervisor", back_populates="department")
    managers = relationship("Manager", back_populates="department")