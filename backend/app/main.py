import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Import models so SQLAlchemy relationships are registered. Database schema
# changes are handled only by Alembic; runtime create_all() is intentionally
# not used because it can interfere with migration state.
from app.models.admin import Admin  # noqa: F401
from app.models.department import Department  # noqa: F401
from app.models.department_staff import DepartmentStaff  # noqa: F401
from app.models.document_signatory_default import DocumentSignatoryDefault  # noqa: F401
from app.models.intern import Intern  # noqa: F401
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


def _cors_origins() -> list[str]:
    origins = {
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
    }

    public_frontend = (
        os.getenv("PUBLIC_FRONTEND_URL")
        or os.getenv("PIAC_PUBLIC_FRONTEND_URL")
        or ""
    ).strip().rstrip("/")
    if public_frontend:
        origins.add(public_frontend)

    for raw in os.getenv("CORS_ORIGINS", "").split(","):
        value = raw.strip().rstrip("/")
        if value:
            origins.add(value)

    return sorted(origins)


app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins(),
    # Allow whichever localhost port Vite chooses during development while
    # keeping non-local origins explicit through PUBLIC_FRONTEND_URL/CORS_ORIGINS.
    allow_origin_regex=r"^http://(localhost|127\.0\.0\.1):\d+$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)
