from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.engines.evidence_engine import build_provenance, store_evidence_bytes
from app.models.entities import (
    AgentExecution,
    AuditLog,
    Challenge,
    Evidence,
    GraphEdge,
    GraphNode,
    Hypothesis,
    Incident,
    IntegrityCheck,
    Report,
    Service,
    TimelineEvent,
    Verdict,
)
from app.security.safety import record_audit_event

BASELINE_SERVICES = [
    ("API Gateway", "Gateway"),
    ("Order Service", "Microservice"),
    ("Payment Service", "Microservice"),
    ("Inventory Service", "Microservice"),
    ("PostgreSQL", "Database"),
]

# Public scenario catalog (NO ground truth exposed!)
SCENARIO_CATALOG: dict[str, dict[str, Any]] = {
    "db_pool_saturation": {
        "scenario_key": "db_pool_saturation",
        "title": "Database Connection Pool Saturation",
        "severity": "HIGH",
        "description": (
            "Database connection exhaustion detected. Six simulated evidence records are "
            "available for forensic investigation."
        ),
        "symptoms": [
            "Database active connection count spikes to max capacity",
            "Payment Service latency exceeds 2 seconds",
            "API Gateway logs upstream 504 timeouts",
        ],
        "services": {
            "API Gateway": ("Warning", 842.0),
            "Order Service": ("Warning", 615.0),
            "Payment Service": ("Critical", 2340.0),
            "Inventory Service": ("Healthy", 118.0),
            "PostgreSQL": ("Critical", 1890.0),
        },
    },
    "network_latency": {
        "scenario_key": "network_latency",
        "title": "Cross-Service Network Latency",
        "severity": "HIGH",
        "description": (
            "Elevated inter-service RTT detected across API Gateway, Order Service, and "
            "Payment Service while database pool metrics appear normal."
        ),
        "symptoms": [
            "Service-to-service RTT spikes above 900 ms",
            "Packet retransmission warnings in network telemetry",
            "PostgreSQL CPU and pool utilization remain within nominal range",
        ],
        "services": {
            "API Gateway": ("Critical", 1620.0),
            "Order Service": ("Warning", 980.0),
            "Payment Service": ("Warning", 1140.0),
            "Inventory Service": ("Warning", 740.0),
            "PostgreSQL": ("Healthy", 48.0),
        },
    },
    "faulty_deployment": {
        "scenario_key": "faulty_deployment",
        "title": "Faulty Payment Service Deployment",
        "severity": "HIGH",
        "description": (
            "Payment Service error rate rose sharply shortly after deployment v2.14.0. "
            "Previous version v2.13.9 baseline evidence is included for comparison."
        ),
        "symptoms": [
            "Rollout event v2.14.0 precedes error burst by 3 minutes",
            "HTTP 500 error rate rises from 0.2% to 14.8%",
            "Database latency remains stable",
        ],
        "services": {
            "API Gateway": ("Warning", 710.0),
            "Order Service": ("Warning", 640.0),
            "Payment Service": ("Critical", 1780.0),
            "Inventory Service": ("Healthy", 104.0),
            "PostgreSQL": ("Healthy", 55.0),
        },
    },
    "inventory_overload": {
        "scenario_key": "inventory_overload",
        "title": "Inventory Service Overload (Ambiguous Evidence)",
        "severity": "MEDIUM",
        "description": (
            "High incoming request volume and elevated CPU on Inventory Service with "
            "contradictory downstream latency metrics and one missing timestamp."
        ),
        "symptoms": [
            "Inventory request rate surges 4.5x above baseline",
            "Inventory CPU reaches 94% while cache metrics conflict",
            "Missing event timestamp in one downstream trace record",
        ],
        "services": {
            "API Gateway": ("Warning", 690.0),
            "Order Service": ("Warning", 820.0),
            "Payment Service": ("Healthy", 180.0),
            "Inventory Service": ("Critical", 2150.0),
            "PostgreSQL": ("Healthy", 62.0),
        },
    },
}


