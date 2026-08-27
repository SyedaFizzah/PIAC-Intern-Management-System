"""expand intern gender length

Revision ID: 30f0ca8e0f3a
Revises: 4f91ac12d0f1
Create Date: 2026-08-27 17:21:01.675812

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '30f0ca8e0f3a'
down_revision: Union[str, Sequence[str], None] = '4f91ac12d0f1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade():
    op.alter_column(
        "interns",
        "gender",
        existing_type=sa.String(length=10),
        type_=sa.String(length=30),
        existing_nullable=False,
    )


def downgrade():
    op.alter_column(
        "interns",
        "gender",
        existing_type=sa.String(length=30),
        type_=sa.String(length=10),
        existing_nullable=False,
    )
