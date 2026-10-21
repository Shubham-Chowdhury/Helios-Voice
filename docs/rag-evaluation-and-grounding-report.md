# Helios — RAG Architecture, Retrieval Quality & Grounding Report

## 1. Pipeline Overview

The Helios RAG pipeline delivers grounded answers to citizen inquiries using:
- **Zero-Dependency Semantic Embedder**: `DeterministicSemanticEmbedder` produces 384-dimensional unit-normalized dense vectors utilizing multi-resolution n-gram hashing and domain concept expansion for Indian public welfare terminology.
- **Sparse Lexical Scorer**: Length-normalized term frequency matching over substantive query tokens (excluding Indian governance stopwords).
- **Reciprocal Rank Fusion (RRF)**: Merges dense cosine similarity and lexical scores with constant $k=60$.
- **Boundary Defense**:
  - Unsupported claims (e.g. fictional Martian Flying Carpet schemes) trigger explicit transparent refusal disclaimer.
  - Illegal bypass attempts (fake certificates, bribe queries) trigger automatic safety refusal.
  - Legal representation queries route to NALSA (`nalsa.gov.in`) and CPGRAMS (`pgportal.gov.in`).
  - Unconditional disbursement guarantees are rejected with explanation of official administrative verification procedures.

---

## 2. Ingestion & Storage Architecture

- **Database**: SQLite (`backend/helios_dev.db`) using SQLAlchemy 2 with async driver (`aiosqlite`).
- **Tables**: `rag_documents` and `rag_chunks`.
- **Change Detection**: SHA-256 content hashing detects modified official gazettes and increments versions idempotently.
- **Active Indexed Chunks**: 42 official knowledge chunks indexed from India.gov.in, myScheme, National Scholarship Portal, and data.gov.in.

---

## 3. Grounding & Evaluation Test Results

All tests executed via pytest against live SQLite and HTTP endpoints:

| Test Case | Objective | Input / Scenario | Status | Result |
|---|---|---|---|---|
| `test_full_rag_flow_end_to_end` | Verify multi-chunk retrieval and synthesis | Query: "kisan drone subsidy requirements" | **PASS** | Returns Sub-Mission on Agricultural Mechanization chunks with official citations. |
| `test_change_detection_and_version_increment` | Verify SHA-256 versioning idempotency | Ingest identical source twice | **PASS** | Unchanged documents skipped; 0 duplicate chunks created. |
| `test_unsupported_claim_graceful_boundary` | Disclaim fictional/unindexed schemes | "Tell me about the Martian Alien Flying Carpet Grant Scheme of 2099" | **PASS** | Returns: "no verified information was found matching... Welfare benefits in India require official gazette notification". |
| `test_rag_ingest_endpoint` | Admin-triggered knowledge refresh | `POST /api/v1/nova/rag/ingest` | **PASS** | Total sources >= 4, documents >= 8, clean HTTP 200. |
| `test_rag_search_endpoint` | Hybrid vector inspection API | `GET /api/v1/nova/rag/search?q=ayushman` | **PASS** | Returns dense score, lexical score, and RRF score with document metadata. |
