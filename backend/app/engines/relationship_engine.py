from __future__ import annotations

from typing import Any

import networkx as nx
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models.entities import (
    Evidence,
    GraphEdge,
    GraphNode,
    Hypothesis,
    Incident,
    Service,
    TimelineEvent,
)

# Static architectural dependency map (read-only topology reference)
SERVICE_DEPENDENCIES = [
    ("API Gateway", "Order Service"),
    ("Order Service", "Payment Service"),
    ("Order Service", "Inventory Service"),
    ("Payment Service", "PostgreSQL"),
    ("Inventory Service", "PostgreSQL"),
]

NON_CAUSAL_NOTICE = (
    "Relationships represent structural associations, dependencies, temporal ordering, "
    "or hypothesis citations only — never automatic proof of causation."
)


def _service_node_id(name: str) -> str:
    return "SVC-" + name.upper().replace(" ", "_")


def rebuild_incident_graph(db: Session, incident_id: str) -> dict[str, Any]:
    """
    Build a typed NetworkX DiGraph for an incident, persist nodes & edges,
    and return React Flow-compatible JSON.
    """
    incident = db.scalar(select(Incident).where(Incident.incident_id == incident_id))
    if not incident:
        raise ValueError(f"Incident {incident_id} not found.")

    services = list(db.scalars(select(Service)))
    evidence_rows = list(db.scalars(select(Evidence).where(Evidence.incident_id == incident_id)))
    timeline_rows = list(
        db.scalars(
            select(TimelineEvent)
            .where(TimelineEvent.incident_id == incident_id, TimelineEvent.timestamp.is_not(None))
            .order_by(TimelineEvent.timestamp.asc())
        )
    )
    hyp_rows = list(db.scalars(select(Hypothesis).where(Hypothesis.incident_id == incident_id)))

    G = nx.DiGraph()

    # Incident node
    G.add_node(
        incident.incident_id,
        node_type="Incident",
        label=f"{incident.incident_id}: {incident.title}",
        severity=incident.severity,
        status=incident.status,
        is_demo=incident.is_demo,
    )

    # Service nodes & DEPENDS_ON edges
    svc_names = {s.service_name for s in services}
    for s in services:
        nid = _service_node_id(s.service_name)
        G.add_node(
            nid,
            node_type="Service",
            label=s.service_name,
            service_type=s.service_type,
            status=s.current_status,
            response_time=s.response_time,
            is_demo=s.is_demo,
        )
        if s.current_status in ("Critical", "Warning"):
            G.add_edge(
                incident.incident_id,
                nid,
                relationship_type="ASSOCIATED_WITH",
                non_causal=True,
            )

    for src, dst in SERVICE_DEPENDENCIES:
        if src in svc_names and dst in svc_names:
            G.add_edge(
                _service_node_id(src),
                _service_node_id(dst),
                relationship_type="DEPENDS_ON",
                non_causal=True,
            )

    # Evidence nodes & GENERATED_BY / ASSOCIATED_WITH edges
    for ev in evidence_rows:
        G.add_node(
            ev.evidence_id,
            node_type="Evidence",
            label=f"{ev.evidence_id}: {ev.title}",
            source=ev.source,
            evidence_type=ev.evidence_type,
            integrity_status=ev.integrity_status,
            is_demo=ev.is_demo,
        )
        svc_nid = _service_node_id(ev.source)
        if svc_nid in G:
            G.add_edge(ev.evidence_id, svc_nid, relationship_type="GENERATED_BY", non_causal=True)
        else:
            G.add_edge(ev.evidence_id, incident.incident_id, relationship_type="ASSOCIATED_WITH", non_causal=True)

    # Timeline Event nodes & OCCURRED_BEFORE temporal edges (explicitly non-causal)
    prev_evt_id: str | None = None
    for evt in timeline_rows:
        G.add_node(
            evt.event_id,
            node_type="Event",
            label=f"{evt.event_id} ({evt.source})",
            timestamp=evt.timestamp.isoformat() if evt.timestamp else None,
            category=evt.event_category,
        )
        if evt.evidence_id and evt.evidence_id in G:
            G.add_edge(evt.evidence_id, evt.event_id, relationship_type="ASSOCIATED_WITH", non_causal=True)
        if prev_evt_id:
            G.add_edge(prev_evt_id, evt.event_id, relationship_type="OCCURRED_BEFORE", non_causal=True)
        prev_evt_id = evt.event_id

    # Hypothesis nodes & SUPPORTS / CONTRADICTS edges
    for hyp in hyp_rows:
        G.add_node(
            hyp.hypothesis_id,
            node_type="Hypothesis",
            label=f"{hyp.hypothesis_id}: {hyp.title}",
            support_score=hyp.support_score,
        )
        for ev_id in hyp.supporting_evidence or []:
            if ev_id in G:
                G.add_edge(ev_id, hyp.hypothesis_id, relationship_type="SUPPORTS", non_causal=True)
        for ev_id in hyp.contradictory_evidence or []:
            if ev_id in G:
                G.add_edge(ev_id, hyp.hypothesis_id, relationship_type="CONTRADICTS", non_causal=True)

    # Persist snapshot to DB
    db.execute(delete(GraphNode).where(GraphNode.incident_id == incident_id))
    db.execute(delete(GraphEdge).where(GraphEdge.incident_id == incident_id))
    db.flush()

    for node_id, attrs in G.nodes(data=True):
        db.add(
            GraphNode(
                incident_id=incident_id,
                node_id=str(node_id),
                node_type=attrs.get("node_type", "Unknown"),
                label=attrs.get("label", str(node_id)),
                metadata_json=dict(attrs),
            )
        )
    for src, dst, attrs in G.edges(data=True):
        db.add(
            GraphEdge(
                incident_id=incident_id,
                source_node_id=str(src),
                target_node_id=str(dst),
                relationship_type=attrs.get("relationship_type", "ASSOCIATED_WITH"),
                metadata_json=dict(attrs),
            )
        )
    db.commit()

    return _export_react_flow(incident_id, G)


