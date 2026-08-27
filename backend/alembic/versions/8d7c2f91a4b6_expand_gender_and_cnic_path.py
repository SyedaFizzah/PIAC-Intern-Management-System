"""expand intern gender and cnic path

Revision ID: 8d7c2f91a4b6
Revises: 4f91ac12d0f1
Create Date: 2026-08-27
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "8d7c2f91a4b6"
down_revision: Union[str, None] = "373efbd2eee0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # "Prefer not to say" does not fit in the old gender column.
    op.alter_column(
        "interns",
        "gender",
        existing_type=sa.String(length=10),
        type_=sa.String(length=30),
        existing_nullable=False,
    )

    # cnic_path now stores a filesystem path to one CNIC PDF (front + back).
    op.alter_column(
        "interns",
        "cnic_path",
        existing_type=sa.String(length=15),
        type_=sa.String(length=255),
        existing_nullable=True,
    )


def downgrade() -> None:
    # Only downgrade if no stored path exceeds 15 characters and no gender
    # value exceeds 10 characters, otherwise SQL Server can reject/truncate it.
    op.alter_column(
        "interns",
        "cnic_path",
        existing_type=sa.String(length=255),
        type_=sa.String(length=15),
        existing_nullable=True,
    )

    op.alter_column(
        "interns",
        "gender",
        existing_type=sa.String(length=30),
        type_=sa.String(length=10),
        existing_nullable=False,
    )
