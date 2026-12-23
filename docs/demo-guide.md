# NEXUS-TRACE Hackathon Demo Guide

## Demo Scenarios (Simulated with Hidden Ground Truth)

All demo scenarios store ground truth strictly inside the simulator evaluation module — **never** inside `InvestigationState`, database evidence fields, or LLM prompts.

| Scenario Key | Title | Primary Symptoms | Expected Challenge Nuance |
|---|---|---|---|
| `db_pool_saturation` | Database Connection Pool Saturation (`INC-001`) | Pool hits max connections, Payment latency spikes, API Gateway 504/latency | Default baseline scenario with 6 evidence records (`EVD-001`–`EVD-006`) |
| `network_latency` | Cross-Service Network Latency | Elevated RTT between services, delayed downstream calls | Includes evidence that tests whether database health rules out DB saturation |
| `faulty_deployment` | Faulty Payment Service Deployment | Error-rate spike right after release rollout + previous baseline logs | Tests temporal correlation vs. causal verification (missing rollback proof) |
| `inventory_overload` | Inventory Service Overload | Request burst, CPU/memory pressure, cascading order/payment delays | Includes contradictory/ambiguous signals to exercise Challenger & `INCONCLUSIVE` handling |

## 11-Stage Live Demonstration Script

1. **Overview Dashboard (`/`)** – Highlight `DEMO ENVIRONMENT` badge, 4 KPI cards (`05` services, `01` active incident, `06` evidence, `08` AI agents), service health, active `INC-001`, integrity summary, and agent pipeline.
2. **Trigger / Inspect Incident** – Click **Investigate** on `INC-001` (or trigger another scenario from the simulator controls).
3. **Evidence Explorer (`/evidence`)** – Show `EVD-001` through `EVD-006` (labeled `DEMO`), filter by source/type, open the right-side detail drawer.
4. **SHA-256 Integrity Verification** – Click **Verify Integrity** on an evidence record to run a real server-side `hashlib.sha256` comparison and update status from `PENDING` → `VERIFIED` (also show verification history).
5. **Incident Timeline (`/timeline`)** – Walk through UTC-normalized chronological events with original timezone metadata and evidence links.
6. **Relationship Graph (`/graph`)** – Pan/zoom/select nodes in React Flow (`Incident`, `Service`, `Evidence`, `Event`, `Hypothesis`) and highlight non-causal edge labeling.
7. **Multi-Agent Investigation (`/investigation`)** – Click **Start Investigation** and watch the 8 agents execute sequentially with durations, input/output summaries, and reasoning mode badge.
8. **Hypothesis Comparison** – Compare up to 4 competing hypotheses with non-calibrated support scores, supporting/contradictory/missing evidence IDs.
9. **Challenger Analysis** – Show how Agent 7 independently questions assumptions, checks timeline consistency, and cites gaps or counter-evidence.
10. **Final Verdict** – Review the explainable verdict (`SUPPORTED`, `PARTIALLY_SUPPORTED`, or `INCONCLUSIVE`), confidence limitations, and next investigative actions.
11. **Forensic Report (`/reports`)** – Generate, preview, and download the 15-section PDF report, then inspect recorded entries in **Security & Audit** (`/security`).
