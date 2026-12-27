# NEXUS-TRACE API Documentation

See [api-documentation.md](api-documentation.md) for full request/response details.

- **Interactive Swagger UI:** `http://127.0.0.1:8000/docs`
- **Health Check:** `GET /api/health`

## Endpoint Groups
- **Authentication (`/api/auth/*`):** `config`, `login`, `register`, `logout`, `me`, `change-password`, `forgot-password`
- **Administration (`/api/admin/*`, Administrator only):** `users` (GET/POST/PATCH), `users/{id}/reset-password`, `users/{id}/activity`, `login-audits`, `settings`
- **Dashboard & Infrastructure:** `GET /api/dashboard/overview`, `GET /api/services`, `GET /api/incidents`, `GET /api/incidents/{id}`
- **Evidence & Chain of Custody:** `GET /api/evidence`, `GET /api/evidence/{id}`, `GET /api/evidence/{id}/raw`, `GET /api/evidence/{id}/custody`, `POST /api/evidence/{id}/verify`
- **Timeline, Graph, Replay & Blast Radius:** `GET /api/incidents/{id}/timeline`, `GET /api/incidents/{id}/graph`, `GET /api/incidents/{id}/replay`, `GET /api/incidents/{id}/blast-radius`
- **8-Agent Investigation & Reasoning Trace:** `POST /api/incidents/{id}/investigate`, `POST /api/investigations/{exec_id}/resume`, `GET /api/investigations/{exec_id}`, `GET /api/investigations/{exec_id}/agents`, `GET /api/incidents/{id}/hypotheses`, `GET /api/incidents/{id}/challenges`, `GET /api/incidents/{id}/verdict`, `GET /api/incidents/{id}/reasoning-trace`, `GET /api/incidents/{id}/reasoning-trace/export`
- **Trust Passports:** `POST /api/incidents/{id}/passports`, `GET /api/passports`, `GET /api/passports/{id}`, `GET /api/passports/{id}/download`, `POST /api/passports/verify`
- **Reports & Approval Packages:** `POST /api/incidents/{id}/reports`, `GET /api/reports`, `GET /api/reports/{id}`, `GET /api/reports/{id}/download`, `GET /api/reports/{id}/approval-package`
- **Benchmarking:** `GET /api/benchmark/categories`, `POST /api/benchmark/run`
- **NEXUS Copilot:** `GET /api/copilot/suggestions`, `POST /api/copilot/chat`, `POST /api/copilot/chat/upload`, `GET/POST /api/copilot/conversations`, `GET/PATCH/DELETE /api/copilot/conversations/{id}`, `POST /api/copilot/feedback`
- **Security & Audit:** `GET /api/audit-logs`, `GET /api/security/status`, `GET /api/integrity/history`
- **Demo Simulator (`DEMO_MODE=true`):** `GET /api/simulator/scenarios`, `POST /api/simulator/scenarios/{key}/trigger`, `POST /api/simulator/reset`
