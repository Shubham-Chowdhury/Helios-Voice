# Helios / Find My Yojna — Environmental & Dependency Status

**Date:** 2026-10-21  
**Workspace:** `C:\Users\gamer\helios`

---

## Active Environmental Blockers & Mitigations

| Issue / Limitation | Severity | Impact | Resolution / Mitigation Applied |
| :--- | :--- | :--- | :--- |
| **Windows Script Execution Policy (`npm.ps1`)** | Low | Calling `npm` in PowerShell directly triggers execution policy restriction. | Use `npm.cmd` explicitly in all commands. |
| **Default PATH `python` points to MSYS2 without pip** | Low | Calling `python -m pip` on default PATH fails. | Explicitly invoke `C:\Users\gamer\AppData\Local\Programs\Python\Python313\python.exe` which has full Python 3.13 + pip 26.2.1 support, or activate a virtualenv created with it. |
| **Docker / Local Native PostgreSQL not installed on host** | Medium | Cannot run a background PostgreSQL daemon directly outside Docker on this host. | 1. Implement models and Alembic migrations fully for PostgreSQL (`asyncpg`/`psycopg`).<br>2. Provide complete Docker Compose and Dockerfile configuration for production/containerized environments.<br>3. For immediate local tests in this session, use an async SQLite engine adapter with PostgreSQL-compatible schema constructs so tests run fast and deterministically. |
| **Pre-existing Frontend Typecheck Failure** | Low | `npm.cmd run typecheck` failed due to unused imports (`Card`, `CircularProgress`) in `src/App.tsx:42`. | **RESOLVED:** Unused imports cleaned up in Phase 12; `npm run typecheck` and `npm run build` pass cleanly with 0 errors. |
| **Ponytail and Apper MCP** | Info | Not present or callable in this session. | Recorded as `NOT AVAILABLE IN THIS SESSION` per `ANTIGRAVITY_MASTER_PROMPT.md` Section B. Work proceeds with native tools. |
