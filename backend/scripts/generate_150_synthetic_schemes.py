"""Generate 150 Structured Synthetic Test Schemes across 10 Statutorily Balanced Categories.
All synthetic records are visibly labeled as SYNTHETIC TEST DATA, have is_synthetic_record = True,
and are indexed in RAG under source_name = 'synthetic_demo_store'.
"""

import asyncio
import json
import sys
from datetime import UTC, datetime
from pathlib import Path

# Add backend directory to sys.path
backend_path = Path(__file__).resolve().parent.parent
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

from sqlalchemy import delete, select

from app.db.session import AsyncSessionLocal
from app.models.rag import RAGChunkRecord, RAGDocumentRecord
from app.models.scheme import SchemeRecord
from app.services.rag.embeddings import get_default_embedder
from app.services.rag.processor import compute_sha256, semantic_chunk_document

CATEGORIES = [
    {
        "domain": "student_scholarships",
        "category": "Education",
        "count": 15,
        "prefix": "Student Scholarship Test Initiative",
        "audience": ["student"],
        "targetOccupations": ["student"],
        "minAge": 15,
        "maxAge": 28,
        "benefit_desc": "Demonstration educational stipend of ₹12,000 annually for tuition fees.",
    },
    {
        "domain": "higher_education",
        "category": "Education",
        "count": 15,
        "prefix": "Higher Education Support Test Scheme",
        "audience": ["student"],
        "targetOccupations": ["student"],
        "minAge": 17,
        "maxAge": 30,
        "benefit_desc": "Demonstration college fee concession and textbook allowance of ₹18,000 per academic year.",
    },
    {
        "domain": "senior_pensions",
        "category": "Pensions",
        "count": 15,
        "prefix": "Senior Citizen Welfare Test Allowance",
        "audience": ["retired_senior"],
        "targetOccupations": ["retired_senior"],
        "minAge": 60,
        "maxAge": 100,
        "benefit_desc": "Demonstration monthly senior pension benefit of ₹2,500 disbursed via DBT.",
    },
    {
        "domain": "healthcare_coverage",
        "category": "Healthcare",
        "count": 15,
        "prefix": "Medical Assistance Test Coverage",
        "audience": ["all"],
        "targetOccupations": ["farmer", "student", "artisan_craftsperson", "street_vendor_micro_entrepreneur", "agricultural_laborer", "unemployed_jobseeker", "retired_senior"],
        "minAge": 0,
        "maxAge": 99,
        "benefit_desc": "Demonstration hospital inpatient coverage up to ₹3,00,000 for verified secondary medical treatments.",
    },
    {
        "domain": "disability_support",
        "category": "Disability",
        "count": 15,
        "prefix": "Assistive Aid Disability Test Grant",
        "audience": ["differently_abled"],
        "targetOccupations": ["farmer", "student", "artisan_craftsperson", "street_vendor_micro_entrepreneur", "agricultural_laborer", "unemployed_jobseeker", "retired_senior"],
        "minAge": 5,
        "maxAge": 90,
        "benefit_desc": "Demonstration assistive device subsidy and accessibility grant of ₹15,000.",
    },
    {
        "domain": "women_child_welfare",
        "category": "Women & Child",
        "count": 15,
        "prefix": "Maternal & Child Nutritional Test Grant",
        "audience": ["women", "children"],
        "targetOccupations": ["homemaker", "agricultural_laborer", "unemployed_jobseeker"],
        "minAge": 18,
        "maxAge": 45,
        "benefit_desc": "Demonstration maternal nutrition financial assistance of ₹6,000 in three tranches.",
    },
    {
        "domain": "farmer_support",
        "category": "Agriculture",
        "count": 15,
        "prefix": "Agricultural Cultivator Test Incentive",
        "audience": ["farmer"],
        "targetOccupations": ["farmer"],
        "minAge": 18,
        "maxAge": 85,
        "benefit_desc": "Demonstration seed and bio-fertilizer input subsidy of ₹8,000 per cropping season.",
    },
    {
        "domain": "livelihood_skills",
        "category": "Employment",
        "count": 15,
        "prefix": "Vocational Skill Development Test Stipend",
        "audience": ["unemployed_jobseeker", "artisan_craftsperson"],
        "targetOccupations": ["unemployed_jobseeker", "artisan_craftsperson", "street_vendor_micro_entrepreneur"],
        "minAge": 18,
        "maxAge": 40,
        "benefit_desc": "Demonstration 3-month certified technical vocational training plus daily stipend of ₹300.",
    },
    {
        "domain": "housing_food",
        "category": "Housing",
        "count": 15,
        "prefix": "Shelter & Food Security Test Subsidy",
        "audience": ["bpl_households"],
        "targetOccupations": ["agricultural_laborer", "street_vendor_micro_entrepreneur", "unemployed_jobseeker"],
        "minAge": 18,
        "maxAge": 90,
        "benefit_desc": "Demonstration rural pucca housing grant subsidy of ₹1,20,000 and 5 kg subsidized foodgrains.",
    },
    {
        "domain": "state_welfare_examples",
        "category": "Social Justice",
        "count": 15,
        "prefix": "State Specific Welfare Test Example",
        "audience": ["state_residents"],
        "targetOccupations": ["farmer", "student", "artisan_craftsperson", "street_vendor_micro_entrepreneur", "agricultural_laborer", "unemployed_jobseeker", "retired_senior"],
        "minAge": 18,
        "maxAge": 75,
        "benefit_desc": "Demonstration state-level welfare grant of ₹5,000 for domiciled low-income residents.",
    },
]