def _next_incident_id(db: Session, fixed_id: str | None = None) -> str:
    if fixed_id:
        existing = db.scalar(select(Incident.id).where(Incident.incident_id == fixed_id))
        if not existing:
            return fixed_id
    count = db.scalar(select(func.count(Incident.id))) or 0
    candidate = f"INC-{count + 1:03d}"
    idx = count + 1
    while db.scalar(select(Incident.id).where(Incident.incident_id == candidate)):
        idx += 1
        candidate = f"INC-{idx:03d}"
    return candidate


def _next_evidence_num(db: Session) -> int:
    count = db.scalar(select(func.count(Evidence.id))) or 0
    return count + 1


def _build_evidence_specs(scenario_key: str, base_time: datetime) -> list[dict[str, Any]]:
    t = lambda mins, secs=0: base_time + timedelta(minutes=mins, seconds=secs)

    if scenario_key == "db_pool_saturation":
        return [
            {
                "title": "Database Connection Logs",
                "source": "PostgreSQL",
                "evidence_type": "log",
                "query_id": "SELECT_PG_STAT_ACTIVITY",
                "event_timestamp": t(0, 12),
                "original_timezone": "UTC",
                "ext": "log",
                "content": (
                    f"{t(0, 12).isoformat()} ERROR postgres: FATAL: sorry, too many clients already (100/100)\n"
                    f"{t(0, 28).isoformat()} WARN postgres: 19 sessions in state 'idle in transaction' > 120s\n"
                    f"{t(0, 45).isoformat()} ERROR postgres: connection wait queue timeout exceeded on pool=payments_rw\n"
                    "# Note: log payload treated strictly as untrusted forensic data."
                ),
            },
            {
                "title": "Connection Pool Metrics",
                "source": "Database Monitor",
                "evidence_type": "metric",
                "query_id": "READ_SERVICE_METRICS_RO",
                "event_timestamp": t(1, 0),
                "original_timezone": "UTC",
                "ext": "json",
                "content": json.dumps({
                    "service": "PostgreSQL",
                    "pool_name": "payments_rw",
                    "max_connections": 100,
                    "active_connections": 99,
                    "waiting_clients": 47,
                    "db_pool_utilization": 0.99,
                    "avg_wait_ms": 1840,
                    "demo_simulated": True,
                }),
            },
            {
                "title": "API Gateway Logs",
                "source": "API Gateway",
                "evidence_type": "log",
                "query_id": "READ_GATEWAY_LOGS_RO",
                "event_timestamp": t(2, 18),
                "original_timezone": "UTC",
                "ext": "log",
                "content": (
                    f"{t(2, 18).isoformat()} WARN gateway: route=/v1/payments/charge upstream_status=504 duration_ms=2510\n"
                    f"{t(2, 31).isoformat()} ERROR gateway: upstream timeout contacting payment-service\n"
                    f"{t(2, 44).isoformat()} INFO gateway: route=/v1/inventory/check status=200 duration_ms=118"
                ),
            },
            {
                "title": "Order Service Logs",
                "source": "Order Service",
                "evidence_type": "log",
                "query_id": "READ_APP_LOGS_RO",
                "event_timestamp": t(2, 42),
                "original_timezone": "UTC",
                "ext": "log",
                "content": (
                    f"{t(2, 42).isoformat()} WARN order-service: downstream Payment Service call exceeded SLA (615ms)\n"
                    f"{t(2, 55).isoformat()} INFO order-service: checkout retry queued order_id=ORD-88412"
                ),
            },
            {
                "title": "Payment Service Metrics",
                "source": "Payment Service",
                "evidence_type": "metric",
                "query_id": "READ_SERVICE_METRICS_RO",
                "event_timestamp": t(3, 15),
                "original_timezone": "UTC",
                "ext": "json",
                "content": json.dumps({
                    "service": "Payment Service",
                    "response_time_ms": 2340,
                    "error_rate": 0.11,
                    "db_acquire_wait_ms": 1910,
                    "cpu_utilization": 0.34,
                    "deployment_version": "v2.13.9",
                    "recent_deployment": False,
                    "demo_simulated": True,
                }),
            },
            {
                "title": "Database Health Snapshot",
                "source": "PostgreSQL",
                "evidence_type": "snapshot",
                "query_id": "READ_HEALTH_SNAPSHOT_RO",
                "event_timestamp": t(4, 0),
                "original_timezone": "UTC",
                "ext": "json",
                "content": json.dumps({
                    "service": "PostgreSQL",
                    "status": "Critical",
                    "cpu_utilization": 0.42,
                    "memory_utilization": 0.61,
                    "connections_active": 100,
                    "connections_max": 100,
                    "idle_in_transaction": 19,
                    "missing_note": "pg_stat_statements plan dump not captured",
                    "demo_simulated": True,
                }),
            },
        ]

    if scenario_key == "network_latency":
        return [
            {
                "title": "Inter-Service RTT Telemetry",
                "source": "API Gateway",
                "evidence_type": "network",
                "query_id": "READ_GATEWAY_LOGS_RO",
                "event_timestamp": t(0, 10),
                "original_timezone": "UTC",
                "ext": "json",
                "content": json.dumps({
                    "source_az": "az-1",
                    "target_az": "az-2",
                    "avg_rtt_ms": 940,
                    "tcp_retransmits": 134,
                    "demo_simulated": True,
                }),
            },
            {
                "title": "API Gateway Latency Logs",
                "source": "API Gateway",
                "evidence_type": "log",
                "query_id": "READ_GATEWAY_LOGS_RO",
                "event_timestamp": t(1, 5),
                "original_timezone": "Asia/Kolkata",
                "ext": "log",
                "content": f"{t(1, 5).isoformat()} WARN gateway: elevated upstream response across all AZ-2 services (1620ms)",
            },
            {
                "title": "Order Service Timeout Trace",
                "source": "Order Service",
                "evidence_type": "trace",
                "query_id": "READ_APP_LOGS_RO",
                "event_timestamp": t(1, 40),
                "original_timezone": "UTC",
                "ext": "json",
                "content": json.dumps({"span": "order->payment", "duration_ms": 980, "network_wait_ms": 870}),
            },
            {
                "title": "Payment Service Metrics",
                "source": "Payment Service",
                "evidence_type": "metric",
                "query_id": "READ_SERVICE_METRICS_RO",
                "event_timestamp": t(2, 10),
                "original_timezone": "UTC",
                "ext": "json",
                "content": json.dumps({"response_time_ms": 1140, "error_rate": 0.04, "db_acquire_wait_ms": 18}),
            },
            {
                "title": "PostgreSQL Health Check",
                "source": "PostgreSQL",
                "evidence_type": "snapshot",
                "query_id": "READ_HEALTH_SNAPSHOT_RO",
                "event_timestamp": t(2, 30),
                "original_timezone": "UTC",
                "ext": "json",
                "content": json.dumps({"connections_active": 24, "connections_max": 100, "db_pool_utilization": 0.24, "status": "Healthy"}),
            },
        ]

    if scenario_key == "faulty_deployment":
        return [
            {
                "title": "Payment Service Rollout Record",
                "source": "Payment Service",
                "evidence_type": "deployment",
                "query_id": "READ_DEPLOYMENT_METADATA_RO",
                "event_timestamp": t(0, 0),
                "original_timezone": "UTC",
                "ext": "json",
                "content": json.dumps({
                    "service": "Payment Service",
                    "previous_version": "v2.13.9",
                    "deployed_version": "v2.14.0",
                    "rolled_back": False,
                    "demo_simulated": True,
                }),
            },
            {
                "title": "Baseline Metrics (v2.13.9)",
                "source": "Payment Service",
                "evidence_type": "metric",
                "query_id": "READ_SERVICE_METRICS_RO",
                "event_timestamp": t(-5, 0),
                "original_timezone": "UTC",
                "ext": "json",
                "content": json.dumps({"version": "v2.13.9", "response_time_ms": 145, "error_rate": 0.002}),
            },
            {
                "title": "Post-Release Metrics (v2.14.0)",
                "source": "Payment Service",
                "evidence_type": "metric",
                "query_id": "READ_SERVICE_METRICS_RO",
                "event_timestamp": t(3, 0),
                "original_timezone": "UTC",
                "ext": "json",
                "content": json.dumps({"version": "v2.14.0", "response_time_ms": 1780, "error_rate": 0.148}),
            },
            {
                "title": "Payment Application Error Logs",
                "source": "Payment Service",
                "evidence_type": "log",
                "query_id": "READ_APP_LOGS_RO",
                "event_timestamp": t(3, 18),
                "original_timezone": "UTC",
                "ext": "log",
                "content": f"{t(3, 18).isoformat()} ERROR payment-service: NullPointerException in CurrencyFormatter.normalize() [v2.14.0]",
            },
            {
                "title": "PostgreSQL Health Snapshot",
                "source": "PostgreSQL",
                "evidence_type": "snapshot",
                "query_id": "READ_HEALTH_SNAPSHOT_RO",
                "event_timestamp": t(3, 40),
                "original_timezone": "UTC",
                "ext": "json",
                "content": json.dumps({"connections_active": 28, "connections_max": 100, "status": "Healthy"}),
            },
        ]

    # inventory_overload (deliberately ambiguous + missing timestamp + contradictory cache metric)
    return [
        {
            "title": "Inventory Request Surge Metric",
            "source": "Inventory Service",
            "evidence_type": "metric",
            "query_id": "READ_SERVICE_METRICS_RO",
            "event_timestamp": t(0, 15),
            "original_timezone": "UTC",
            "ext": "json",
            "content": json.dumps({
                "service": "Inventory Service",
                "rps_multiplier": 4.5,
                "cpu_utilization": 0.94,
                "response_time_ms": 2150,
            }),
        },
        {
            "title": "Inventory Cache Telemetry (Conflicting)",
            "source": "Inventory Service",
            "evidence_type": "metric",
            "query_id": "READ_SERVICE_METRICS_RO",
            "event_timestamp": t(1, 5),
            "original_timezone": "UTC",
            "ext": "json",
            "content": json.dumps({
                "service": "Inventory Service",
                "cache_hit_ratio": 0.96,
                "note": "High cache hit ratio contradicts full DB-bound saturation hypothesis.",
            }),
        },
        {
            "title": "Order Service Downstream Trace (Missing Timestamp)",
            "source": "Order Service",
            "evidence_type": "trace",
            "query_id": "READ_APP_LOGS_RO",
            "event_timestamp": None,
            "original_timezone": "UNKNOWN",
            "ext": "log",
            "content": "WARN order-service: intermittent timeout contacting inventory-service (clock field absent)",
        },
        {
            "title": "Payment Service Metrics (Normal)",
            "source": "Payment Service",
            "evidence_type": "metric",
            "query_id": "READ_SERVICE_METRICS_RO",
            "event_timestamp": t(2, 0),
            "original_timezone": "UTC",
            "ext": "json",
            "content": json.dumps({"response_time_ms": 180, "error_rate": 0.005}),
        },
    ]


