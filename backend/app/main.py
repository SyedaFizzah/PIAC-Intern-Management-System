# Application entry: expose FastAPI `app` and include routers
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Import all models so SQLAlchemy string relationships are registered.
# Database schema creation/upgrades are intentionally handled by Alembic,
# not Base.metadata.create_all(), to avoid tables appearing before migrations.
from app.models.admin import Admin
from app.models.department import Department
from app.models.department_staff import DepartmentStaff
from app.models.document_signatory_default import DocumentSignatoryDefault
from app.models.intern import Intern
from app.routers import (
    auth,
    department,
    department_staff,
    id_card,
    intern,
    internship_certificate,
    offer_letter,
    security_letter,
    uploads,
)


app = FastAPI(title="PIA Intern System")

app.include_router(auth.router)
app.include_router(department.router)
app.include_router(department_staff.router)
app.include_router(intern.router)
app.include_router(id_card.router)
app.include_router(internship_certificate.router)
app.include_router(offer_letter.router)
app.include_router(security_letter.router)
app.include_router(uploads.router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)
