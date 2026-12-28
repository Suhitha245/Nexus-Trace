# NEXUS-TRACE — Comprehensive Design Document

**Project:** NEXUS-TRACE — Autonomous Cross-System Digital Forensics & Root Cause Intelligence Platform  
**Tagline:** *From Fragmented Digital Evidence to Explainable Intelligence.*  
**Target Event:** IIT Madras Hackathon

---

## 1. Project Introduction & Abstract
Modern cloud and microservice systems generate distributed telemetry across API gateways, application services, databases, and deployment pipelines. During an outage or security anomaly, engineers must correlate disparate logs, verify that evidence has not been altered, reconstruct an accurate timeline, and evaluate competing root-cause explanations without anchoring on the first plausible guess.

**NEXUS-TRACE** is a full-stack, read-only digital forensic investigation platform combining deterministic Python forensic engines with an eight-agent investigation pipeline, an interactive React 18 workspace, an evidence-grounded AI Copilot, and cryptographically hashed **Forensic Trust Passports**.

## 2. Problem Statement
1. **Fragmented Evidence:** Logs, metrics, snapshots, and deployment metadata live across multiple services.
2. **Slow Manual Triage:** Investigators spend significant time manually aligning timestamps across timezones.
3. **Opaque Correlation vs. Causation:** Temporal proximity or dependency graphs are often mistaken for proven root cause.
4. **Unchallenged AI Conclusions:** Single-pass LLM summaries can hallucinate evidence IDs or ignore contradictory signals.
5. **Weak Chain of Custody:** Ad-hoc incident notes lack cryptographic integrity checks and verifiable audit trails.

## 3. Existing System Limitations
- Traditional APM dashboards show current metrics but lack forensic evidence preservation (`SHA-256`), chain-of-custody logs, and tamper detection.
- Standard incident chatbots lack an independent Challenger mechanism and frequently fabricate explanations when evidence is incomplete.

## 4. Proposed Solution & Project Objectives
NEXUS-TRACE automates end-to-end forensic triage while enforcing strict deterministic safeguards:
1. Detect abnormal service behavior via threshold + statistical z-score rules.
2. Collect read-only evidence with provenance metadata into sandboxed storage.
3. Verify byte-level integrity deterministically with `hashlib.sha256` and `hmac.compare_digest`.
4. Normalize event timestamps to UTC while preserving original timezones and isolating missing timestamps.
5. Construct typed NetworkX relationship and blast-radius graphs labeled explicitly as non-causal.
6. Generate competing root-cause hypotheses with supporting, contradictory, and missing evidence.
7. Independently critique the leading hypothesis via a dedicated **Challenger Agent**.
8. Issue safety-gated verdicts (`SUPPORTED`, `PARTIALLY_SUPPORTED`, or `INCONCLUSIVE`).
9. Provide role-based access control (`Administrator`, `Investigator`, `Viewer`), AI Copilot Q&A, Incident Replay, Benchmarking, 15-section PDF reports, and **Forensic Trust Passports**.

## 5. System Architecture

```mermaid
flowchart TD
    UI["React 18 + Vite Frontend (ProtectedRoute + AuthContext)"] -->|Axios + Cookie/CSRF or Bearer| API["FastAPI REST Backend"]
    API --> AUTH["Auth & RBAC (scrypt + Sessions + Rate Limiting)"]
    API --> SEC["Read-Only Security & Audit Layer"]
    API --> SIM["Demo Scenario Simulator (Hidden Ground Truth)"]
    API --> ORCH["8-Agent Orchestrator (LangGraph + Sequential Fallback)"]
    API --> COP["NEXUS Copilot Engine"]
    API --> PSP["Trust Passport & ReportLab PDF Engines"]
    API --> DB[("SQLAlchemy ORM (24 Tables: SQLite Dev / PostgreSQL Prod)")]
    PSP --> STORE["Sandboxed Evidence & Report Storage"]
```

## 6. Frontend Architecture (`frontend/src/`)
- **Framework:** React 18, Vite 5, React Router v6, Axios, Lucide React, Recharts, `@xyflow/react` (React Flow).
- **Design System:** Enterprise SaaS palette (`#172438` navy sidebar, `#f7f8fa` workspace, `#ffffff` cards, `#2563eb` electric blue active states, Inter typography) in `src/styles/global.css`.
- **Auth & RBAC:** `AuthContext.jsx` + `ProtectedRoute.jsx` + role-filtered `Sidebar.jsx` (`MAIN`, `INVESTIGATION`, `REPORTING`, `ADMINISTRATION`).
- **Pages:** `Login.jsx`, `Register.jsx`, `ForgotPassword.jsx`, `ProfileSettings.jsx`, `Dashboard.jsx`, `EvidenceExplorer.jsx`, `IncidentTimeline.jsx`, `EvidenceGraph.jsx`, `InvestigationRoom.jsx`, `IncidentReplay.jsx`, `BlastRadius.jsx`, `Benchmarking.jsx`, `Copilot.jsx`, `ForensicReport.jsx`, `TrustPassports.jsx`, `PassportVerification.jsx`, `UserManagement.jsx`, `SecurityAudit.jsx`, `Settings.jsx`.

## 7. Backend Architecture (`backend/app/`)
- **Framework:** FastAPI + Pydantic v2 + SQLAlchemy 2.x.
- **Modular Separation:**
  - `api/routes/`: 12 domain routers (`auth`, `admin`, `dashboard`, `evidence`, `analysis`, `investigation`, `reports`, `passports`, `benchmark`, `copilot`, `security`, `simulator`).
  - `engines/`: Deterministic forensic processing (`detection_engine`, `evidence_engine`, `integrity_engine`, `timeline_engine`, `relationship_engine`, `report_engine`, `passport_engine`, `benchmark_engine`, `copilot_engine`).
  - `security/`: `auth.py` and `safety.py`.

