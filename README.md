# NEXUS-TRACE
### Autonomous Cross-System Digital Forensics & Root Cause Intelligence Platform
*From Fragmented Digital Evidence to Explainable Intelligence.*

NEXUS-TRACE is an evidence-driven, multi-agent digital forensic investigation platform built for the IIT Madras Hackathon. It combines enterprise authentication and RBAC, eight specialized forensic agents, cryptographic SHA-256 integrity checks, UTC timeline reconstruction, NetworkX relationship & blast-radius graphs, competing root-cause hypotheses, independent challenger analysis, verifiable **Forensic Trust Passports**, interactive Incident Replay, AI Copilot, Investigation Benchmarking, and downloadable PDF/JSON approval packages.

> **Transparency Notice:** By default, NEXUS-TRACE operates in `DEMO ENVIRONMENT` mode using simulated infrastructure incidents, logs, and metrics. SHA-256 digests are genuinely computed over exact stored bytes (`hashlib.sha256`), and `VERIFIED` is never shown unless an actual comparison succeeds. Support scores are non-calibrated evidence-alignment heuristics, not statistical probabilities.

---

## The Eight Specialized Agents

| # | Agent | Mode | Primary Responsibility |
|---|---|---|---|
| 1 | Sentinel Agent | Deterministic (+ z-score) | Detects latency, error-rate, connection-pool, and resource anomalies |
| 2 | Evidence Collector Agent | Deterministic (read-only) | Collects logs, metrics, snapshots, deployments, and traces with provenance |
| 3 | Integrity Agent | Deterministic (`hashlib`) | Verifies `SHA-256` digests over exact stored bytes; records check history |
| 4 | Timeline Agent | Deterministic (`datetime`) | Normalizes timestamps to UTC, preserves source timezones, flags skew/gaps |
| 5 | Relationship Agent | Deterministic (`NetworkX`) | Builds typed graph (`Incident`, `Service`, `Evidence`, `Event`, `Hypothesis`) without asserting causation |
| 6 | Hypothesis Agent | AI (Gemini + Pydantic / Fallback) | Generates up to 4 competing hypotheses with supporting/contradictory/missing evidence |
| 7 | Challenger Agent | AI (Gemini + Pydantic / Fallback) | Independently critiques the leading hypothesis for counter-evidence and gaps |
| 8 | Forensic Verdict Agent | AI + Deterministic Gates | Synthesizes `SUPPORTED`, `PARTIALLY_SUPPORTED`, or `INCONCLUSIVE` verdict |

---

## Roles & Development Demo Credentials

Demo accounts are seeded **only** when `APP_ENV=development` and `DEMO_MODE=true` (never in production):

| Role | Username | Default Dev Password (`backend/.env`) | Permissions |
|---|---|---|---|
| **Administrator** | `admin_demo` | `NexusAdmin@2026` | Full access, User Management, Security & Audit, Settings, Demo Reset |
| **Investigator** | `investigator_demo` | `NexusDemo@2026` | Run 8-agent workflow, Verify SHA-256, AI Copilot, Passports, Reports, Benchmarking |
| **Viewer** | `viewer_demo` | `NexusViewer@2026` | Read-only Dashboard, Evidence, Timeline, Graph, Replay, Blast Radius, Reports, Passports |

---

## Quick Start

### 1. Environment Variables
- Backend: copy `backend/.env.example` → `backend/.env` (optional; defaults cleanly to SQLite + `APP_ENV=development` + `DEMO_MODE=true` + `DETERMINISTIC_FALLBACK` when `GEMINI_API_KEY` is blank).
- Frontend: copy `frontend/.env.example` → `frontend/.env` (`VITE_API_BASE_URL=http://localhost:8000`).

### 2. Database Migration / Initialization
SQLAlchemy automatically creates the 24 application tables declared in `app/models/entities.py` on FastAPI startup (`init_db(engine)`).
- For PostgreSQL: set `DATABASE_URL=postgresql+psycopg://user:password@localhost:5432/nexus_trace` in `backend/.env`.

### 3. Start Backend
```powershell
backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```
- Swagger / OpenAPI: `http://127.0.0.1:8000/docs`
- Health Check: `http://127.0.0.1:8000/api/health`

### 4. Start Frontend
```powershell
cd frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```
- Open `http://127.0.0.1:5173/login`

### 5. Run Automated Tests
```powershell
# Backend (31 tests across Auth, RBAC, Admin, 8 Agents, Passports, Replay, Blast Radius, Benchmark, Copilot, E2E)
$env:PYTEST_DISABLE_PLUGIN_AUTOLOAD='1'
backend\.venv\Scripts\python.exe -m pytest -c backend\pytest.ini backend\tests\ -v

# Frontend component tests (5 tests) & production build
npm --prefix frontend test
npm --prefix frontend run build
```

---

## Hackathon Submission Materials

- [Design Document](docs/DESIGN_DOCUMENT.md)
- [System Architecture](docs/architecture.md)
- [Database Schema](docs/database-schema.md)
- [API Documentation](docs/api-documentation.md)
- [Security Design](docs/security-design.md)
- [Hackathon Demo Guide](docs/demo-guide.md)
- [Approval Packages](approval-packages/README.md)
- [Reasoning Traces](reasoning-traces/README.md)
- [AI Usage Declaration](usage-declaration/AI_USAGE_DECLARATION.md)
- [Screenshots](screenshots/README.md)

Additional repository references:
- [Detailed system architecture](docs/SYSTEM_ARCHITECTURE.md)
- [Workflow diagrams](docs/WORKFLOW.md)
- [Extended API reference](docs/API_DOCUMENTATION.md)
