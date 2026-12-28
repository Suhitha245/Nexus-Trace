# Screenshots & Supporting Materials — NEXUS-TRACE

This directory is reserved for genuine application screenshots captured from a live running instance of NEXUS-TRACE (`http://127.0.0.1:5173`). No fabricated or synthetic screenshots are stored here.

## Capture Checklist (Recommended for Hackathon Submission)
1. [x] `01_dashboard.png` — Genuine capture of System Overview Dashboard (`/`) showing incident KPIs and available investigation data.
2. [x] `02_evidence_explorer.png` — Genuine capture of Evidence Explorer (`/evidence`) showing evidence records and provenance.
3. [x] `03_incident_timeline.png` — Genuine capture of Incident Timeline (`/timeline`) showing normalized events.
4. [x] `04_relationship_graph.png` — Genuine capture of Relationship Graph (`/graph`).
5. [x] `05_investigation_room.png` — Genuine capture of Investigation Room (`/investigation/INC-001`) before/at investigation execution.
6. [x] `06_ai_copilot.png` — Genuine capture of AI Forensic Copilot (`/copilot`).
7. [x] `07_forensic_reports.png` — Genuine capture of Forensic Reports (`/reports`).
8. [x] `08_eight_agent_execution.png` — Genuine post-execution capture of Investigation Room agent status/results.
9. [x] `09_sha256_verification.png` — Genuine capture of the Evidence Explorer detail drawer for `EVD-001`, showing `VERIFIED` status and the server-provided SHA-256 digest. The drawer null-record runtime issue was addressed with a defensive render guard.
10. [x] `10_final_investigation_result.png` — Genuine post-execution capture of Investigation Room with final findings and limitations.

Optional supporting capture:
- [x] `11_security_audit.png` — Security & Audit (`/security`) showing authentication and investigation audit records.
- [x] `12_trust_passports.png` — Forensic Trust Passports (`/passports`) and Passport Verification (`/passports/verify`).
- [x] `13_incident_replay.png` — Interactive Incident Replay (`/replay`) timeline slider.
- [x] `14_blast_radius.png` — Blast Radius Analysis (`/blast-radius`) NetworkX dependency paths.
- [x] `15_user_management.png` — Administrator User Management (`/admin/users`).
- [x] `16_login.png` — Enterprise Login screen (`/login`).

Do not capture or publish demo passwords, session cookies, API keys, personal data, or production secrets. If a live Gemini call cannot be demonstrated, label the captured fallback mode accurately.

The listed PNG captures are from the running local application. Capturing an image establishes that the application rendered, not that every visible figure was independently reproduced or verified as final evidence.
