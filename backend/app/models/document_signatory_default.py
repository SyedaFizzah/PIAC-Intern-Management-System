from sqlalchemy import Column, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import relationship

from app.database import Base


class DocumentSignatoryDefault(Base):
    __tablename__ = "document_signatory_defaults"
    __table_args__ = (
        UniqueConstraint(
            "department_id",
            "document_type",
            name="uq_document_signatory_department_type",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    department_id = Column(
        Integer,
        ForeignKey("department.id"),
        nullable=False,
        index=True,
    )
    document_type = Column(String(40), nullable=False)
    staff_id = Column(
        Integer,
        ForeignKey("department_staff.id"),
        nullable=False,
    )

    department = relationship("Department")
    staff = relationship("DepartmentStaff")
