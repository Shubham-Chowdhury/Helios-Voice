"""Database Fixture Seeding Script."""

import asyncio
import json
import sys
from datetime import UTC, datetime
from pathlib import Path

# Ensure backend root is on sys.path
backend_path = Path(__file__).resolve().parent.parent
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

from sqlalchemy import select

from app.db.session import AsyncSessionLocal
from app.models.document import DocumentVaultRecord
from app.models.eligibility import EligibilityEvaluationRecord
from app.models.pulse import PulseUpdateRecord
from app.models.scheme import SchemeRecord
from app.models.signals import SignalNotificationRecord
from app.models.track import ApplicationRecord
from app.models.trust_scan import TrustScanReportRecord
from app.models.user import UserProfileRecord, UserRecord

FIXTURES_DIR = backend_path / "app" / "db" / "fixtures"


def parse_iso(dt_str: str | None) -> datetime:
    if not dt_str:
        return datetime.now(UTC)
    try:
        # Replace 'Z' with '+00:00' for standard fromisoformat parsing
        clean_str = dt_str.replace("Z", "+00:00")
        return datetime.fromisoformat(clean_str)
    except (ValueError, TypeError):
        return datetime.now(UTC)


async def seed_profiles(session) -> int:
    path = FIXTURES_DIR / "profiles.json"
    if not path.exists():
        return 0
    with open(path, "r", encoding="utf-8") as f:
        profiles_data = json.load(f)

    count = 0
    for p in profiles_data:
        user = await session.get(UserRecord, p["id"])
        if not user:
            user = UserRecord(id=p["id"], email=p.get("email"), is_active=True)
            session.add(user)
            await session.flush()

        profile = await session.get(UserProfileRecord, p["id"])
        if not profile:
            profile = UserProfileRecord(
                user_id=p["id"],
                display_name=p["displayName"],
                phone_masked=p.get("phoneNumberMasked"),
                preferred_language=p.get("preferredLanguage", "en"),
                demographics=p.get("demographics", {}),
                notification_preferences=p.get("notificationPreferences", {}),
                consent=p.get("consent", {}),
                is_synthetic_demo_profile=p.get("isSyntheticDemoProfile", True),
            )
            session.add(profile)
            count += 1
    return count


