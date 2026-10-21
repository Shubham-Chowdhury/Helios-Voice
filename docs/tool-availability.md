# Tool and Capability Availability Report

**Audit Date:** 2026-10-21  
**Workspace:** `C:\Users\gamer\helios`  
**Execution Environment:** Antigravity Agent (Windows 10/11)

---

## 1. Discovered Tools & Capabilities

| Capability | Status | Details |
| :--- | :--- | :--- |
| **Workspace File Access** | `AVAILABLE` | Full read, write, edit, multi-replace, and directory listing tools active. |
| **Terminal Execution** | `AVAILABLE` | PowerShell execution via `run_command` and `manage_task`. Node.js v24.19.0, npm 11.17.0 (`npm.cmd`), Python 3.13.15 with pip 26.2.1. |
| **Browser Automation** | `AVAILABLE` | `browser_subagent` available for E2E validation and recording WebP artifacts. |
| **Web Search & Fetch** | `AVAILABLE` | `search_web` and `read_url_content` available for external reference. |
| **Git Version Control** | `AVAILABLE` | Git 2.55.0.windows.2 installed. Configured remote `origin` -> `https://github.com/Shubham-Chowdhury/Helios.git`. |
| **MCP Servers** | `INACTIVE` | `C:\Users\gamer\.gemini\config\mcp_config.json` exists but is empty (0 bytes). |
| **Apper MCP** | `NOT AVAILABLE IN THIS SESSION` | No Apper MCP server or tool registered in this session. |
| **Ponytail** | `NOT AVAILABLE IN THIS SESSION` | Not present in visible tools, plugins, or MCP configuration. |
| **Docker Engine** | `NOT AVAILABLE` | Docker executable is not installed / not in system PATH. |
| **Local PostgreSQL Service** | `NOT AVAILABLE` | PostgreSQL service not running natively on host Windows system. |
| **SQLite Engine** | `AVAILABLE` | Built into Python 3.13 stdlib (`sqlite3`) and available in MSYS2 environment. |

---

## 2. Safe Execution Alternatives

1. **Database & Migrations:**  
   Because native PostgreSQL and Docker are absent from this Windows host, SQLAlchemy models and Alembic migrations will be built standard for PostgreSQL (`postgresql+asyncpg` / `psycopg2`), with dialect-neutral schema definitions and clean migration test capabilities. For local automated testing without Docker, an in-memory/file-based SQLite engine with compatibility hooks and isolated tests will run, and PostgreSQL Docker Compose configuration will be provided for containerized CI and production deployments.
2. **Package & Process Execution:**  
   Use `npm.cmd` directly on Windows PowerShell to avoid script execution policy blocks (`npm.ps1` restricted). Use Python 3.13 explicitly at `C:\Users\gamer\AppData\Local\Programs\Python\Python313\python.exe` to guarantee full pip and virtualenv support.
