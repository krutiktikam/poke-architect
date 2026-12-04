"""enable RLS on all public PostgreSQL tables

Revision ID: 0006
Revises: 0005
Create Date: 2026-12-03 15:45:00.000000

Supabase exposes the public schema through its REST API, so tables without
Row Level Security (RLS) enabled are readable with the public anon key.
The backend connects as the postgres role, which bypasses RLS, so enabling RLS
with no policies blocks the REST API without affecting the app. RLS was
already enabled by hand on production on the day of this change, and this
migration makes fresh databases match.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '0006'
down_revision: Union[str, Sequence[str], None] = '0005'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Enable Row Level Security on all public schema tables on PostgreSQL."""
    if op.get_bind().dialect.name != "postgresql":
        return

    op.execute(
        sa.text(
            """
            DO $$
            DECLARE
                tbl RECORD;
            BEGIN
                FOR tbl IN
                    SELECT tablename
                    FROM pg_tables
                    WHERE schemaname = 'public'
                LOOP
                    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl.tablename);
                END LOOP;
            END
            $$;
            """
        )
    )


def downgrade() -> None:
    """No-op: security hardening is not silently reverted."""
    # Security hardening is not silently reverted.
    pass
