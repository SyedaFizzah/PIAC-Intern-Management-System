"""add admin recovery email

Revision ID: 4f91ac12d0f1
Revises: bf3328ab99b6
Create Date: 2026-08-25
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "4f91ac12d0f1"
down_revision: Union[str, None] = "bf3328ab99b6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "admins",
        sa.Column("email", sa.String(length=255), nullable=True),
    )

    op.create_index(
        "ix_admins_email",
        "admins",
        ["email"],
        unique=True,
        mssql_where=sa.text("email IS NOT NULL"),
    )


def downgrade() -> None:
    op.drop_index(
        "ix_admins_email",
        table_name="admins",
    )

    op.drop_column("admins", "email")