# NEXUS-TRACE REST API Documentation

Base URL (local dev): `http://localhost:8000`
Interactive OpenAPI/Swagger: `http://localhost:8000/docs`
Health Check: `GET /api/health`

## Standard Response & Error Format

Paginated list endpoints accept `page` (default `1`) and `page_size` (default `20`, max `100`).

Error responses follow a consistent shape:
```json
{
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Evidence EVD-999 was not found.",
    "details": null
  }
}
```

## Endpoints

### Dashboard & Infrastructure
- `GET /api/dashboard/overview` – Environment mode (`DEMO ENVIRONMENT` / `LIVE MONITORING`), KPI counts (`services`, `active_incidents`, `evidence`, `agent_roles`), integrity summary, latest agent statuses, active incidents, services list.
- `GET /api/services` – Monitored services with health status and demo-labeled response times.
- `GET /api/incidents` – Paginated list of incidents with optional `severity`, `status`, and `search` filters.
- `GET /api/incidents/{incident_id}` – Full incident detail.

### Evidence & Integrity
- `GET /api/evidence` – Searchable, filterable, paginated list (`search`, `evidence_type`, `source`, `incident_id`, `integrity_status`).
- `GET /api/evidence/{evidence_id}` – Evidence metadata, safe parsed content preview, provenance, integrity status, related timeline event IDs, related graph nodes (never returns absolute disk paths).
- `GET /api/evidence/{evidence_id}/raw` – Raw evidence payload returned as plain text/JSON with `Content-Disposition` safety headers.
- `POST /api/evidence/{evidence_id}/verify` – Re-reads exact stored evidence bytes, calculates SHA-256, compares against stored digest, persists an `integrity_checks` row + `audit_logs` entry, and returns the live comparison result.

### Timeline & Relationship Graph
- `GET /api/incidents/{incident_id}/timeline` – Chronological UTC-normalized events (`service`, `event_category`, `start_time`, `end_time` filters) plus separate list of missing/uncertain timestamp events.
- `GET /api/incidents/{incident_id}/graph` – Structured NetworkX graph (`nodes`, `edges`, `summary`, `non_causal_notice`) formatted directly for React Flow (`@xyflow/react`).

### Multi-Agent Investigation
- `POST /api/incidents/{incident_id}/investigate` – Launches the 8-agent LangGraph investigation pipeline (background task or synchronous option for tests). Returns `execution_id` and initial status.
- `POST /api/investigations/{execution_id}/resume` – Resumes an interrupted/failed run from the last completed agent step.
- `GET /api/investigations/{execution_id}` – Full investigation run status, timing, errors, and state summary.
- `GET /api/investigations/{execution_id}/agents` – Execution records for all 8 agents (`WAITING`, `RUNNING`, `COMPLETED`, `FAILED`).
- `GET /api/incidents/{incident_id}/hypotheses` – Latest competing hypotheses (up to 4) for the incident.
- `GET /api/incidents/{incident_id}/challenges` – Independent Challenger Agent analysis for the leading hypothesis.
- `GET /api/incidents/{incident_id}/verdict` – Final explainable forensic verdict (`SUPPORTED`, `PARTIALLY_SUPPORTED`, `INCONCLUSIVE`).
- `GET /api/incidents/{incident_id}/investigations` – Execution history for the incident.

### Forensic Reports
- `POST /api/incidents/{incident_id}/reports` – Generates and persists a PDF forensic report from actual stored investigation results (all 15 required sections).
- `GET /api/reports` – Lists previously generated reports.
- `GET /api/reports/{report_id}` – Report metadata and structured JSON preview payload.
- `GET /api/reports/{report_id}/download` – Safe PDF download stream (`application/pdf`) using validated internal storage key.

### Security & Audit
- `GET /api/audit-logs` – Paginated recorded audit trail (`actor`, `action`, `target_type`, `result`, `search`).
- `GET /api/security/status` – Read-only policy status, approved connector allowlist, storage protection status, and recorded security event counts.
- `GET /api/integrity/history` – Chronological SHA-256 verification history from `integrity_checks`.

### Demo Simulator (Only Enabled When `DEMO_MODE=true`)
- `GET /api/simulator/scenarios` – Lists the 4 demo scenarios (names, symptoms, descriptions — ground truth omitted).
- `POST /api/simulator/scenarios/{scenario_key}/trigger` – Generates simulated incident, services state, evidence files, genuine SHA-256 hashes, and audit log entry.
- `POST /api/simulator/reset` – Resets demo database records and regenerates the default `INC-001` baseline (6 demo evidence records).

### NEXUS Copilot
- `GET /api/copilot/suggestions` – Returns suggested forensic starter prompts.
- `POST /api/copilot/chat` – Context-aware, evidence-grounded multi-turn Q&A with selective agent execution.
- `POST /api/copilot/chat/upload` – Multipart upload for `.log`, `.txt`, `.json`, `.csv` attachments (256 KB limit, wrapped as untrusted data).
- `GET /api/copilot/conversations` – Lists persisted conversations with search & incident filtering.
- `POST /api/copilot/conversations` – Creates a new conversation.
- `GET /api/copilot/conversations/{conversation_id}` – Loads full conversation transcript and metadata.
- `PATCH /api/copilot/conversations/{conversation_id}` – Renames conversation or updates bound incident.
- `DELETE /api/copilot/conversations/{conversation_id}` – Deletes conversation and records an audit event.
- `POST /api/copilot/feedback` – Persists `helpful` / `not_helpful` feedback for a Copilot response.

### Authentication & Administration
- `GET /api/auth/config`, `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/change-password`, `POST /api/auth/forgot-password`
- `GET/POST /api/admin/users`, `PATCH /api/admin/users/{user_id}`, `POST /api/admin/users/{user_id}/reset-password`, `GET /api/admin/users/{user_id}/activity`, `GET /api/admin/login-audits`, `GET /api/admin/settings`

### Reasoning Trace, Trust Passports, Replay, Blast Radius & Benchmarking
- `GET /api/incidents/{incident_id}/reasoning-trace` & `/export?format=json|markdown`
- `POST /api/incidents/{incident_id}/passports`, `GET /api/passports`, `GET /api/passports/{passport_id}`, `GET /api/passports/{passport_id}/download?format=json|pdf|manifest|trace|verification`, `POST /api/passports/verify`
- `GET /api/evidence/{evidence_id}/custody`
- `GET /api/incidents/{incident_id}/replay`
- `GET /api/incidents/{incident_id}/blast-radius`
- `GET /api/reports/{report_id}/approval-package`
- `GET /api/benchmark/categories`, `POST /api/benchmark/run`
