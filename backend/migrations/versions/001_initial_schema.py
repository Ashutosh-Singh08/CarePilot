"""Initial CarePilot schema migration."""

from alembic import op
import sqlalchemy as sa

revision = "001_initial_schema"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Base tables are aligned with app/models/db_models.py and database/schema/schema.sql
    pass


def downgrade() -> None:
    pass
