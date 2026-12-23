# NEXUS-TRACE Database Schema

Target engine: **PostgreSQL 15+** via SQLAlchemy 2.x + Alembic migrations.
Local development/test compatibility: All columns use SQLAlchemy portable types (`String`, `Integer`, `Float`, `Text`, `DateTime(timezone=True)`, `JSON`) so SQLite can run identically during zero-config local dev/testing.

## Entity Relationship Diagram

```mermaid
erDiagram
    INCIDENTS ||--o{ EVIDENCE : has
    INCIDENTS ||--o{ TIMELINE_EVENTS : contains
    INCIDENTS ||--o{ AGENT_EXECUTIONS : runs
    INCIDENTS ||--o{ HYPOTHESES : evaluates
    INCIDENTS ||--o{ VERDICTS : concludes
    INCIDENTS ||--o{ REPORTS : generates
    EVIDENCE ||--o{ INTEGRITY_CHECKS : verified_by
    EVIDENCE ||--o{ TIMELINE_EVENTS : backs
    HYPOTHESES ||--o{ CHALLENGES : challenged_by
    GRAPH_NODES ||--o{ GRAPH_EDGES : source
    GRAPH_NODES ||--o{ GRAPH_EDGES : target
```

## Tables (12 Core + Reports Metadata)

### 1. `incidents`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | Integer | PK, auto-inc | Internal key |
| `incident_id` | String(32) | Unique, Not Null, Index | e.g., `INC-001` |
| `title` | String(255) | Not Null | Short incident name |
| `description` | Text | Not Null | Symptom summary |
| `severity` | String(16) | Not Null | `LOW`, `MEDIUM`, `HIGH`, `CRITICAL` |
| `status` | String(32) | Not Null | `DETECTED`, `INVESTIGATING`, `RESOLVED`, `INCONCLUSIVE` |
| `is_demo` | Boolean | Not Null, default `true` | Labels simulated records |
| `scenario_key` | String(64) | Nullable | Scenario identifier (no ground truth stored in agent payloads) |
| `detected_at` | DateTime(tz) | Not Null | UTC detection time |
| `created_at` | DateTime(tz) | Not Null | Record creation |
| `updated_at` | DateTime(tz) | Not Null | Last modification |

### 2. `services`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | Integer | PK | Internal key |
| `service_name` | String(128) | Unique, Not Null | e.g., `Payment Service` |
| `service_type` | String(64) | Not Null | `gateway`, `microservice`, `database`, `monitor` |
| `current_status` | String(16) | Not Null | `Healthy`, `Warning`, `Critical`, `Unknown` |
| `response_time` | Float | Nullable | Milliseconds (marked demo when simulated) |
| `is_demo` | Boolean | Not Null, default `true` | |
| `last_updated` | DateTime(tz) | Not Null | UTC |

### 3. `evidence`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | Integer | PK | Internal key |
| `evidence_id` | String(32) | Unique, Not Null, Index | e.g., `EVD-001` |
| `incident_id` | String(32) | FK → `incidents.incident_id`, Index | |
| `title` | String(255) | Not Null | Human-readable title |
| `source` | String(128) | Not Null | e.g., `PostgreSQL`, `API Gateway` |
| `evidence_type` | String(64) | Not Null | `log`, `metric`, `snapshot`, `network`, `deployment`, `trace` |
| `content_reference` | String(512) | Not Null | Sandboxed relative key (never exposed raw to frontend) |
| `event_timestamp` | DateTime(tz) | Nullable | UTC; nullable for missing-timestamp handling |
| `original_timezone` | String(64) | Nullable | Preserves source TZ offset/name |
| `collected_at` | DateTime(tz) | Not Null | UTC collection timestamp |
| `sha256_hash` | String(64) | Not Null | Hex digest of exact stored bytes |
| `collector_id` | String(128) | Not Null | e.g., `agent-collector-v1` |
| `provenance_metadata` | JSON | Not Null | Source connector, read-only query ID, `is_demo` flag |
| `integrity_status` | String(16) | Not Null | `PENDING`, `VERIFIED`, `MISMATCH`, `ERROR` |

