# Application entry: expose FastAPI `app` and include routers
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine

# Import all models so they are registered on Base.metadata before create_all runs.
from app.models.admin import Admin
from app.models.department import Department
from app.models.intern import Intern
from app.models.manager import Manager
from app.models.mentor import Mentor
from app.models.supervisor import Supervisor
from app.routers import (
    auth,
    department,
    id_card,
    intern,
    internship_certificate,
    manager,
    mentor,
    offer_letter,
    security_letter,
    supervisor,
    uploads,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="PIA Intern System", lifespan=lifespan)

app.include_router(auth.router)
app.include_router(department.router)
app.include_router(intern.router)
app.include_router(id_card.router)
app.include_router(internship_certificate.router)
app.include_router(manager.router)
app.include_router(mentor.router)
app.include_router(offer_letter.router)
app.include_router(security_letter.router)
app.include_router(supervisor.router)
app.include_router(uploads.router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
