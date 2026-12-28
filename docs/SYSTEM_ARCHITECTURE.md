# NEXUS-TRACE System Architecture

For the original specification see [architecture.md](architecture.md). This document summarizes the complete upgraded architecture.

## High-Level Architecture

```mermaid
flowchart TD
    UI["React 18 + Vite Frontend (16 Pages + ProtectedRoute + AuthContext)"] -->|Axios + HTTP-Only Cookie + CSRF / Bearer| API["FastAPI REST Backend"]
    API --> AUTH["Auth & RBAC Layer (scrypt + UserSession + Rate Limit)"]
    API --> SEC["Read-Only Security & Audit Layer"]
    API --> SIM["Demo Simulator (4 Scenarios, Hidden Ground Truth)"]
    API --> ORCH["8-Agent Investigation Orchestrator (LangGraph + Sequential Fallback)"]
    API --> COP["NEXUS Copilot Engine (Context-Aware + Citations)"]
    API --> PSP["Trust Passport & Report Engines (SHA-256 + HMAC + ReportLab PDF)"]
    API --> DB[("SQLAlchemy ORM (24 Tables: SQLite Dev / PostgreSQL Prod)")]
    PSP --> STORE["Sandboxed Evidence & Report Storage"]
```

## Backend Module Layout (`backend/app/`)
- `api/routes/`: `auth.py`, `admin.py`, `dashboard.py`, `evidence.py`, `analysis.py`, `investigation.py`, `reports.py`, `passports.py`, `benchmark.py`, `copilot.py`, `security.py`, `simulator.py`.
- `agents/`: `sentinel.py`, `evidence_collector.py`, `integrity_agent.py`, `timeline_agent.py`, `relationship_agent.py`, `hypothesis_agent.py`, `challenger_agent.py`, `verdict_agent.py`, `llm_client.py`.
- `engines/`: `detection_engine.py`, `evidence_engine.py`, `integrity_engine.py`, `timeline_engine.py`, `relationship_engine.py`, `report_engine.py`, `passport_engine.py`, `benchmark_engine.py`, `copilot_engine.py`.
- `security/`: `auth.py` (scrypt, sessions, rate-limit, dev demo seeder), `safety.py` (SHA-256, path-traversal guard, SQL allowlist, prompt delimiters, audit logger).
- `models/entities.py`: 24 SQLAlchemy tables covering incidents, services, evidence, integrity checks, timeline, graph, agent executions, hypotheses, challenges, verdicts, reasoning trace, passports, signatures, evidence access history, reports, copilot, users, sessions, login audits, and reset tokens.

## Frontend Module Layout (`frontend/src/`)
- `context/`: `AuthContext.jsx`, `AppContext.jsx`.
- `services/`: `api.js`, `authService.js`, `adminService.js`, `incidentService.js`, `evidenceService.js`, `investigationService.js`, `passportService.js`, `copilotService.js`.
- `pages/`: `Login.jsx`, `Register.jsx`, `ForgotPassword.jsx`, `ProfileSettings.jsx`, `Dashboard.jsx`, `EvidenceExplorer.jsx`, `IncidentTimeline.jsx`, `EvidenceGraph.jsx`, `InvestigationRoom.jsx`, `IncidentReplay.jsx`, `BlastRadius.jsx`, `Benchmarking.jsx`, `Copilot.jsx`, `ForensicReport.jsx`, `TrustPassports.jsx`, `PassportVerification.jsx`, `UserManagement.jsx`, `SecurityAudit.jsx`, `Settings.jsx`.