### 4. `integrity_checks`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | Integer | PK | |
| `evidence_id` | String(32) | FK → `evidence.evidence_id`, Index | |
| `expected_hash` | String(64) | Not Null | Stored digest at check time |
| `calculated_hash` | String(64) | Nullable | Fresh SHA-256 digest (`NULL` on read error) |
| `result` | String(16) | Not Null | `VERIFIED`, `MISMATCH`, `PENDING`, `ERROR` |
| `checked_at` | DateTime(tz) | Not Null | UTC |
| `checked_by` | String(128) | Not Null | Actor or `agent-integrity-v1` |
| `details` | Text | Nullable | Error or verification note |

### 5. `timeline_events`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | Integer | PK | |
| `event_id` | String(32) | Unique, Not Null, Index | e.g., `EVT-001` |
| `incident_id` | String(32) | FK → `incidents.incident_id`, Index | |
| `evidence_id` | String(32) | FK → `evidence.evidence_id`, Nullable | |
| `source` | String(128) | Not Null | Service name |
| `event_category` | String(64) | Not Null | `anomaly`, `resource`, `error`, `latency`, `deployment`, `snapshot` |
| `description` | Text | Not Null | Evidence-grounded event description |
| `timestamp` | DateTime(tz) | Nullable, Index | Normalized UTC |
| `timestamp_metadata` | JSON | Not Null | Original TZ, quality (`EXACT`/`ESTIMATED`/`MISSING`), skew warning, `is_demo` |

### 6. `graph_nodes`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | Integer | PK | |
| `incident_id` | String(32) | FK → `incidents.incident_id`, Index | Scopes graph per incident |
| `node_id` | String(64) | Not Null, Index | Unique per `(incident_id, node_id)` |
| `node_type` | String(32) | Not Null | `Incident`, `Service`, `Evidence`, `Event`, `Hypothesis` |
| `label` | String(255) | Not Null | Display label |
| `metadata_json` | JSON | Not Null | Structured attributes & nav link info |

### 7. `graph_edges`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | Integer | PK | |
| `incident_id` | String(32) | FK → `incidents.incident_id`, Index | |
| `source_node_id` | String(64) | Not Null, Index | |
| `target_node_id` | String(64) | Not Null, Index | |
| `relationship_type` | String(32) | Not Null | `GENERATED_BY`, `ASSOCIATED_WITH`, `DEPENDS_ON`, `OCCURRED_BEFORE`, `SUPPORTS`, `CONTRADICTS` |
| `metadata_json` | JSON | Not Null | Non-causal note, weight, evidence refs |

### 8. `agent_executions`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | Integer | PK | |
| `execution_id` | String(64) | Not Null, Index | Groups a full 8-agent investigation run |
| `incident_id` | String(32) | FK → `incidents.incident_id`, Index | |
| `agent_name` | String(64) | Not Null | One of the 8 agents |
| `agent_role` | String(128) | Not Null | Role description |
| `execution_status` | String(32) | Not Null | `WAITING`, `RUNNING`, `COMPLETED`, `FAILED`, `SKIPPED` |
| `reasoning_mode` | String(32) | Nullable | `DETERMINISTIC`, `GEMINI`, `DETERMINISTIC_FALLBACK` |
| `started_at` | DateTime(tz) | Nullable | UTC |
| `completed_at` | DateTime(tz) | Nullable | UTC |
| `duration_ms` | Integer | Nullable | Elapsed duration |
| `input_summary` | JSON | Not Null | Redacted summary (no raw secrets/untrusted dumps) |
| `output_summary` | JSON | Not Null | Validated structured summary |
| `error_message` | Text | Nullable | Controlled error description |