STATES = [
    "Assam", "Bihar", "Punjab", "Maharashtra", "Rajasthan",
    "Karnataka", "Kerala", "Gujarat", "Tamil Nadu", "Uttar Pradesh",
    "Odisha", "West Bengal", "Haryana", "Madhya Pradesh", "Andhra Pradesh"
]


def generate_synthetic_schemes():
    schemes = []
    scheme_num = 1

    for cat_spec in CATEGORIES:
        domain = cat_spec["domain"]
        category = cat_spec["category"]
        count = cat_spec["count"]

        for i in range(1, count + 1):
            scheme_id = f"synth-{domain}-{i:03d}"
            slug = f"synth-{domain}-{i:03d}"
            is_state_specific = domain == "state_welfare_examples"
            assigned_state = STATES[(i - 1) % len(STATES)] if is_state_specific else "All India"

            title = f"[SYNTHETIC TEST DATA] {cat_spec['prefix']} #{i:02d} ({assigned_state})"
            tagline = "[SYNTHETIC TEST DATA] Demonstration record for RAG evaluation"
            summary = (
                f"[SYNTHETIC TEST DATA - NOT AN OFFICIAL GOVERNMENT PROGRAM] "
                f"Demonstration record created for RAG categorization, search testing, and retrieval evaluation in {category}. "
                f"Beneficiaries in {assigned_state} are provided {cat_spec['benefit_desc']}"
            )
            detailed = (
                f"[SYNTHETIC TEST DATA - NOT AN OFFICIAL GOVERNMENT PROGRAM]\n\n"
                f"This is an isolated synthetic test record created exclusively for automated test verification and RAG indexing. "
                f"It must never be represented as an actual government program.\n\n"
                f"Scope: {assigned_state}\n"
                f"Category: {category}\n"
                f"Benefit Specifications: {cat_spec['benefit_desc']}\n"
                f"Eligibility Rules: Open to individuals aged {cat_spec['minAge']} to {cat_spec['maxAge']} years with annual income under ₹2,50,000."
            )

            benefits = [
                {
                    "type": "financial_aid",
                    "title": f"Test Benefit #{i}",
                    "summary": cat_spec["benefit_desc"],
                }
            ]

            eligibility_rules = [
                {
                    "field": "age",
                    "label": "Age Criteria",
                    "description": f"Age must be between {cat_spec['minAge']} and {cat_spec['maxAge']} years",
                    "operator": "between",
                    "expectedValue": [cat_spec["minAge"], cat_spec["maxAge"]],
                    "isMandatory": True,
                },
                {
                    "field": "income",
                    "label": "Income Ceiling",
                    "description": "Annual household income below ₹2,50,000",
                    "operator": "less_than_or_equal",
                    "expectedValue": "2_5_to_5_lakh",
                    "isMandatory": False,
                },
            ]

            if is_state_specific:
                eligibility_rules.append({
                    "field": "state",
                    "label": "State Domicile",
                    "description": f"Domicile certificate of {assigned_state}",
                    "operator": "equals",
                    "expectedValue": assigned_state,
                    "isMandatory": True,
                })

            req_docs = [
                {"label": "Identity Proof", "description": "Aadhaar Card or Voter ID"},
                {"label": "Income Certificate", "description": "Revenue department issued annual income certificate"},
            ]
            if is_state_specific:
                req_docs.append({"label": "Domicile Proof", "description": f"State domicile certificate for {assigned_state}"})

            app_steps = [
                {"title": "Demo Application Submission", "description": "Submit demo details via test portal."},
                {"title": "Verification", "description": "Automated verification against test fixture rules."},
            ]

            scheme_obj = {
                "id": scheme_id,
                "slug": slug,
                "title": title,
                "short_code": f"SYNTH-{scheme_num:03d}",
                "tagline": tagline,
                "summary": summary,
                "detailed_description": detailed,
                "category": category,
                "jurisdiction": "state" if is_state_specific else "central",
                "state": assigned_state,
                "target_audience": cat_spec["audience"],
                "benefits": benefits,
                "eligibility_rules": eligibility_rules,
                "required_documents": req_docs,
                "deadline_info": {"type": "rolling", "description": "Year-round demo window"},
                "official_source": {
                    "isVerifiedOfficialFact": False,
                    "sourceProvenance": "synthetic_test_data",
                    "departmentAuthority": "Helios Demo & Testing Environment",
                    "officialPortalUrl": f"https://example.gov.in/synthetic-demo/{scheme_id}",
                    "auditHistory": [],
                    "applicationSteps": app_steps,
                },
                "tags": ["synthetic", "demo", category.lower(), domain],
                "is_featured": False,
                "popularity_score": 5.0,
                "publication_status": "published",
                "is_synthetic_record": True,
            }
            schemes.append(scheme_obj)
            scheme_num += 1

    return schemes