async def seed_schemes(session) -> int:
    count = 0
    seen_ids = set()
    seen_slugs = set()

    # Pre-populate with any schemes already in session or DB
    existing_records = await session.execute(select(SchemeRecord.id, SchemeRecord.slug))
    for r_id, r_slug in existing_records.all():
        seen_ids.add(r_id)
        seen_slugs.add(r_slug)

    for filename in [
        "mock_schemes.json",
        "real_schemes.json",
        "curated_50_schemes.json",
        "synthetic_150_schemes.json",
    ]:
        path = FIXTURES_DIR / filename
        if not path.exists():
            continue
        with open(path, "r", encoding="utf-8") as f:
            schemes_data = json.load(f)

        for s in schemes_data:
            sid = s["id"]
            if sid in seen_ids:
                continue

            title = s.get("title") or s.get("name", sid)
            slug = s.get("slug") or sid
            if slug in seen_slugs:
                slug = f"{slug}-{sid}"

            seen_ids.add(sid)
            seen_slugs.add(slug)
            tagline = s.get("tagline") or s.get("benefitOneLine", "")
            summary = s.get("summary") or s.get("benefitOneLine", "")
            desc = (
                s.get("detailedDescription")
                or s.get("detailed_description")
                or "\n".join(s.get("benefits", []))
                or summary
            )

            # Benefits mapping
            raw_benefits = s.get("benefits", [])
            if raw_benefits and isinstance(raw_benefits[0], str):
                benefits = [
                    {"type": "direct_benefit_transfer", "title": b, "summary": b}
                    for b in raw_benefits
                ]
            else:
                benefits = raw_benefits

            # Required documents mapping
            raw_docs = s.get("requiredDocuments") or s.get("documents", [])
            if raw_docs and isinstance(raw_docs[0], str):
                docs = [
                    {"documentType": d, "label": d, "description": d, "isMandatory": True}
                    for d in raw_docs
                ]
            else:
                docs = raw_docs

            # Official source mapping
            official_source = s.get("officialSource") or {
                "ministryName": s.get("ministry", "Government of India"),
                "departmentAuthority": s.get("ministry", "Central Ministry"),
                "officialPortalUrl": s.get("officialUrl", "https://india.gov.in"),
                "lastVerifiedDate": datetime.now(UTC).isoformat(),
                "verificationStatus": s.get("verificationStatus", "VERIFIED"),
            }

            # Construct structured eligibility rules if not provided
            rules = s.get("eligibilityRules", [])
            if not rules:
                if s.get("targetOccupations") and "all" not in s["targetOccupations"]:
                    rules.append({
                        "criterionId": f"{s['id']}-crit-occupation",
                        "field": "occupation",
                        "label": "Occupation Category",
                        "description": f"Target occupations: {', '.join(s['targetOccupations'])}",
                        "operator": "in",
                        "expectedValue": s["targetOccupations"],
                        "isMandatory": True,
                    })
                if s.get("minAge") is not None and s.get("maxAge") is not None:
                    rules.append({
                        "criterionId": f"{s['id']}-crit-age",
                        "field": "age",
                        "label": "Age Range",
                        "description": f"Age must be between {s['minAge']} and {s['maxAge']} years",
                        "operator": "between",
                        "expectedValue": [s["minAge"], s["maxAge"]],
                        "isMandatory": True,
                    })
                if s.get("requiresBplOrScSt"):
                    rules.append({
                        "criterionId": f"{s['id']}-crit-category",
                        "field": "socialCategory",
                        "label": "Social / Income Category",
                        "description": "Priority for BPL, SC, ST or marginalized households",
                        "operator": "in",
                        "expectedValue": ["sc", "st", "obc", "other"],
                        "isMandatory": False,
                    })

            is_synthetic = s.get(
                "isSyntheticRecord",
                s.get("is_synthetic_record", filename == "synthetic_150_schemes.json"),
            )
            record = SchemeRecord(
                id=s["id"],
                slug=slug,
                title=title,
                short_code=s.get("shortCode") or s.get("short_code"),
                tagline=tagline,
                summary=summary,
                detailed_description=desc,
                category=s.get("category", "other").lower(),
                jurisdiction=s.get("jurisdiction", "central"),
                state=s.get("state"),
                target_audience=s.get("targetAudience")
                or s.get("target_audience")
                or s.get("targetOccupations", []),
                benefits=benefits,
                eligibility_rules=rules or s.get("eligibility_rules", []),
                required_documents=docs or s.get("required_documents", []),
                deadline_info=s.get("deadlineInfo")
                or s.get("deadline_info", {"hasDeadline": False, "isOngoing": True}),
                official_source=official_source,
                tags=s.get("tags") or s.get("targetOccupations", []),
                is_featured=s.get("isFeatured") or s.get("isPopular", False),
                popularity_score=float(
                    s.get("popularityScore", 85.0 if s.get("isPopular") else 50.0)
                ),
                published_at=parse_iso(s.get("publishedAt")),
                is_synthetic_record=bool(is_synthetic),
            )
            session.add(record)
            count += 1
    return count


async def seed_eligibility(session) -> int:
    path = FIXTURES_DIR / "eligibility.json"
    if not path.exists():
        return 0
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)

    count = 0
    for idx, e in enumerate(data):
        eval_id = f"eval-seed-{idx + 1}"
        existing = await session.get(EligibilityEvaluationRecord, eval_id)
        if not existing:
            record = EligibilityEvaluationRecord(
                id=eval_id,
                scheme_id=e["schemeId"],
                user_id=e.get("userId"),
                scheme_title=e["schemeTitle"],
                state=e["state"],
                confidence_score=float(e["confidenceScore"]),
                summary_reasons=e.get("summaryReasons", []),
                evaluated_criteria=e.get("evaluatedCriteria", []),
                missing_information=e.get("missingInformation", []),
                estimated_benefit_summary=e.get("estimatedBenefitSummary"),
                official_rule_reference=e.get("officialRuleReference"),
                recommended_action=e.get("recommendedAction", ""),
                evaluated_at=parse_iso(e.get("evaluatedAt")),
                engine_version=e.get("engineVersion", "2.4.0"),
                is_synthetic_evaluation=e.get("isSyntheticEvaluation", True),
            )
            session.add(record)
            count += 1
    return count


