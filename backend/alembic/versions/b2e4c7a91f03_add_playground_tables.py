"""Add playground project and file tables

Revision ID: b2e4c7a91f03
Revises: 9c2b4f1a8d10
Create Date: 2026-12-30 10:35:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b2e4c7a91f03'
down_revision: Union[str, Sequence[str], None] = '9c2b4f1a8d10'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'playground_projects',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=120), nullable=False),
        sa.Column('description', sa.String(length=500), nullable=True),
        sa.Column('language', sa.String(length=40), nullable=False, server_default='web'),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_playground_projects_id'), 'playground_projects', ['id'], unique=False)
    op.create_index(op.f('ix_playground_projects_user_id'), 'playground_projects', ['user_id'], unique=False)

    op.create_table(
        'playground_files',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('project_id', sa.Integer(), nullable=False),
        sa.Column('path', sa.String(length=255), nullable=False),
        sa.Column('language', sa.String(length=30), nullable=False, server_default='javascript'),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['project_id'], ['playground_projects.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_playground_files_id'), 'playground_files', ['id'], unique=False)
    op.create_index(op.f('ix_playground_files_project_id'), 'playground_files', ['project_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_playground_files_project_id'), table_name='playground_files')
    op.drop_index(op.f('ix_playground_files_id'), table_name='playground_files')
    op.drop_table('playground_files')
    op.drop_index(op.f('ix_playground_projects_user_id'), table_name='playground_projects')
    op.drop_index(op.f('ix_playground_projects_id'), table_name='playground_projects')
    op.drop_table('playground_projects')
