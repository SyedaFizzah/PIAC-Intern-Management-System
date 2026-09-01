"""add intern contact details

Revision ID: f17a6c42b8e1
Revises: e52b7a91c3d4
Create Date: 2026-09-01

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "f17a6c42b8e1"
down_revision: Union[str, None] = "e52b7a91c3d4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "interns",
        sa.Column("email", sa.String(length=255), nullable=True),
    )
    op.add_column(
        "interns",
        sa.Column("mobile_number", sa.String(length=30), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("interns", "mobile_number")
    op.drop_column("interns", "email")
