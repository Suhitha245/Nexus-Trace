from __future__ import annotations

from sqlalchemy.orm import Session

from app.engines.relationship_engine import rebuild_incident_graph


def run_relationship_agent(db: Session, incident_id: str) -> tuple[dict, str]:
    """Agent 5: Deterministic NetworkX relationship graph builder (non-causal)."""
    graph = rebuild_incident_graph(db, incident_id)
    return graph, "DETERMINISTIC"