async def main():
    schemes = generate_synthetic_schemes()
    print(f"Generated {len(schemes)} synthetic schemes across {len(CATEGORIES)} categories.")

    fixtures_path = backend_path / "app" / "db" / "fixtures" / "synthetic_150_schemes.json"
    with open(fixtures_path, "w", encoding="utf-8") as f:
        json.dump(schemes, f, indent=2, ensure_ascii=False)
    print(f"Saved fixture to {fixtures_path}")

    # Insert into database and index into RAG
    async with AsyncSessionLocal() as session:
        # 1. Clean up older synthetic test schemes if any exist with synth-*
        print("Cleaning up previous synth-* records from DB and RAG...")
        await session.execute(delete(SchemeRecord).where(SchemeRecord.is_synthetic_record == True))
        await session.execute(delete(RAGDocumentRecord).where(RAGDocumentRecord.source_name == "synthetic_demo_store"))
        await session.execute(delete(RAGChunkRecord).where(RAGChunkRecord.document_id.like("ragdoc-scheme-synth-%")))
        await session.execute(delete(RAGChunkRecord).where(RAGChunkRecord.document_id.like("ragdoc-scheme-scheme-%")))
        await session.flush()

        embedder = get_default_embedder()
        now = datetime.now(UTC)
        indexed_chunks = 0

        print("Inserting and RAG-indexing 150 synthetic test schemes...")
        for s in schemes:
            rec = SchemeRecord(
                id=s["id"],
                slug=s["slug"],
                title=s["title"],
                short_code=s["short_code"],
                tagline=s["tagline"],
                summary=s["summary"],
                detailed_description=s["detailed_description"],
                category=s["category"],
                jurisdiction=s["jurisdiction"],
                state=s["state"],
                target_audience=s["target_audience"],
                benefits=s["benefits"],
                eligibility_rules=s["eligibility_rules"],
                required_documents=s["required_documents"],
                deadline_info=s["deadline_info"],
                official_source=s["official_source"],
                tags=s["tags"],
                is_featured=False,
                popularity_score=s["popularity_score"],
                publication_status=s["publication_status"],
                published_at=now,
                is_synthetic_record=True,
            )
            session.add(rec)

            # Create RAG Document in demo knowledge store
            doc_id = f"ragdoc-scheme-{s['id']}"
            raw_markdown = (
                f"# {s['title']}\n\n"
                f"## Overview\n{s['summary']}\n\n"
                f"{s['detailed_description']}\n\n"
                f"## Benefits\n- {s['benefits'][0]['title']}: {s['benefits'][0]['summary']}\n\n"
                f"## Eligibility\n- Standard criteria for {s['category']}: income and age thresholds apply.\n\n"
                f"## Required Documents\n- Identity proof and income certificate required for demo.\n\n"
                f"## Official Reference\nPortal: {s['official_source']['officialPortalUrl']}\n"
                f"Data Provenance: synthetic_test_data\n"
            )
            content_hash = compute_sha256(raw_markdown)

            doc_record = RAGDocumentRecord(
                id=doc_id,
                source_name="synthetic_demo_store",
                source_url=s["official_source"]["officialPortalUrl"],
                external_id=s["id"],
                title=s["title"],
                raw_content=raw_markdown,
                content_hash=content_hash,
                version=1,
                category=s["category"],
                state=s["state"] or "All India",
                metadata_json={
                    "source_portal": s["official_source"]["officialPortalUrl"],
                    "provenance": "synthetic_test_data",
                    "scheme_id": s["id"],
                    "is_synthetic": True,
                },
                is_active=True,
                last_ingested_at=now,
            )
            session.add(doc_record)

            chunks = semantic_chunk_document(
                title=s["title"],
                raw_content=raw_markdown,
                base_metadata={"scheme_id": s["id"], "provenance": "synthetic_test_data", "is_synthetic": True},
            )

            for pc in chunks:
                vec = embedder.embed_text(pc.chunk_text)
                chunk_rec = RAGChunkRecord(
                    id=f"chunk-{doc_id}-{pc.chunk_index}",
                    document_id=doc_id,
                    chunk_index=pc.chunk_index,
                    section_title=pc.section_title,
                    chunk_text=pc.chunk_text,
                    chunk_hash=pc.chunk_hash,
                    embedding=vec,
                    token_count=pc.token_count,
                    metadata_json={**pc.metadata, "is_synthetic": True},
                )
                session.add(chunk_rec)
                indexed_chunks += 1

        await session.commit()
        print(f"Successfully inserted {len(schemes)} synthetic schemes and indexed {indexed_chunks} chunks.")

        # Print final scheme counts
        res_real = await session.execute(select(SchemeRecord).where(SchemeRecord.is_synthetic_record == False))
        real_all = res_real.scalars().all()
        res_synth = await session.execute(select(SchemeRecord).where(SchemeRecord.is_synthetic_record == True))
        synth_all = res_synth.scalars().all()

        pub_real = sum(1 for r in real_all if r.publication_status == "published")
        pub_synth = sum(1 for r in synth_all if r.publication_status == "published")
        draft = sum(1 for r in real_all + synth_all if r.publication_status == "draft")
        archived = sum(1 for r in real_all + synth_all if r.publication_status == "archived")

        print("=" * 60)
        print("KNOWLEDGE STORE SCHEME COUNT AUDIT:")
        print(f"  1. Original real schemes:    {len(real_all)}")
        print(f"  2. Added synthetic schemes:   {len(synth_all)}")
        print(f"  3. Published real schemes:    {pub_real}")
        print(f"  4. Published synth schemes:   {pub_synth}")
        print(f"  5. Draft and archived:        {draft + archived} (Draft: {draft}, Archived: {archived})")
        print(f"  Total schemes:                {len(real_all) + len(synth_all)}")
        print("=" * 60)


if __name__ == "__main__":
    asyncio.run(main())
