# NEXUS-TRACE Architecture Specification

## 1. System Overview

NEXUS-TRACE follows a layered, modular architecture separating deterministic forensic operations from LLM-powered reasoning. Every conclusion must trace back to stored, hash-tracked evidence records.

```mermaid
flowchart TD
    UI["React 18 + Vite Frontend (7 Pages)"] -->|REST API / Polling| API["FastAPI Backend"]
    API --> SEC["Security Layer (Read-Only Policy & Audit Log)"]
    API --> SIM["Demo Scenario Simulator (Hidden Ground Truth)"]
    API --> ENG["Deterministic Forensic Engines"]
    API --> ORCH["LangGraph Multi-Agent Orchestrator"]

    subgraph ENG_BOX["Deterministic Python Engines"]
        E1["Detection Engine"]
        E2["Evidence Engine"]
        E3["SHA-256 Integrity Engine"]
        E4["UTC Timeline Engine"]
        E5["NetworkX Graph Engine"]
        E6["PDF Report Engine"]
    end

    ENG --> ENG_BOX
    ORCH --> A1["1. Sentinel Agent"]
    A1 --> A2["2. Evidence Collector Agent"]
    A2 --> A3["3. Integrity Agent"]
    A3 --> A4["4. Timeline Agent"]
    A4 --> A5["5. Relationship Agent"]
    A5 --> A6["6. Hypothesis Agent (Gemini + Pydantic)"]
    A6 --> A7["7. Challenger Agent (Gemini + Pydantic)"]
    A7 --> A8["8. Forensic Verdict Agent (Gemini + Guardrails)"]

    API --> DB[("PostgreSQL / SQLAlchemy (12 Tables)")]
    ENG_BOX --> STORE["Sandboxed Evidence & Report Storage"]
```

## 2. Shared Investigation State (LangGraph)

The orchestrator manages a typed `InvestigationState` passed through the graph. Each agent receives only the slice of state required for its responsibility and writes validated output back to state and the database.

```python
InvestigationState = {
    "execution_id": str,
    "incident_id": str,
    "incident": dict,
    "evidence": list[dict],            # Without ground truth; marked untrusted data
    "integrity_results": list[dict],   # Actual hashlib SHA-256 comparisons
    "timeline": list[dict],            # UTC-normalized events + quality flags
    "relationship_graph": dict,        # Nodes & typed edges from NetworkX
    "hypotheses": list[dict],          # Up to 4 competing hypotheses (Pydantic-validated)
    "challenges": list[dict],          # Independent challenger findings
    "verdict": dict,                   # SUPPORTED | PARTIALLY_SUPPORTED | INCONCLUSIVE
    "execution_status": dict[str, dict],  # Per-agent status, timestamps, summaries, errors
    "errors": list[str],
}
```

## 3. Agent Contracts & Deterministic Boundary

| Agent | Input Slice | Execution Mode | Output | Failure Handling |
|---|---|---|---|---|
| **1. Sentinel** | Service metrics & event snapshots | Deterministic rules + z-score anomaly check | Incident record with severity (`LOW`/`MEDIUM`/`HIGH`/`CRITICAL`) | Marks `FAILED` if no readable telemetry; never fabricates alerts |
| **2. Evidence Collector** | Incident ID & approved read-only source list | Deterministic read-only connectors (or demo mode) | Evidence records with provenance metadata & byte content stored in sandbox | Partial source failures recorded explicitly in provenance |
| **3. Integrity** | Stored evidence bytes & expected SHA-256 | Deterministic Python `hashlib.sha256` | `VERIFIED`, `MISMATCH`, `PENDING`, or `ERROR` + history row | Any missing/unreadable file produces `ERROR`, never `VERIFIED` |
| **4. Timeline** | Evidence records & timestamps | Deterministic Python `datetime` | UTC-normalized events, original timezone retained, clock-skew & missing-timestamp flags | Missing timestamps placed in separate "unplaced/uncertain" bucket |
| **5. Relationship** | Incident, services, evidence, timeline, hypotheses | Deterministic `NetworkX` | Typed nodes (`Incident`, `Service`, `Evidence`, `Event`, `Hypothesis`) & edges (`GENERATED_BY`, `ASSOCIATED_WITH`, `DEPENDS_ON`, `OCCURRED_BEFORE`, `SUPPORTS`, `CONTRADICTS`) | Correlation edges explicitly labeled non-causal |
| **6. Hypothesis** | Incident, evidence (delimited untrusted data), integrity, timeline, graph | Gemini API structured JSON (fallback: explicit deterministic mode) | Up to 4 competing hypotheses with evidence IDs, gaps, limitations, non-calibrated support score | Pydantic rejects invented evidence IDs; retry up to `LLM_MAX_RETRIES` |
| **7. Challenger** | Leading hypothesis + full evidence/timeline/integrity | Independent Gemini prompt (never shares Hypothesis Agent chain-of-thought) | `SUPPORTED`, `PARTIALLY_SUPPORTED`, `CHALLENGED`, or `INCONCLUSIVE` with challenge questions & counter-evidence | Rejects rubber-stamping responses lacking critical checks |
| **8. Forensic Verdict** | All prior outputs | Gemini synthesis + deterministic gate checks | Final outcome (`SUPPORTED`, `PARTIALLY_SUPPORTED`, `INCONCLUSIVE`), summary, evidence refs, limitations, next actions | Hard gate forces `INCONCLUSIVE` if integrity mismatches affect key evidence or critical gaps exist |

## 4. AI Reasoning & Safety Safeguards

1. **Citation enforcement:** Pydantic validators confirm every referenced `evidence_id` exists in the incident's collected evidence set.
2. **Observation vs. inference separation:** Structured output separates `observations` from `inferences`.
3. **Prompt-injection isolation:** Log/metric content is wrapped in explicit data delimiters and system prompts instruct agents to treat evidence strictly as untrusted data.
4. **No LLM cryptography or access control:** Hashing, signature checks, query allowlists, and RBAC are strictly deterministic Python code.
5. **Non-calibrated support scores:** Support scores (0–100) represent structured evidence-alignment heuristics and are explicitly labeled as *not calibrated probabilities*.
6. **Ground-truth isolation:** Demo scenario ground truth is stored exclusively in the simulator evaluation module and never passed into `InvestigationState` or any agent prompt.
7. **Transparent fallback:** When `GEMINI_API_KEY` is not set, reasoning agents run a clearly tagged `DETERMINISTIC_FALLBACK` mode rather than failing silently or pretending to call Gemini.

## 5. UI Design System (All 7 Pages)

Enterprise SaaS aesthetic with fixed/sticky dark navy sidebar, light grey workspace, white rounded cards (10–14px radius), subtle borders/shadows, Inter typography, and bright blue active navigation:

```css
:root {
  --sidebar-bg: #172438;
  --sidebar-hover: #233750;
  --primary: #2563eb;
  --primary-hover: #1d4ed8;
  --page-bg: #f7f8fa;
  --card-bg: #ffffff;
  --text-primary: #1e293b;
  --text-secondary: #64748b;
  --border: #e5e7eb;
  --success: #16a34a;
  --warning: #d97706;
  --danger: #dc2626;
  --info: #2563eb;
}
```

Pages:
1. **Overview Dashboard** (`/`)
2. **Evidence Explorer** (`/evidence`)
3. **Incident Timeline** (`/timeline`)
4. **Relationship Graph** (`/graph`)
5. **Investigation Room** (`/investigation` & `/investigation/:incidentId`)
6. **Forensic Reports** (`/reports`)
7. **Security & Audit** (`/security`)
