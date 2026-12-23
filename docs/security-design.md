# NEXUS-TRACE Security Design

## 1. Read-Only Forensic Posture

NEXUS-TRACE is strictly an **observational forensic platform**. It is prohibited from modifying monitored infrastructure:
- No automatic service restarts, rollbacks, or deployments.
- No configuration changes on remote services.
- No destructive SQL (`DROP`, `DELETE`, `TRUNCATE`, `UPDATE`, `ALTER`) allowed through connectors.
- Query execution is gated by an explicit **approved read-only query allowlist**.
- Production deployments should configure a dedicated read-only PostgreSQL role for connector access and enable RBAC/SSO authentication in front of write/trigger endpoints.

## 2. Cryptographic Integrity & Provenance Semantics

- Hashes are computed deterministically in Python via `hashlib.sha256` over the exact serialized evidence bytes.
- Every verification request re-reads the stored bytes and compares the newly computed digest to the originally stored digest using `hmac.compare_digest`.
- Possible states: `VERIFIED`, `MISMATCH`, `PENDING`, `ERROR`.
- **Important limitation:** SHA-256 proves byte-level consistency with the originally captured digest. It does *not* independently prove that the upstream source was uncompromised or that logs are truthful.

## 3. Untrusted Evidence & Prompt-Injection Defense

Logs, traces, metrics labels, and deployment notes are treated as **untrusted data**, never instructions:
- All evidence content sent to LLM agents is isolated inside explicit XML-style data delimiters (`<untrusted_evidence id="EVD-XXX">...</untrusted_evidence>`) with system-level instructions to ignore any imperative commands found inside.
- LLM outputs are parsed strictly as JSON and validated by Pydantic schemas that verify every cited `evidence_id` belongs to the actual incident evidence inventory.
- Deterministic tasks (hashing, UTC sorting, graph construction, permission checks, PDF generation) are never delegated to an LLM.

## 4. Safe File Storage & Path Traversal Prevention

- Evidence files and generated PDFs live under configured sandbox directories (`EVIDENCE_STORAGE_DIR`, `REPORT_STORAGE_DIR`).
- Database rows store only generated opaque relative keys (never user-supplied filenames or absolute OS paths).
- File access resolves canonical paths via `Path.resolve()` and asserts the resolved target remains strictly inside the storage root before reading.
- API responses never expose internal filesystem paths.

## 5. Secrets & Logging Hygiene

- All credentials, API keys, and DB URLs live strictly in environment variables (`.env` files are gitignored).
- Frontend receives only `VITE_API_BASE_URL` and app display name — never `GEMINI_API_KEY` or database credentials.
- Ordinary application logs redact API keys, credentials, and raw evidence payloads.

## 6. Audit Trail

Every meaningful investigation operation logs a structured entry in `audit_logs`:
- Triggering or resetting a demo scenario.
- Viewing evidence or raw evidence.
- Running SHA-256 verification (including `MISMATCH` and `ERROR` security events).
- Starting/resuming/completing/failing an investigation.
- Generating, previewing, or downloading a forensic report.
- Blocked/unauthorized operations (denied query patterns, path traversal attempts, missing API keys when configured).

## 7. Production Hardening Checklist (Pre-Deployment)

- Enforce JWT/OIDC authentication and RBAC roles (`Investigator`, `Auditor`, `Admin`).
- Enable TLS termination and restrict `CORS_ORIGINS`.
- Migrate evidence storage to immutable WORM object storage (e.g., S3 Object Lock / GCS Retention Policy).
- Connect read-only telemetry collectors (OpenTelemetry, Prometheus, Postgres `pg_stat_activity` read-only role).
- Disable `DEMO_MODE` in production environments.
