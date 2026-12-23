from __future__ import annotations

from sqlalchemy.orm import Session

from app.engines.timeline_engine import rebuild_incident_timeline


def run_timeline_agent(db: Session, incident_id: str) -> tuple[dict, str]:
    """Agent 4: Deterministic UTC timeline reconstruction with skew & gap detection."""
    timeline = rebuild_incident_timeline(db, incident_id)
    return timeline, "DETERMINISTIC"
