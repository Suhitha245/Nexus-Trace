# NEXUS-TRACE Hackathon Demo Guide

## Live Demonstration Walkthrough

1. **Enterprise Login & RBAC (`/login`)** – Show the navy/white/electric-blue login screen with dev-mode demo credential cards. Sign in as `investigator_demo` (or `admin_demo`).
2. **System Overview (`/`)** – Show `DEMO ENVIRONMENT` badge, 4 KPI cards (`05`, `01`, `06`, `08`), Recharts latency chart, services table, `INC-001`, integrity summary, and 8-agent pipeline.
3. **Evidence Explorer & Chain of Custody (`/evidence`)** – Open `EVD-001`, inspect provenance, click **Verify Integrity** to run live SHA-256 comparison (`PENDING` → `VERIFIED`), and view the **Chain of Custody** audit trail.
4. **Incident Timeline & Relationship Graph (`/timeline`, `/graph`)** – Show UTC-normalized events, missing-timestamp isolation, and non-causal NetworkX graph edges.
5. **Investigation Room (`/investigation/INC-001`)** – Click **Start Investigation** to execute all 8 agents, toggle **Side-by-Side Matrix** hypothesis comparison, review Challenger critique, Verdict, and export **Forensic Reasoning Trace** (JSON/Markdown).
6. **Incident Replay & Blast Radius (`/replay`, `/blast-radius`)** – Step through the 8-stage replay slider and inspect direct/indirect dependency impact paths for `PostgreSQL`.
7. **AI Copilot (`/copilot`)** – Ask *"Why did the database connection pool fail? Compare EVD-001 and EVD-002."* and click the returned evidence citation cards.
8. **Forensic Trust Passports & Verification (`/passports`, `/passports/verify`)** – Generate a Trust Passport, download Passport JSON/PDF, tamper a field in the JSON, and verify it on **Passport Verification** to demonstrate `MISMATCH` detection.
9. **Forensic Reports & Benchmarking (`/reports`, `/benchmarking`)** – Download the 15-section PDF report + JSON Approval Package, and run the 4-bundle Benchmark Suite.
10. **Administration (`/admin/users`, `/security`, `/settings`)** – Sign in as `admin_demo` to show User Management (with last-admin protection) and full Authentication + Investigation Audit logs.
