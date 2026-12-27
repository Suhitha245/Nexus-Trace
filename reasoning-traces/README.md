# Forensic Reasoning Traces — NEXUS-TRACE

## Overview
NEXUS-TRACE records every step of the eight-agent investigation workflow in the `reasoning_trace_events` database table (`backend/app/models/entities.py`) inside `run_investigation_workflow` (`backend/app/orchestrator/graph.py`).

Investigators can inspect the trace chronologically in **Investigation Room** and export it via:
- `GET /api/incidents/{incident_id}/reasoning-trace` (JSON)
- `GET /api/incidents/{incident_id}/reasoning-trace/export?format=json|markdown`

---

## Eight-Agent Execution Sequence
1. **Sentinel Agent (`AGENT_EXECUTION`):** Evaluates service metrics via rule thresholds and z-score outlier detection.
2. **Evidence Collector Agent (`EVIDENCE_EXAMINED`):** Reads stored evidence metadata and sandboxed byte payloads (read-only).
3. **Integrity Agent (`TOOL_CALL`):** Recalculates `SHA-256` digests (`hashlib.sha256`) and compares via `hmac.compare_digest`.
4. **Timeline Agent (`AGENT_EXECUTION`):** Normalizes timestamps to UTC, preserves original timezone strings, and isolates missing timestamps.
5. **Relationship Agent (`TOOL_CALL`):** Builds a typed NetworkX directed graph (`Incident`, `Service`, `Evidence`, `Event`, `Hypothesis`).
6. **Hypothesis Agent (`HYPOTHESIS_CREATED` / `HYPOTHESIS_REJECTED`):** Produces up to 4 competing hypotheses citing verified `evidence_id` values.
7. **Challenger Agent (`CHALLENGER_FINDING`):** Independently critiques the leading hypothesis for contradictory evidence, missing artifacts, and timeline gaps.
8. **Forensic Verdict Agent (`VERDICT_GENERATED`):** Synthesizes final outcome (`SUPPORTED`, `PARTIALLY_SUPPORTED`, or `INCONCLUSIVE`) with deterministic safety gates.

---

## Genuine Sample Trace (Demo Environment)
- [sample_INC-001_reasoning_trace.json](sample_INC-001_reasoning_trace.json) — Genuine trace exported directly from `GET /api/incidents/INC-001/reasoning-trace` on the `DEMO ENVIRONMENT` baseline scenario (`Database Connection Pool Saturation`, `DETERMINISTIC_FALLBACK` mode).

### Representative Schema Structure
```json
{
  "incident_id": "INC-001",
  "items": [
    {
      "trace_id": "TRC-XXXXXXXXXX",
      "execution_id": "EXE-XXXXXXXXXX",
      "step_order": 3,
      "stage_type": "TOOL_CALL",
      "agent_name": "Integrity Agent",
      "summary": "SHA-256 verification: 6 VERIFIED, 0 MISMATCH, 0 ERROR.",
      "evidence_refs": ["EVD-001", "EVD-002", "EVD-003", "EVD-004", "EVD-005", "EVD-006"],
      "details": { "total": 6, "verified": 6, "pending": 0, "mismatched": 0, "error": 0 },
      "status": "COMPLETED",
      "created_at": "2026-12-27T10:32:00+00:00"
    }
  ]
}
```

## Generating Fresh Traces Locally
1. Start the backend and frontend (`README.md`).
2. Sign in as `investigator_demo` or `admin_demo`.
3. Open **Investigation Room** (`/investigation/INC-001`) and click **Start Investigation**.
4. Click **Export JSON** or **Export Markdown** under **Forensic Reasoning Trace**.

## Execution Inputs and Outputs
Each orchestrated agent receives persisted incident state and the outputs of preceding agents. The trace API serializes `ReasoningTraceEvent` records with trace ID, execution ID, step order, stage type, agent name, summary, evidence references, details, status, and creation timestamp. Agent executions are also stored separately in `AgentExecution`.

The trace does not replace the underlying evidence or agent result records; it provides an auditable navigation and explanation layer. Exported timestamps should be interpreted according to the API/database configuration. The included `INC-001` sample contains naive `created_at` strings (for example, `2026-12-27T10:32:36.839136`) and should not be described as UTC unless the export environment/configuration establishes that timezone.

## Representative Observations from the Included INC-001 Export
The following values are copied from [sample_INC-001_reasoning_trace.json](sample_INC-001_reasoning_trace.json). They document one repository-exported demo execution and must not be generalized to other incidents or runs.

| Step | Agent/result | Stored result in the sample |
|---|---|---|
| 1 | Sentinel | 4 anomaly indicators; COMPLETED |
| 2 | Evidence Collector | 6 read-only evidence records (`EVD-001` to `EVD-006`); COMPLETED |
| 3 | Integrity | 6 VERIFIED, 0 MISMATCH, 0 ERROR; COMPLETED |
| 4 | Timeline | 6 UTC-normalized events, 0 missing timestamps, 0 clock-skew findings in the trace summary; COMPLETED |
| 5 | Relationship | NetworkX graph with 18 nodes and 26 edges; COMPLETED |
| 6 | Hypothesis | Leading pool-exhaustion hypothesis score 48/100 and competing hypotheses; deterministic fallback mode |
| 7 | Challenger | Leading hypothesis marked CHALLENGED using `EVD-006` as contradictory evidence |
| 8 | Verdict | `PARTIALLY_SUPPORTED`, leader `HYP-7C0BF8-01`; COMPLETED |

### Supporting and Contradictory Evidence
The included trace records `EVD-001`, `EVD-002`, `EVD-005`, `EVD-006`, and `EVD-003` for the leading pool-exhaustion hypothesis and also labels `EVD-006` as contradictory in the Hypothesis and Challenger entries. Missing artifacts include a detailed SQL/query-plan or `pg_stat_statements` dump and replica autoscaling telemetry. These references should be resolved against the live incident evidence data before use.

### Investigative Verdict
The repository-exported sample ends with `PARTIALLY_SUPPORTED`. Its limitations include a non-calibrated alignment score, inability to identify the exact client transaction from the collected artifacts, and the boundary that SHA-256 consistency does not independently prove upstream source authenticity.