async def seed_trust_scan(session) -> int:
    path = FIXTURES_DIR / "trust_scan.json"
    if not path.exists():
        return 0
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)

    count = 0
    for t in data:
        existing = await session.get(TrustScanReportRecord, t["id"])
        if not existing:
            record = TrustScanReportRecord(
                id=t["id"],
                target_query_or_url=t["targetQueryOrUrl"],
                associated_scheme_id=t.get("associatedSchemeId"),
                overall_state=t["overallState"],
                safety_score=float(t["safetyScore"]),
                executive_summary=t["executiveSummary"],
                evidence=t.get("evidence", []),
                confirmed_claims=t.get("confirmedClaims", []),
                conflicts=t.get("conflicts", []),
                unknowns=t.get("unknowns", []),
                official_sources=t.get("officialSources", []),
                safe_next_steps=t.get("safeNextSteps", []),
                analyzer_version=t.get("analyzerVersion", "1.9.4"),
                verified_at=parse_iso(t.get("verifiedAt")),
                is_synthetic_report=t.get("isSyntheticReport", True),
            )
            session.add(record)
            count += 1
    return count


async def seed_pulse(session) -> int:
    path = FIXTURES_DIR / "pulse.json"
    if not path.exists():
        return 0
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)

    count = 0
    for p in data:
        existing = await session.get(PulseUpdateRecord, p["id"])
        if not existing:
            record = PulseUpdateRecord(
                id=p["id"],
                scheme_id=p["schemeId"],
                scheme_title=p["schemeTitle"],
                change_type=p["changeType"],
                headline=p["headline"],
                change_summary=p["changeSummary"],
                detailed_diff=p.get("detailedDiff", []),
                impact_level=p.get("impactLevel", "medium"),
                source_timestamp=parse_iso(p.get("sourceTimestamp")),
                official_gazette_ref=p.get("officialGazetteRef"),
                official_source_url=p["officialSourceUrl"],
                effective_date=parse_iso(p.get("effectiveDate")),
                is_synthetic_update=p.get("isSyntheticUpdate", True),
            )
            session.add(record)
            count += 1
    return count


async def seed_documents(session) -> int:
    path = FIXTURES_DIR / "documents.json"
    if not path.exists():
        return 0
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)

    count = 0
    for d in data:
        # Ensure user exists
        user = await session.get(UserRecord, d["userId"])
        if not user:
            user = UserRecord(id=d["userId"], is_active=True)
            session.add(user)
            await session.flush()

        existing = await session.get(DocumentVaultRecord, d["id"])
        if not existing:
            record = DocumentVaultRecord(
                id=d["id"],
                user_id=d["userId"],
                file_name=d["fileName"],
                file_size_bytes=int(d["fileSizeBytes"]),
                mime_type=d["mimeType"],
                category=d["category"],
                custom_label=d.get("customLabel"),
                upload_state=d.get("uploadState", "uploaded"),
                extraction_state=d.get("extractionState", "unprocessed"),
                user_confirmation_state=d.get("userConfirmationState", "unconfirmed"),
                verification_state=d.get("verificationState", "unverified"),
                extracted_fields=d.get("extractedFields", []),
                issuing_authority=d.get("issuingAuthority"),
                issued_date=parse_iso(d.get("issuedDate")) if d.get("issuedDate") else None,
                expiry_date=parse_iso(d.get("expiryDate")) if d.get("expiryDate") else None,
                certificate_identifier_masked=d.get("certificateIdentifierMasked"),
                is_synthetic_document=d.get("isSyntheticDocument", True),
            )
            session.add(record)
            count += 1
    return count


async def seed_signals(session) -> int:
    path = FIXTURES_DIR / "signals.json"
    if not path.exists():
        return 0
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)

    count = 0
    for s in data:
        # Ensure user exists
        user = await session.get(UserRecord, s["userId"])
        if not user:
            user = UserRecord(id=s["userId"], is_active=True)
            session.add(user)
            await session.flush()

        existing = await session.get(SignalNotificationRecord, s["id"])
        if not existing:
            record = SignalNotificationRecord(
                id=s["id"],
                user_id=s["userId"],
                category=s["category"],
                priority=s.get("priority", "medium"),
                title=s["title"],
                message=s["message"],
                related_scheme_id=s.get("relatedSchemeId"),
                related_application_id=s.get("relatedApplicationId"),
                action_target_uri=s.get("actionTargetUri"),
                action_label=s.get("actionLabel"),
                is_read=s.get("isRead", False),
                read_at=parse_iso(s.get("readAt")) if s.get("readAt") else None,
                delivery_status=s.get("deliveryStatus", "delivered"),
                delivered_at=parse_iso(s.get("deliveredAt")),
                expires_at=parse_iso(s.get("expiresAt")) if s.get("expiresAt") else None,
                is_synthetic_notification=s.get("isSyntheticNotification", True),
            )
            session.add(record)
            count += 1
    return count


