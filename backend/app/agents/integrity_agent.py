from __future__ import annotations

from sqlalchemy.orm import Session

from app.engines.integrity_engine import summarize_integrity, verify_incident_evidence


def run_integrity_agent(db: Session, incident_id: str) -> tuple[list[dict], dict, str]:
    """Agent 3: Real Python hashlib SHA-256 verification over exact stored evidence bytes."""
    results = verify_incident_evidence(db, incident_id, checked_by="agent-integrity-v1")
    summary = summarize_integrity(db, incident_id)
    return results, summary, "DETERMINISTIC"
