# NEXUS-TRACE
### Autonomous Cross-System Digital Forensics & Root Cause Intelligence Platform

NEXUS-TRACE is an evidence-driven, multi-agent digital forensic investigation platform built for technical hackathon demonstration. It automates anomaly detection, read-only evidence collection, cryptographic integrity checking (SHA-256), chronological timeline reconstruction, relationship graph analysis, competing hypothesis generation, independent challenger reasoning, explainable forensic verdicts, and downloadable PDF reporting.

> **Transparency Notice:** By default, NEXUS-TRACE operates in `DEMO ENVIRONMENT` mode using simulated infrastructure incidents, logs, and metrics. SHA-256 digests are genuinely computed over the stored evidence bytes (`hashlib.sha256`), and `VERIFIED` is never displayed unless an actual hash recalculation and comparison succeeds. Support scores are non-calibrated evidence-alignment scores, not statistical probabilities.

---

## Core Architecture

- **Frontend:** React 18, Vite, JSX, React Router, CSS (enterprise light workspace + dark navy `#172438` sidebar), Lucide React, Recharts, React Flow (`@xyflow/react`), Axios.
- **Backend:** Python 3.13, FastAPI, Pydantic, SQLAlchemy, Alembic, ReportLab/PDF engine.
- **Multi-Agent Orchestration:** LangGraph with a shared typed `InvestigationState` across 8 specialized agents.
- **AI Reasoning:** Gemini API with structured JSON output, Pydantic validation, and strict evidence-grounding safeguards (plus explicit rule-based demo fallback when no API key is configured).
- **Forensic & Graph Processing:** Python `hashlib` (SHA-256), `datetime` (UTC normalization), Pandas, NetworkX.
- **Database:** PostgreSQL (production target via `DATABASE_URL`) with SQLite fallback option for zero-config local development and automated tests.

## The Eight Specialized Agents

| # | Agent | Mode | Primary Responsibility |
|---|---|---|---|
| 1 | Sentinel Agent | Deterministic (+ statistical enhancement) | Detect latency, error-rate, connection-pool, and resource anomalies; emit incidents |
| 2 | Evidence Collector Agent | Deterministic (read-only) | Collect logs, metrics, snapshots, deployments, and traces with provenance metadata |
| 3 | Integrity Agent | Deterministic (`hashlib`) | Compute & verify SHA-256 digests over exact evidence bytes; record check history |
| 4 | Timeline Agent | Deterministic (`datetime`) | Normalize timestamps to UTC, preserve source timezones, flag gaps/clock skew |
| 5 | Relationship Agent | Deterministic (`NetworkX`) | Build typed graph (`Incident`, `Service`, `Evidence`, `Event`, `Hypothesis`) without asserting causation |
| 6 | Hypothesis Agent | AI (Gemini + Pydantic) | Generate up to 4 competing evidence-grounded hypotheses with supporting/contradictory/missing evidence |
| 7 | Challenger Agent | AI (Gemini + Pydantic) | Independently challenge the leading hypothesis using contradictory evidence and timeline checks |
| 8 | Forensic Verdict Agent | AI + Deterministic checks | Synthesize explainable verdict (`SUPPORTED`, `PARTIALLY_SUPPORTED`, or `INCONCLUSIVE`) |

## Project Structure

```text
IITM Project/
├── frontend/               # React 18 + Vite application (7 pages)
├── backend/                # FastAPI + SQLAlchemy + LangGraph + 8 agents
├── docs/
│   ├── architecture.md
│   ├── database-schema.md
│   ├── api-documentation.md
│   ├── security-design.md
│   └── demo-guide.md
├── README.md
└── .gitignore
```

## Documentation

- [Architecture Specification](docs/architecture.md)
- [Database Schema](docs/database-schema.md)
- [API Documentation](docs/api-documentation.md)
- [Security Design](docs/security-design.md)
- [Hackathon Demo Guide](docs/demo-guide.md)

## Development Roadmap

1. **Phase 1** – Repository inspection & architecture *(Completed)*
2. **Phase 2** – Enterprise UI/UX design & React 18 + Vite frontend (7 pages) *(Completed)*
3. **Phase 3** – Backend setup, FastAPI core & 13-table SQLAlchemy schema *(Completed)*
4. **Phase 4** – Incident simulator (4 scenarios) & read-only evidence collection *(Completed)*
5. **Phase 5** – SHA-256 integrity engine & provenance tracking *(Completed)*
6. **Phase 6** – Timeline reconstruction & NetworkX relationship graph engines *(Completed)*
7. **Phase 7** – LangGraph multi-agent orchestration & execution tracking *(Completed)*
8. **Phase 8** – Hypothesis generation & independent Challenger Agent *(Completed)*
9. **Phase 9** – Forensic Verdict Agent & `INCONCLUSIVE` handling *(Completed)*
10. **Phase 10** – Full frontend ↔ backend API integration & Recharts latency chart *(Completed)*
11. **Phase 11** – Downloadable 15-section PDF forensic reports & Security/Audit views *(Completed)*
12. **Phase 12** – Automated unit, integration & E2E validation (`18 passed`) *(Completed)*

## Quick Start (Local Hackathon Demo)

### 1. Start the Backend (Terminal 1)
```powershell
cd backend
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```
- OpenAPI / Swagger docs: `http://localhost:8000/docs`
- Health check: `http://localhost:8000/api/health`
- Auto-seeds `INC-001` with 6 demo evidence records (`EVD-001`–`EVD-006`) on first run.
- Optional: copy `backend/.env.example` to `backend/.env` to set PostgreSQL `DATABASE_URL` and/or `GEMINI_API_KEY` (defaults cleanly to SQLite + explicit `DETERMINISTIC_FALLBACK` when omitted).

### 2. Start the Frontend (Terminal 2)
```powershell
cd frontend
npm run dev
```
- Open `http://localhost:5173` in your browser.

### 3. Run Automated Tests
```powershell
# Backend (18 unit, integration & E2E tests)
backend\.venv\Scripts\pytest.exe -c backend\pytest.ini backend\tests\ -v

# Frontend production build verification
npm --prefix frontend run build
```