async def seed_applications(session) -> int:
    path = FIXTURES_DIR / "applications.json"
    if not path.exists():
        return 0
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)

    count = 0
    for a in data:
        # Ensure user and scheme exist
        user = await session.get(UserRecord, a["userId"])
        if not user:
            user = UserRecord(id=a["userId"], is_active=True)
            session.add(user)
            await session.flush()

        scheme = await session.get(SchemeRecord, a["schemeId"])
        if not scheme:
            scheme = SchemeRecord(
                id=a["schemeId"],
                slug=f"scheme-{a['schemeId']}",
                title=a["schemeTitle"],
                tagline="",
                summary="",
                detailed_description="",
                category="other",
                jurisdiction="central",
            )
            session.add(scheme)
            await session.flush()

        existing = await session.get(ApplicationRecord, a["id"])
        if not existing:
            record = ApplicationRecord(
                id=a["id"],
                user_id=a["userId"],
                scheme_id=a["schemeId"],
                scheme_title=a["schemeTitle"],
                official_reference_number=a.get("officialReferenceNumber"),
                current_status=a["currentStatus"],
                status_label=a["statusLabel"],
                status_description=a["statusDescription"],
                last_status_sync_at=parse_iso(a.get("lastStatusSyncAt")),
                timeline=a.get("timeline", []),
                missing_requirements=a.get("missingRequirements", []),
                confirmation_checkpoints=a.get("confirmationCheckpoints", {}),
                official_tracking_url=a.get("officialTrackingUrl"),
                nodal_office_address=a.get("nodalOfficeAddress"),
                helpline_phone=a.get("helplinePhone"),
                applied_at=parse_iso(a.get("appliedAt")) if a.get("appliedAt") else None,
                is_synthetic_application=a.get("isSyntheticApplication", True),
            )
            session.add(record)
            count += 1
    return count


from app.services.rag.pipeline import IngestionPipeline


async def seed_rag(session) -> int:
    pipeline = IngestionPipeline()
    summary = await pipeline.run_pipeline(session, auto_commit=False)
    return summary.total_chunks_indexed


REQUIRED_TABLES = {
    "users",
    "user_profiles",
    "consent_audit_records",
    "schemes",
    "eligibility_evaluations",
    "trust_scan_reports",
    "pulse_updates",
    "vault_documents",
    "signal_notifications",
    "applications",
    "rag_documents",
    "rag_chunks",
}


async def verify_tables_exist(session) -> None:
    from sqlalchemy import inspect

    connection = await session.connection()
    tables = await connection.run_sync(lambda sync_conn: set(inspect(sync_conn).get_table_names()))
    missing = REQUIRED_TABLES - tables
    if missing:
        raise RuntimeError(
            f"Database schema is incomplete. Missing required tables: {sorted(missing)}. "
            f"Please run Alembic migrations first ('alembic upgrade head') before seeding."
        )


async def main():
    print("Verifying database schema and seeding database fixtures...")
    async with AsyncSessionLocal() as session:
        await verify_tables_exist(session)

    async with AsyncSessionLocal() as session, session.begin():
        profiles = await seed_profiles(session)
        await session.flush()
        schemes = await seed_schemes(session)
        await session.flush()
        evals = await seed_eligibility(session)
        await session.flush()
        trust = await seed_trust_scan(session)
        await session.flush()
        pulse = await seed_pulse(session)
        await session.flush()
        docs = await seed_documents(session)
        await session.flush()
        signals = await seed_signals(session)
        await session.flush()
        apps = await seed_applications(session)
        await session.flush()

    async with AsyncSessionLocal() as session, session.begin():
        rag_chunks = await seed_rag(session)
        await session.flush()

    print(
        f"Seeded: {profiles} profiles, {schemes} schemes, {evals} evaluations, {trust} trust scan reports, {pulse} pulse updates, {docs} documents, {signals} signals, {apps} applications, {rag_chunks} RAG knowledge chunks."
    )
    print("Database seeding completed successfully.")


if __name__ == "__main__":
    asyncio.run(main())