## 8. Eight-Agent Multi-Agent Architecture (`backend/app/agents/`)
1. **Sentinel Agent (`sentinel.py`):** Rule-based + z-score anomaly detection.
2. **Evidence Collector Agent (`evidence_collector.py`):** Read-only collection from sandboxed storage.
3. **Integrity Agent (`integrity_agent.py`):** Deterministic `SHA-256` verification.
4. **Timeline Agent (`timeline_agent.py`):** UTC normalization, skew detection, and missing-timestamp isolation.
5. **Relationship Agent (`relationship_agent.py`):** NetworkX graph generation (`Incident`, `Service`, `Evidence`, `Event`, `Hypothesis`).
6. **Hypothesis Agent (`hypothesis_agent.py`):** Generates up to 4 competing hypotheses (Gemini structured JSON or `DETERMINISTIC_FALLBACK`).
7. **Challenger Agent (`challenger_agent.py`):** Searches for contradictory evidence, gaps, and alternatives.
8. **Forensic Verdict Agent (`verdict_agent.py`):** Synthesizes final outcome with hard deterministic gates.

## 9. Database Design (`backend/app/models/entities.py`)
24 portable SQLAlchemy tables declared in `backend/app/models/entities.py` (PostgreSQL target, SQLite local dev default):
`incidents`, `services`, `evidence`, `integrity_checks`, `timeline_events`, `graph_nodes`, `graph_edges`, `agent_executions`, `hypotheses`, `challenges`, `verdicts`, `audit_logs`, `reports`, `copilot_conversations`, `copilot_messages`, `copilot_feedback`, `users`, `user_sessions`, `login_audit`, `password_reset_tokens`, `reasoning_trace_events`, `investigation_passports`, `passport_signatures`, `evidence_access_history`.

## 10. API Architecture
Documented REST endpoints under `/api/*` with consistent JSON error envelopes (`{"error": {"code", "message", "details"}}`), pagination, OpenAPI/Swagger at `/docs`, and server-side RBAC (`require_role`). See [API_DOCUMENTATION.md](API_DOCUMENTATION.md).

## 11. Evidence Collection, Normalization & SHA-256 Integrity
- Raw bytes are written to `EVIDENCE_STORAGE_DIR` using opaque relative keys validated by `resolve_safe_path` (blocking path traversal).
- `hashlib.sha256` computes digests over exact bytes; `verify_single_evidence` recalculates and compares via `hmac.compare_digest`, updating `integrity_checks` and `evidence_access_history`.
- **Semantic boundary:** SHA-256 proves checked bytes match the stored digest; it does not independently prove original upstream authenticity.

## 12. Timeline Reconstruction & Relationship Graph
- `timeline_engine.py` converts timestamps to UTC, retains `original_timezone`, flags clock skew when `event_timestamp > collected_at`, and keeps missing-timestamp events separate.
- `relationship_engine.py` builds typed NetworkX edges (`ASSOCIATED_WITH`, `GENERATED_BY`, `DEPENDS_ON`, `OCCURRED_BEFORE`, `SUPPORTS`, `CONTRADICTS`) and exports React Flow JSON with an explicit non-causality notice.

## 13. Multi-Hypothesis, Challenger & Forensic Verdict
- Competing hypotheses cite verified `evidence_id` values (Pydantic rejects invented IDs) and display non-calibrated alignment scores (`0–100`).
- `verdict_agent.py` enforces deterministic hard gates: any SHA-256 `MISMATCH`, file read `ERROR`, or conflicting/missing-timestamp Challenger result prevents an overly confident `SUPPORTED` verdict and forces `INCONCLUSIVE` or `PARTIALLY_SUPPORTED`.

## 14. Security & Read-Only Safeguards
- `hashlib.scrypt` password hashing, HTTP-only session cookies + CSRF validation, login rate limiting, and `Viewer` default for self-registration.
- Approved read-only SQL allowlist (`FORBIDDEN_SQL_PATTERN` blocks `DROP`, `DELETE`, `UPDATE`, `INSERT`, `ALTER`, etc.).
- Untrusted log isolation via `<untrusted_evidence trust="data_only">` delimiters.
- Simulator ground truth (`backend/app/simulator/evaluation.py`) is never exposed to agents or APIs.

## 15. Implementation Status
- **Implemented:** Full-stack Auth & RBAC, Admin User Management, 8-agent investigation orchestrator, SHA-256 integrity & Chain of Custody, UTC Timeline, NetworkX Graph & Blast Radius, Multi-Hypothesis Matrix, Reasoning Trace, Trust Passports & Verification, Incident Replay, Benchmarking, AI Copilot, 15-section PDF Reports & JSON Approval Packages, Security & Audit logs.
- **Simulated (`DEMO ENVIRONMENT`):** Infrastructure telemetry and 4 incident scenarios run in demo mode when external production telemetry connectors are not attached.

## 16. Limitations & Future Enhancements
- **Telemetry Connectors:** Currently uses simulated demo scenarios; future work adds read-only OpenTelemetry, Prometheus, and PostgreSQL `pg_stat_activity` collectors.
- **Email Recovery:** SMTP is optional; `/api/auth/forgot-password` returns `501` when unconfigured.
- **Bundle Optimization:** Frontend Vite build produces a single ~1 MB chunk (can be split with `React.lazy`).
- **Alembic Migrations:** Initial schema uses `Base.metadata.create_all`; production PostgreSQL deployments should add versioned Alembic migrations.
