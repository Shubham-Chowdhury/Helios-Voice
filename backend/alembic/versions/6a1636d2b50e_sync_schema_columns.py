"""sync_schema_columns

Revision ID: 6a1636d2b50e
Revises: 1e043df07a36
Create Date: 2027-01-01 00:33:41.565395

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "6a1636d2b50e"
down_revision: str | Sequence[str] | None = "1e043df07a36"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column("applications", sa.Column("notification_consent", sa.Boolean(), nullable=True))
    op.add_column(
        "applications",
        sa.Column("registration_confirmed_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column("applications", sa.Column("eligibility_assessment", sa.JSON(), nullable=True))
    op.add_column(
        "applications", sa.Column("assessed_at", sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column(
        "applications", sa.Column("preparation_status", sa.String(length=64), nullable=True)
    )
    op.add_column("applications", sa.Column("collected_data", sa.JSON(), nullable=True))
    op.add_column("applications", sa.Column("scheme_version_checked", sa.Integer(), nullable=True))
    op.add_column(
        "applications",
        sa.Column("last_scheme_update_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "applications", sa.Column("withdrawn_at", sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column("applications", sa.Column("cancellation_reason", sa.Text(), nullable=True))
    op.add_column(
        "schemes",
        sa.Column(
            "publication_status",
            sa.String(length=32),
            server_default=sa.text("'published'"),
            nullable=False,
        ),
    )
    op.create_index(
        op.f("ix_schemes_publication_status"), "schemes", ["publication_status"], unique=False
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index(op.f("ix_schemes_publication_status"), table_name="schemes")
    op.drop_column("schemes", "publication_status")
    op.drop_column("applications", "cancellation_reason")
    op.drop_column("applications", "withdrawn_at")
    op.drop_column("applications", "last_scheme_update_at")
    op.drop_column("applications", "scheme_version_checked")
    op.drop_column("applications", "collected_data")
    op.drop_column("applications", "preparation_status")
    op.drop_column("applications", "assessed_at")
    op.drop_column("applications", "eligibility_assessment")
    op.drop_column("applications", "registration_confirmed_at")
    op.drop_column("applications", "notification_consent")
