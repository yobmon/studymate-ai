"""Add user ai_provider column

Revision ID: 9c2b4f1a8d10
Revises: 4d77694e3a47
Create Date: 2026-12-29 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '9c2b4f1a8d10'
down_revision: Union[str, Sequence[str], None] = '4d77694e3a47'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'users',
        sa.Column('ai_provider', sa.String(length=20), server_default='gemini', nullable=False),
    )


def downgrade() -> None:
    op.drop_column('users', 'ai_provider')
