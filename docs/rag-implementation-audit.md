# Helios / Find My Yojna — RAG Pipeline Implementation & Gap Audit

**Date:** 2026-10-21  
**Target:** Helios Backend & Find My Yojna Knowledge Infrastructure  
**Auditor:** Antigravity AI Engineering  
**Status:** AUDIT COMPLETE — IMPLEMENTATION GAP IDENTIFIED  

---

## 1. Executive Summary

An audit of the current Helios codebase was conducted to determine the operational status of Retrieval-Augmented Generation (RAG), vector storage, external scheme ingestion, semantic chunking, and assistant grounding.

**Key Finding:**  
While Helios possesses a solid FastAPI foundation, deterministic eligibility engine, and mock-resilient schemas, **no operational RAG pipeline currently exists in the repository**.
- Scheme data is statically loaded from JSON fixtures.
- Nova assistant uses hardcoded regex rules with static canned text responses.
- No embedding models, vector tables, chunking pipelines, or multi-source live ingestion adapters are currently implemented.

---

## 2. Component-by-Component Audit

| Component | Required State | Current Codebase State | Classification | Action Required |
| :--- | :--- | :--- | :---: | :--- |
| **Ingestion: myScheme** | Live scraping or official public API adapter for `myscheme.gov.in` | None. Schemes seeded from `backend/app/db/fixtures/real_schemes.json`. | **Missing** | Implement `MySchemeIngestionAdapter` with JSON/API parsing and compliant fallback snapshot. |
| **Ingestion: India.gov.in** | Public services / directory ingestion from `india.gov.in` | None. Only referenced as a citation string. | **Missing** | Implement `IndiaGovIngestionAdapter` with RSS/HTML clean parsing. |
| **Ingestion: National Scholarship Portal (NSP)** | Scheme & guidelines ingestion for `scholarships.gov.in` | None. Only static fixture `scheme-post-matric-004`. | **Missing** | Implement `NspIngestionAdapter` parsing scholarship schemes and quotas. |
| **Ingestion: data.gov.in** | Open Data Platform OGD API/dataset adapter | None. | **Missing** | Implement `DataGovInIngestionAdapter` consuming OGD catalog formats with API key support and verified snapshot fallback. |
| **Document Processing** | Semantic chunking, noise cleaning, SHA-256 content hashing, versioning | None. Models store unstructured single-block text. | **Missing** | Implement `DocumentProcessor` with markdown/HTML cleaner, semantic section splitter, and hash-based deduplication. |
| **Vector Storage** | Operational vector index with similarity search | None. Only standard SQLite/PostgreSQL relational columns. | **Missing** | Create `rag_documents` and `rag_chunks` tables with `pgvector` support in PostgreSQL and pure vector search in local/SQLite. |
| **Embeddings** | Dense vector embedding model | None. | **Missing** | Implement `EmbeddingProvider` interface with Gemini/OpenAI API support and a deterministic local dense semantic embedder (384-dim). |
| **Hybrid Retrieval** | Dense semantic + sparse lexical search with Reciprocal Rank Fusion (RRF) | None. Only SQL `LIKE` substring match in `schemes.py`. | **Missing** | Implement `HybridRetriever` combining cosine distance with BM25/lexical matching and metadata filtering. |
| **Grounded LLM Generation** | Real LLM or grounded synthesizer with traceable citations | Hardcoded regex keyword pattern matching in `nova_service.py`. | **Placeholder** | Upgrade `nova_service.py` to query `HybridRetriever` and generate evidence-grounded answers with verifiable citations. |
| **Pipeline Automation** | Change detection, retries, and scheduled sync | Basic headline check in `pulse_service.py`. No multi-source worker. | **Incomplete** | Implement `IngestionPipeline` with SHA-256 change detection, exponential backoff, and transaction safety. |
| **RAG Evaluation Suite** | Tests for retrieval hit rate, citations, hallucination bounds, and prompt injection | None. Only basic keyword tests in `test_nova.py`. | **Missing** | Implement `test_rag_pipeline.py` testing retrieval quality, citations, prompt injection, and stale data handling. |

---

## 3. Verified Permitted Source Access & Limitations

1. **data.gov.in (Open Government Data Platform India):**
   - *Access Method:* Official REST API requiring API key (`api-key` header), plus open downloadable CSV/JSON catalog datasets.
   - *Production Behavior:* When `DATA_GOV_IN_API_KEY` is provided, fetch live datasets from `api.data.gov.in`. When missing or network is unavailable, ingest verified cached open datasets without fabricating records.
2. **India.gov.in (National Portal of India):**
   - *Access Method:* Public portal services catalog and ministry press releases.
   - *Production Behavior:* Fetch public metadata with SSRF protection, strict User-Agent headers, and timeout handling.
3. **myScheme (myscheme.gov.in):**
   - *Access Method:* Public discovery API endpoints and schema manifests.
   - *Limitation:* Highly dynamic client-side SPA with rate-limiting and WAF protection.
   - *Production Behavior:* Attempt public API endpoint with exponential backoff; fallback gracefully to verified local gazette snapshots on 429/403 responses.
4. **National Scholarship Portal (scholarships.gov.in):**
   - *Access Method:* Public ministry scholarship notification catalogs.
   - *Production Behavior:* Parse structured scholarship requirements, eligibility rules, and official portal URLs.

---

## 4. Architectural Boundaries

- **Strict Eligibility Separation:** The deterministic eligibility engine ([`app/services/eligibility_engine.py`](file:///c:/Users/gamer/helios/backend/app/services/eligibility_engine.py)) remains the sole authoritative source of citizen eligibility decisions. RAG outputs are strictly advisory and provide informational context, citations, and official links. RAG generation **never** overrides rule engine verdicts.
- **Traceable Citations:** All citations generated by Nova must trace back directly to ingested chunks containing authentic `.gov.in` or `.nic.in` provenance.
