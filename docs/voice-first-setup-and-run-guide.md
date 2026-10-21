# Helios Voice-First Assistant — Setup and Execution Guide

## 1. System Requirements

- **Python**: 3.11, 3.12, 3.13, or 3.14
- **Node.js**: v18.0.0 or higher (v24.x tested)
- **Package Managers**: `pip` (Python) and `npm` (Node)
- **Operating Systems**: Windows 10/11, macOS, Linux
- **Workspace Directory**: `c:\Users\gamer\Desktop\helios-voice` (or your local clone)

---

## 2. Backend Setup & Run Instructions

### Step 2.1 — Virtual Environment & Dependencies

From the workspace root:

```powershell
# Activate the existing virtual environment or create one
.\.venv\Scripts\Activate.ps1

# Install requirements
cd backend
pip install -r requirements.txt
```

### Step 2.2 — Configure Environment Variables

The backend operates out-of-the-box in development mode with zero external cloud dependencies.
Copy the `.env.example` if no `.env` exists:

```powershell
cp .env.example .env
```

Key environment variables in `backend/.env`:
- `DATABASE_URL`: `sqlite+aiosqlite:///./helios_dev.db` (Default SQLite database)
- `SECRET_KEY`: Random 64-char string for token signing
- `DEBUG`: `True`
- `HOST`: `127.0.0.1`
- `PORT`: `8000`
- `CORS_ORIGINS`: `["http://localhost:5173", "http://127.0.0.1:5173"]`
- `GEMINI_API_KEY`: *(Optional)* Hosted Google Gemini API key. If absent, Helios utilizes its built-in deterministic RAG generator.

### Step 2.3 — Seed Database with Curated 50+ Schemes

```powershell
cd backend
python scripts/generate_curated_schemes.py
python scripts/seed_data.py
```

This seeds 61 verified government schemes and 42 RAG knowledge chunks into `backend/helios_dev.db`.

### Step 2.4 — Run Backend Server

```powershell
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

The FastAPI Swagger documentation is accessible at `http://127.0.0.1:8000/docs`.

---

## 3. Frontend Setup & Run Instructions

### Step 3.1 — Install Frontend Dependencies

```powershell
cd find-my-yojna
npm.cmd install
```

### Step 3.2 — Environment Configuration

Create or inspect `find-my-yojna/.env.local`:

```ini
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

### Step 3.3 — Run Development Dev Server

```powershell
cd find-my-yojna
npm.cmd run dev
```

The Voice-First interface will be available at `http://localhost:5173`.

### Step 3.4 — Production Build

```powershell
cd find-my-yojna
npm.cmd run build
```

Production output is compiled cleanly to `find-my-yojna/dist/`.

---

## 4. Verification & Testing Commands

To run all automated tests and verify acceptance criteria:

```powershell
# 1. Backend test suite (85 unit & integration tests)
cd backend
..\.venv\Scripts\pytest.exe tests

# 2. Frontend typecheck
cd ..\find-my-yojna
npm.cmd run typecheck

# 3. Frontend unit tests
npm.cmd test

# 4. Frontend production build
npm.cmd run build
```