def ensure_services(db: Session, status_map: dict[str, tuple[str, float]] | None = None) -> None:
    now = datetime.now(timezone.utc)
    for name, svc_type in BASELINE_SERVICES:
        existing = db.scalar(select(Service).where(Service.service_name == name))
        status, rt = (status_map or {}).get(name, ("Healthy", 80.0))
        if existing:
            if status_map:
                existing.current_status = status
                existing.response_time = rt
                existing.last_updated = now
        else:
            db.add(
                Service(
                    service_name=name,
                    service_type=svc_type,
                    current_status=status,
                    response_time=rt,
                    is_demo=True,
                    last_updated=now,
                )
            )
    db.commit()


def trigger_demo_scenario(
    db: Session,
    scenario_key: str,
    *,
    actor: str = "demo-simulator",
    fixed_incident_id: str | None = None,
) -> dict[str, Any]:
    if scenario_key not in SCENARIO_CATALOG:
        raise ValueError(f"Unknown scenario '{scenario_key}'.")

    spec = SCENARIO_CATALOG[scenario_key]
    ensure_services(db, spec["services"])

    now = datetime.now(timezone.utc)
    base_time = now - timedelta(minutes=6)
    incident_id = _next_incident_id(db, fixed_id=fixed_incident_id)

    incident = Incident(
        incident_id=incident_id,
        title=spec["title"],
        description=spec["description"],
        severity=spec["severity"],
        status="DETECTED",
        is_demo=True,
        scenario_key=scenario_key,
        detected_at=base_time + timedelta(minutes=4),
        created_at=now,
        updated_at=now,
    )
    db.add(incident)
    db.flush()

    ev_start = _next_evidence_num(db)
    created_evidence: list[str] = []
    for offset, ev_spec in enumerate(_build_evidence_specs(scenario_key, base_time)):
        evd_id = f"EVD-{ev_start + offset:03d}"
        while db.scalar(select(Evidence.id).where(Evidence.evidence_id == evd_id)):
            ev_start += 1
            evd_id = f"EVD-{ev_start + offset:03d}"

        raw_bytes = ev_spec["content"].encode("utf-8")
        rel_key, digest = store_evidence_bytes(incident_id, evd_id, raw_bytes, ev_spec["ext"])
        provenance = build_provenance(
            source=ev_spec["source"],
            connector="demo-readonly-simulator",
            query_id=ev_spec["query_id"],
            is_demo=True,
            extra={"scenario_key": scenario_key, "byte_length": len(raw_bytes)},
        )

        db.add(
            Evidence(
                evidence_id=evd_id,
                incident_id=incident_id,
                title=ev_spec["title"],
                source=ev_spec["source"],
                evidence_type=ev_spec["evidence_type"],
                content_reference=rel_key,
                event_timestamp=ev_spec["event_timestamp"],
                original_timezone=ev_spec["original_timezone"],
                collected_at=now,
                sha256_hash=digest,
                collector_id="agent-collector-v1-demo",
                provenance_metadata=provenance,
                integrity_status="PENDING",
                is_demo=True,
            )
        )
        created_evidence.append(evd_id)

    db.commit()

    record_audit_event(
        db,
        actor=actor,
        action="TRIGGER_DEMO_SCENARIO",
        target_type="incident",
        target_id=incident_id,
        result="SUCCESS",
        metadata={"scenario_key": scenario_key, "evidence_count": len(created_evidence)},
    )

    return {
        "incident_id": incident_id,
        "scenario_key": scenario_key,
        "title": spec["title"],
        "severity": spec["severity"],
        "evidence_ids": created_evidence,
        "is_demo": True,
    }


def seed_baseline_if_empty(db: Session) -> None:
    count = db.scalar(select(func.count(Incident.id))) or 0
    if count == 0:
        trigger_demo_scenario(
            db,
            "db_pool_saturation",
            actor="system-bootstrap",
            fixed_incident_id="INC-001",
        )


def reset_demo_environment(db: Session, actor: str = "investigator") -> dict[str, Any]:
    for model in (
        Report,
        Verdict,
        Challenge,
        Hypothesis,
        AgentExecution,
        GraphEdge,
        GraphNode,
        TimelineEvent,
        IntegrityCheck,
        Evidence,
        Incident,
        Service,
        AuditLog,
    ):
        db.execute(delete(model))
    db.commit()

    seeded = trigger_demo_scenario(
        db,
        "db_pool_saturation",
        actor=actor,
        fixed_incident_id="INC-001",
    )
    record_audit_event(
        db,
        actor=actor,
        action="RESET_DEMO_ENVIRONMENT",
        target_type="system",
        target_id="DEMO",
        result="SUCCESS",
        metadata={"baseline_incident": seeded["incident_id"]},
    )
    return {"status": "reset", "baseline": seeded}
