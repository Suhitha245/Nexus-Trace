# NEXUS-TRACE Investigation & Verification Workflows

## 1. Eight-Agent Forensic Pipeline

```mermaid
flowchart LR
    S["1. Sentinel Agent"] --> C["2. Evidence Collector"]
    C --> I["3. Integrity Agent (SHA-256)"]
    I --> T["4. Timeline Agent (UTC)"]
    T --> R["5. Relationship Agent (NetworkX)"]
    R --> H["6. Hypothesis Agent (Competing)"]
    H --> CH["7. Challenger Agent (Counter-Evidence)"]
    CH --> V["8. Forensic Verdict Agent (Safety-Gated)"]
    V --> P["Trust Passport & PDF/JSON Package"]
```

1. **Sentinel Agent** evaluates service telemetry using threshold rules + z-score outlier detection.
2. **Evidence Collector Agent** retrieves read-only logs, metrics, snapshots, traces, and deployment records from sandboxed storage.
3. **Integrity Agent** recalculates `SHA-256` over exact stored bytes and records `VERIFIED`, `MISMATCH`, or `ERROR` in `integrity_checks` and `evidence_access_history`.
4. **Timeline Agent** normalizes timestamps to UTC, preserves original timezone strings, flags clock skew, and isolates missing timestamps.
5. **Relationship Agent** constructs a typed NetworkX graph (`Incident`, `Service`, `Evidence`, `Event`, `Hypothesis`) with explicit non-causal edge notices.
6. **Hypothesis Agent** generates competing root-cause hypotheses (with supporting, contradictory, and missing evidence).
7. **Challenger Agent** independently critiques the leading hypothesis for counter-evidence, timeline gaps, and unruled-out alternatives.
8. **Forensic Verdict Agent** applies deterministic safety gates (forcing `INCONCLUSIVE` on hash mismatches, read errors, or conflicting/missing evidence) and records the final verdict.

## 2. Trust Passport Issuance & Verification Workflow

```mermaid
sequenceDiagram
    participant Inv as Investigator
    participant API as FastAPI Passport Engine
    participant Ver as Independent Reviewer
    Inv->>API: POST /api/incidents/{id}/passports
    API-->>Inv: Canonical Manifest + SHA-256 + Optional HMAC Signature
    Inv->>Ver: Share exported Passport JSON / PDF
    Ver->>API: POST /api/passports/verify (Upload JSON)
    API-->>Ver: 4-Part Status (Manifest, Signature, Evidence Hashes, Provenance)
```
