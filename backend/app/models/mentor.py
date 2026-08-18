from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship

from app.database import Base


class Mentor(Base):
    __tablename__ = "mentors"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(100), nullable=False)
    designation = Column(String(100), nullable=False)
    
    department_id = Column(
        Integer,
        ForeignKey("department.id"),
        nullable=False,
    )
    department = relationship("Department", back_populates="mentors")

    interns = relationship("Intern", back_populates="mentor")
    
    @property
    def department_name(self) -> str:
        return self.department.name if self.department else None