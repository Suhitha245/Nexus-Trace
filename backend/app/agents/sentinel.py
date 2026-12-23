from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.engines.detection_engine import detect_anomalies_from_metrics
from app.models.entities import Service


def run_sentinel_agent(db: Session, incident: dict) -> tuple[dict, str]:
    """Agent 1: Deterministic rule-based + z-score anomaly detection over stored service snapshots."""
    services = list(db.scalars(select(Service).order_by(Service.id.asc())))
    metrics = [
        {
            "service": s.service_name,
            "response_time_ms": s.response_time,
        }
        for s in services
    ]
    findings = detect_anomalies_from_metrics(metrics)
    output = {
        "incident_id": incident["incident_id"],
        "detection_status": "DETECTED" if findings else "NO_THRESHOLD_BREACH",
        "anomaly_count": len(findings),
        "findings": findings,
        "telemetry_note": "Evaluated stored service snapshot (DEMO mode labeled where applicable).",
    }
    return output, "DETERMINISTIC"
