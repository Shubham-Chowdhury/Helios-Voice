"""Safe database schema extension for ApplicationRecord registration fields.
Preserves all existing data and rows.
"""

import sqlite3
import os
import logging

logger = logging.getLogger(__name__)

NEW_COLUMNS = [
    ("notification_consent", "BOOLEAN DEFAULT 1"),
    ("registration_confirmed_at", "DATETIME"),
    ("eligibility_assessment", "JSON"),
    ("assessed_at", "DATETIME"),
    ("preparation_status", "VARCHAR(64) DEFAULT 'ready_for_review'"),
    ("collected_data", "JSON"),
    ("scheme_version_checked", "INTEGER DEFAULT 1"),
    ("last_scheme_update_at", "DATETIME"),
    ("withdrawn_at", "DATETIME"),
    ("cancellation_reason", "TEXT"),
]


def run_migration_on_db_file(db_path: str = "backend/helios_dev.db") -> None:
    """Safely apply schema additions to the specified SQLite database file."""
    if not os.path.exists(db_path):
        if os.path.exists("helios_dev.db"):
            db_path = "helios_dev.db"
        else:
            return

    conn = sqlite3.connect(db_path)
    cur = conn.cursor()
    cur.execute("PRAGMA table_info(applications)")
    existing_cols = {row[1] for row in cur.fetchall()}

    for col_name, col_type in NEW_COLUMNS:
        if col_name not in existing_cols:
            logger.info("Migrating applications table: adding column %s %s", col_name, col_type)
            cur.execute(f"ALTER TABLE applications ADD COLUMN {col_name} {col_type}")

    conn.commit()
    conn.close()


if __name__ == "__main__":
    run_migration_on_db_file()
    print("Migration completed successfully.")
