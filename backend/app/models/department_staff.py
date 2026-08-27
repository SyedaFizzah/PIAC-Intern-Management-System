from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import relationship

from app.database import Base


class DepartmentStaff(Base):
    __tablename__ = "department_staff"
    __table_args__ = (
        UniqueConstraint(
            "department_id",
            "name",
            "designation",
            name="uq_department_staff_identity",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, index=True)
    designation = Column(String(100), nullable=False)
    department_id = Column(
        Integer,
        ForeignKey("department.id"),
        nullable=False,
        index=True,
    )
    signature_path = Column(String(255), nullable=True)
    is_default_supervisor = Column(Boolean, nullable=False, default=False)
    active = Column(Boolean, nullable=False, default=True)

    department = relationship("Department", back_populates="staff")

    interns_as_manager = relationship(
        "Intern",
        back_populates="manager",
        foreign_keys="Intern.manager_id",
    )
    interns_as_supervisor = relationship(
        "Intern",
        back_populates="supervisor",
        foreign_keys="Intern.supervisor_id",
    )
    interns_as_mentor = relationship(
        "Intern",
        back_populates="mentor",
        foreign_keys="Intern.mentor_id",
    )

    @property
    def department_name(self) -> str | None:
        return self.department.name if self.department else None

    @property
    def has_signature(self) -> bool:
        return bool(self.signature_path)