### 9. `hypotheses`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | Integer | PK | |
| `hypothesis_id` | String(32) | Unique, Not Null, Index | e.g., `HYP-001` |
| `execution_id` | String(64) | Not Null, Index | Run reference |
| `incident_id` | String(32) | FK → `incidents.incident_id`, Index | |
| `title` | String(255) | Not Null | |
| `explanation` | Text | Not Null | Observations separated from inferences |
| `reasoning` | Text | Not Null | Detailed step reasoning |
| `supporting_evidence` | JSON | Not Null | Validated list of `evidence_id` |
| `contradictory_evidence` | JSON | Not Null | Validated list of `evidence_id` |
| `missing_evidence` | JSON | Not Null | Explicit gaps |
| `support_score` | Float | Not Null | 0–100 (non-calibrated heuristic score) |
| `limitations` | JSON | Not Null | Caveats & non-causal warnings |

### 10. `challenges`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | Integer | PK | |
| `execution_id` | String(64) | Not Null, Index | |
| `hypothesis_id` | String(32) | FK → `hypotheses.hypothesis_id`, Index | Leading hypothesis challenged |
| `challenger_result` | String(32) | Not Null | `SUPPORTED`, `PARTIALLY_SUPPORTED`, `CHALLENGED`, `INCONCLUSIVE` |
| `challenge_questions` | JSON | Not Null | Critical questions raised |
| `contradictory_evidence` | JSON | Not Null | Referenced counter-evidence IDs |
| `missing_evidence` | JSON | Not Null | Evidence that would strengthen/weaken claim |
| `alternative_explanations` | JSON | Not Null | Unruled-out alternatives |
| `findings` | Text | Not Null | Independent challenger analysis |
| `created_at` | DateTime(tz) | Not Null | UTC |

### 11. `verdicts`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | Integer | PK | |
| `execution_id` | String(64) | Not Null, Index | |
| `incident_id` | String(32) | FK → `incidents.incident_id`, Index | |
| `outcome` | String(32) | Not Null | `SUPPORTED`, `PARTIALLY_SUPPORTED`, `INCONCLUSIVE` |
| `leading_hypothesis_id` | String(32) | FK → `hypotheses.hypothesis_id`, Nullable | Null when inconclusive with no leader |
| `summary` | Text | Not Null | Executive forensic summary |
| `supporting_evidence` | JSON | Not Null | List of `evidence_id` |
| `contradictory_evidence` | JSON | Not Null | List of `evidence_id` |
| `missing_evidence` | JSON | Not Null | List of missing artifacts |
| `integrity_summary` | JSON | Not Null | Counts of verified/pending/mismatched/error |
| `support_score` | Float | Nullable | Non-calibrated score |
| `limitations` | JSON | Not Null | Confidence limitations |
| `recommendations` | JSON | Not Null | Recommended next investigative actions |
| `created_at` | DateTime(tz) | Not Null | UTC |

### 12. `audit_logs`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | Integer | PK | |
| `actor` | String(128) | Not Null, Index | User ID or agent name |
| `action` | String(128) | Not Null, Index | e.g., `VERIFY_EVIDENCE`, `START_INVESTIGATION`, `VIEW_REPORT` |
| `target_type` | String(64) | Not Null | `incident`, `evidence`, `report`, `system` |
| `target_id` | String(64) | Not Null, Index | Record identifier |
| `timestamp` | DateTime(tz) | Not Null, Index | UTC |
| `result` | String(32) | Not Null | `SUCCESS`, `DENIED`, `FAILED`, `MISMATCH` |
| `metadata_json` | JSON | Not Null | Never stores secrets or raw sensitive logs |

### Supplementary Table: `reports`
Stores generated forensic PDF report metadata (`report_id`, `incident_id`, `execution_id`, `file_reference`, `sha256_hash`, `created_at`, `created_by`, `summary_snapshot`) so Previous Reports, preview, and safe download routes are backed by persistence.

### NEXUS Copilot Tables
- `copilot_conversations` (`id`, `user_id`, `incident_id`, `title`, `created_at`, `updated_at`)
- `copilot_messages` (`id`, `conversation_id`, `sender`, `message`, `response_status`, `metadata_json`, `created_at`)
- `copilot_feedback` (`id`, `message_id`, `user_id`, `rating`, `comment`, `created_at`)
