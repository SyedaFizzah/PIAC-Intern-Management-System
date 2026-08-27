"""track one-time security-letter inclusion

Revision ID: e52b7a91c3d4
Revises: c84f2e61a7d9
Create Date: 2026-08-28

Adds a nullable timestamp to interns. Once a security letter containing an
intern is generated successfully, the timestamp is set and that intern is
blocked from future security-letter batches.
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "e52b7a91c3d4"
down_revision: Union[str, None] = "c84f2e61a7d9"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "interns",
        sa.Column(
            "security_letter_issued_at",
            sa.DateTime(timezone=True),
            nullable=True,
        ),
    )
    op.create_index(
        "ix_interns_security_letter_issued_at",
        "interns",
        ["security_letter_issued_at"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(
        "ix_interns_security_letter_issued_at",
        table_name="interns",
    )
    op.drop_column("interns", "security_letter_issued_at")
