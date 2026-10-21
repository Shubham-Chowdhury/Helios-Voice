"""Pulse Ingestion and Deduplication Service."""

from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.pulse import PulseUpdateRecord


async def ingest_pulse_update(session: AsyncSession, update_data: dict) -> tuple[PulseUpdateRecord, bool]:
    """Ingest scheme revision/update with provenance deduplication.
    
    Returns (record, is_created).
    """
    scheme_id = update_data["schemeId"]
    headline = update_data["headline"]

    # Deduplicate against existing update for same scheme with same headline
    stmt = select(PulseUpdateRecord).where(
        PulseUpdateRecord.scheme_id == scheme_id,
        PulseUpdateRecord.headline == headline,
    )
    result = await session.execute(stmt)
    existing = result.scalars().first()

    if existing:
        return existing, False

    record_id = update_data.get("id") or f"pulse-{scheme_id}-{int(datetime.now(UTC).timestamp())}"
    source_ts = datetime.fromisoformat(update_data["sourceTimestamp"])
    effective_dt = datetime.fromisoformat(update_data["effectiveDate"])

    record = PulseUpdateRecord(
        id=record_id,
        scheme_id=scheme_id,
        scheme_title=update_data["schemeTitle"],
        change_type=update_data["changeType"],
        headline=headline,
        change_summary=update_data["changeSummary"],
        detailed_diff=update_data.get("detailedDiff", []),
        impact_level=update_data.get("impactLevel", "medium"),
        source_timestamp=source_ts,
        official_gazette_ref=update_data.get("officialGazetteRef"),
        official_source_url=update_data["officialSourceUrl"],
        effective_date=effective_dt,
        is_synthetic_update=update_data.get("isSyntheticUpdate", False),
    )
    session.add(record)
    await session.flush()
    return record, True