def _export_react_flow(incident_id: str, G: nx.DiGraph) -> dict[str, Any]:
    layer_y = {
        "Incident": 20,
        "Service": 160,
        "Evidence": 320,
        "Event": 470,
        "Hypothesis": 620,
    }
    grouped: dict[str, list[tuple[str, dict]]] = {}
    for nid, attrs in G.nodes(data=True):
        ntype = attrs.get("node_type", "Service")
        grouped.setdefault(ntype, []).append((str(nid), dict(attrs)))

    nodes_out: list[dict[str, Any]] = []
    for ntype, items in grouped.items():
        y = layer_y.get(ntype, 320)
        for idx, (nid, attrs) in enumerate(items):
            nodes_out.append(
                {
                    "id": nid,
                    "type": ntype,
                    "label": attrs.get("label", nid),
                    "position": {"x": 40 + idx * 225, "y": y},
                    "data": attrs,
                }
            )

    edges_out = [
        {
            "id": f"e-{idx}",
            "source": str(src),
            "target": str(dst),
            "label": attrs.get("relationship_type", "ASSOCIATED_WITH"),
            "relationship_type": attrs.get("relationship_type", "ASSOCIATED_WITH"),
            "metadata": dict(attrs),
        }
        for idx, (src, dst, attrs) in enumerate(G.edges(data=True), start=1)
    ]

    return {
        "incident_id": incident_id,
        "non_causal_notice": NON_CAUSAL_NOTICE,
        "summary": {
            "node_count": G.number_of_nodes(),
            "edge_count": G.number_of_edges(),
            "connected_components": nx.number_weakly_connected_components(G) if G.number_of_nodes() else 0,
        },
        "nodes": nodes_out,
        "edges": edges_out,
    }


def get_incident_graph(db: Session, incident_id: str) -> dict[str, Any]:
    return rebuild_incident_graph(db, incident_id)
