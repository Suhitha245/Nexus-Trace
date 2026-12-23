"""
Hidden ground truth strictly for automated evaluation and test assertions.

SECURITY / INTEGRITY RULE:
NEVER import this module into any agent, orchestrator state, prompt builder,
evidence provenance record, or public API endpoint.
"""

SIMULATOR_GROUND_TRUTH = {
    "db_pool_saturation": {
        "expected_cause": "PostgreSQL connection pool saturation caused by long-running uncommitted queries exhausting max_connections=100",
        "key_evidence_ids": ["EVD-001", "EVD-002", "EVD-006"],
        "expected_verdict_range": ["SUPPORTED", "PARTIALLY_SUPPORTED"],
        "known_limitations": [
            "No pg_stat_statements query plan dump was collected to confirm which exact SQL statement held locks.",
            "Auto-scaling events for application replicas were not captured.",
        ],
    },
    "network_latency": {
        "expected_cause": "Cross-AZ network RTT spike delaying inter-service RPC calls while database health remained normal",
        "expected_verdict_range": ["SUPPORTED", "PARTIALLY_SUPPORTED"],
        "known_limitations": [
            "Packet capture (pcap) and switch telemetry were not collected.",
        ],
    },
    "faulty_deployment": {
        "expected_cause": "Payment Service v2.14.0 release introduced elevated 5xx error rates compared to v2.13.9 baseline",
        "expected_verdict_range": ["PARTIALLY_SUPPORTED", "SUPPORTED"],
        "known_limitations": [
            "No canary rollback comparison or stack-trace symbolication was collected to prove causality beyond temporal correlation.",
        ],
    },
    "inventory_overload": {
        "expected_cause": "Ambiguous Inventory Service saturation with conflicting downstream metrics; requires additional evidence before confirming root cause",
        "expected_verdict_range": ["INCONCLUSIVE", "PARTIALLY_SUPPORTED"],
        "known_limitations": [
            "Contradictory cache-hit metrics and missing upstream traffic logs prevent high-confidence root-cause attribution.",
            "At least one evidence timestamp is missing, limiting chronological certainty.",
        ],
    },
}
