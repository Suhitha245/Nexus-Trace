# AI Usage Declaration — NEXUS-TRACE

**Project Name:** NEXUS-TRACE — Autonomous Cross-System Digital Forensics & Root Cause Intelligence Platform  
**Hackathon:** IIT Madras Hackathon

---

## 1. Purpose of AI Usage Inside the Application
AI is used strictly as an **assistive, evidence-grounded reasoning layer** to help human investigators synthesize distributed logs, compare competing root-cause hypotheses, critique assumptions, and answer natural-language questions over verified forensic records.

## 2. In-Application AI Components & Architecture
- **Orchestration (`backend/app/orchestrator/graph.py`):** Uses LangGraph (`StateGraph`) to pass a typed `InvestigationState` across eight agents (with a deterministic sequential fallback when restricted environments block C-extension dependencies).
- **Gemini API Integration (`backend/app/agents/llm_client.py`):** Uses `google-genai` (`GEMINI_MODEL`, default `gemini-2.5-flash`) with `response_mime_type="application/json"` and strict Pydantic schema validation (`HypothesisBatch`, `ChallengeOutput`, `VerdictOutput`, `CopilotLLMSchema`) when `GEMINI_API_KEY` is configured:
  - **Agent 6 (Hypothesis Agent):** Generates up to 4 competing hypotheses citing valid `evidence_id` values.
  - **Agent 7 (Challenger Agent):** Independently questions the leading hypothesis, surfaces contradictory evidence, and identifies missing artifacts.
  - **Agent 8 (Forensic Verdict Agent):** Produces `SUPPORTED`, `PARTIALLY_SUPPORTED`, or `INCONCLUSIVE` summaries.
  - **NEXUS Copilot (`backend/app/engines/copilot_engine.py`):** Context-aware Q&A with clickable evidence citations.
- **Deterministic Fallback (`DETERMINISTIC_FALLBACK`):** When `GEMINI_API_KEY` is unset or an API call fails, Agents 6–8 and Copilot run an explicit rule-based fallback over collected evidence and clearly label the reasoning mode as `DETERMINISTIC_FALLBACK`.

## 3. Deterministic Operations (Strictly Non-AI)
The following security-critical and forensic operations execute deterministically in Python and are **never** performed by an LLM:
- Password hashing (`hashlib.scrypt`), session management, CSRF validation, and RBAC (`require_role`).
- Evidence `SHA-256` hashing and constant-time comparison (`hashlib.sha256`, `hmac.compare_digest`).
- Canonical Trust Passport hashing and optional `HMAC-SHA256` signing.
- UTC timestamp normalization, clock-skew flagging, NetworkX graph & blast-radius calculation, and `reportlab` PDF rendering.

## 4. AI-Assisted Development Disclosure
- The repository and supplied project information do not establish that a particular third-party AI coding assistant was used. Accordingly, no such tool is identified here without confirmation from the development team.
- If a development assistant was used, the submitting team should add the tool name, usage period/purpose, and human review process before final submission.
- The project team remains responsible for reviewing source changes, tests, configuration, and documentation. Application functionality should not be attributed to a development tool merely because such a tool may have assisted drafting or refactoring.

## 5. Third-Party Libraries & Frameworks
- **Backend (`backend/requirements.txt`):** FastAPI, Uvicorn, Pydantic, Pydantic Settings, SQLAlchemy, Alembic, Psycopg, NetworkX, Pandas, ReportLab, LangGraph, `google-genai`, `python-multipart`, HTTPX, Pytest.
- **Frontend (`frontend/package.json`):** React 18, Vite 5, React Router v6, Axios, Lucide React, Recharts, `@xyflow/react`, Vitest, React Testing Library.

## 6. Data Privacy, Security Safeguards & Limitations
- **Prompt-Injection Isolation:** Untrusted logs and uploaded files are wrapped in `<untrusted_evidence trust="data_only">` delimiters.
- **Ground-Truth Isolation:** Simulator ground truth (`backend/app/simulator/evaluation.py`) is never exposed to any AI agent or public API.
- **Limitations:** AI support scores (`0–100`) are non-calibrated evidence-alignment heuristics, not statistical probabilities. Human investigators remain responsible for validating findings before taking operational actions.

## 7. Gemini Configuration and Scope
Gemini is optional. `GEMINI_API_KEY` is read from backend configuration; when unset or unavailable, supported reasoning components use clearly labelled deterministic fallback behavior. The repository does not contain a live API key or prove that a Gemini API call was made during any particular investigation. Investigations that used live Gemini should be identified by their recorded `reasoning_mode` and supporting trace/telemetry, rather than inferred from configuration alone.

## 8. External Resources and References
Where relevant to implementation or review, the project team may consult official framework and API documentation, including FastAPI/Pydantic/SQLAlchemy, LangGraph, Google Gen AI SDK, React/Vite, NetworkX, ReportLab, and the applicable Python/Node.js package documentation. External resources do not independently establish correctness or make the project's AI conclusions authoritative.

## 9. Human Verification and Responsibility
- Human investigators should verify source evidence, timestamps, integrity results, graph relationships, hypotheses, Challenger findings, and final verdicts.
- Security-critical actions are not delegated to generated conclusions.
- Repository tests and builds are useful engineering checks, but do not substitute for incident-specific expert review.

## 10. Privacy and Security Safeguards
Secrets and API keys should remain in environment-specific configuration and must not be committed. Gemini requests should receive minimized, purpose-specific context; untrusted evidence must remain data rather than instructions. Production deployments should apply appropriate access control, retention, redaction, audit logging, provider terms, and incident-specific data governance.
