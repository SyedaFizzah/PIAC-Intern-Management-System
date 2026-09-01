import os
import sys
from pathlib import Path

from alembic import context
from sqlalchemy import engine_from_config, pool
from dotenv import load_dotenv

# Make sure `app` package is importable
sys.path.append(str(Path(__file__).resolve().parents[1]))

load_dotenv()

from app.database import Base
# Import every model so they're registered on Base.metadata
from app.models.admin import Admin
from app.models.department import Department
from app.models.intern import Intern
from app.models.department_staff import DepartmentStaff
from app.models.document_signatory_default import DocumentSignatoryDefault

config = context.config

# Override the ini file's DB URL with the real one from .env
db_url = os.getenv("DATABASE_URL")
config.set_main_option("sqlalchemy.url", db_url.replace("%", "%%"))

target_metadata = Base.metadata


def run_migrations_offline() -> None:
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    with connectable.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()