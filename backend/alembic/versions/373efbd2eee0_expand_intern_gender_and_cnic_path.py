"""expand intern gender and cnic path

Revision ID: 373efbd2eee0
Revises: 30f0ca8e0f3a
Create Date: 2026-08-27 17:45:08.499230

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '373efbd2eee0'
down_revision: Union[str, Sequence[str], None] = '30f0ca8e0f3a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
