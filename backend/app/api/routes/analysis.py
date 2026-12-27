import networkx as nx
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.database.session import get_db
from app.engines.relationship_engine import SERVICE_DEPENDENCIES, get_incident_graph
from app.engines.timeline_engine import get_incident_timeline
from app.models.entities import (
    AgentExecution,
    Challenge,
    Evidence,
    Hypothesis,
    Incident,
    Service,
    Verdict,
)

router = APIRouter(tags=["Timeline & Relationships"], dependencies=[Depends(get_current_user)])


@router.get("/incidents/{incident_id}/timeline")
def incident_timeline(
    incident_id: str,
    service: str | None = None,
    event_category: str | None = None,
    start_time: str | None = None,
    end_time: str | None = None,
    db: Session = Depends(get_db),
):
    if not db.scalar(select(Incident.id).where(Incident.incident_id == incident_id)):
        raise HTTPException(status_code=404, detail=f"Incident {incident_id} not found.")
    return get_incident_timeline(
        db,
        incident_id,
        service=service,
        event_category=event_category,
        start_time=start_time,
        end_time=end_time,
    )


@router.get("/incidents/{incident_id}/graph")
def incident_graph(incident_id: str, db: Session = Depends(get_db)):
    if not db.scalar(select(Incident.id).where(Incident.incident_id == incident_id)):
        raise HTTPException(status_code=404, detail=f"Incident {incident_id} not found.")
    return get_incident_graph(db, incident_id)


@router.get("/incidents/{incident_id}/replay")
def incident_replay(incident_id: str, db: Session = Depends(get_db)):
    inc = db.scalar(select(Incident).where(Incident.incident_id == incident_id))
    if not inc:
        raise HTTPException(status_code=404, detail=f"Incident {incident_id} not found.")

    evidence_rows = list(
        db.scalars(
            select(Evidence).where(Evidence.incident_id == incident_id).order_by(Evidence.evidence_id.asc())
        )
    )
    timeline = get_incident_timeline(db, incident_id)
    agent_rows = list(
        db.scalars(
            select(AgentExecution)
            .where(AgentExecution.incident_id == incident_id)
            .order_by(desc(AgentExecution.id))
            .limit(8)
        )
    )
    agent_rows.sort(key=lambda r: r.step_order)
    hyps = list(db.scalars(select(Hypothesis).where(Hypothesis.incident_id == incident_id).order_by(desc(Hypothesis.support_score))))
    chal = db.scalar(
        select(Challenge)
        .where(Challenge.hypothesis_id.in_([h.hypothesis_id for h in hyps]))
        .order_by(desc(Challenge.created_at))
        .limit(1)
    ) if hyps else None
    verdict = db.scalar(select(Verdict).where(Verdict.incident_id == incident_id).order_by(desc(Verdict.created_at)).limit(1))

    frames: list[dict] = [
        {
            "step": 1,
            "stage": "Incident Detection",
            "title": f"{inc.incident_id}: {inc.title}",
            "timestamp": inc.detected_at.isoformat(),
            "description": inc.description,
            "evidence_refs": [],
            "status": inc.severity,
            "is_demo": inc.is_demo,
        },
        {
            "step": 2,
            "stage": "Evidence Collection",
            "title": f"Collected {len(evidence_rows)} Forensic Record(s)",
            "timestamp": evidence_rows[0].collected_at.isoformat() if evidence_rows else inc.created_at.isoformat(),
            "description": "Read-only collectors captured logs, metrics, and snapshots with SHA-256 digests.",
            "evidence_refs": [e.evidence_id for e in evidence_rows],
            "status": "COLLECTED",
            "is_demo": inc.is_demo,
        },
        {
            "step": 3,
            "stage": "Integrity Verification",
            "title": "SHA-256 Digest Comparison",
            "timestamp": inc.updated_at.isoformat(),
            "description": (
                f"Verified: {sum(1 for e in evidence_rows if e.integrity_status == 'VERIFIED')}, "
                f"Pending: {sum(1 for e in evidence_rows if e.integrity_status == 'PENDING')}, "
                f"Mismatch: {sum(1 for e in evidence_rows if e.integrity_status == 'MISMATCH')}."
            ),
            "evidence_refs": [e.evidence_id for e in evidence_rows],
            "status": "VERIFIED" if evidence_rows and all(e.integrity_status == "VERIFIED" for e in evidence_rows) else "PENDING",
            "is_demo": inc.is_demo,
        },
        {
            "step": 4,
            "stage": "Timeline Reconstruction",
            "title": f"Ordered {len(timeline['events'])} UTC Event(s)",
            "timestamp": timeline["events"][0]["timestamp"] if timeline["events"] else inc.detected_at.isoformat(),
            "description": (
                f"Chronological sequence reconstructed; {len(timeline['missing_timestamp_events'])} missing-timestamp record(s) isolated."
            ),
            "evidence_refs": [e["evidence_id"] for e in timeline["events"] if e.get("evidence_id")],
            "status": "COMPLETED",
            "is_demo": inc.is_demo,
        },
        {
            "step": 5,
            "stage": "Relationship Discovery",
            "title": "NetworkX Topology & Evidence Links",
            "timestamp": inc.updated_at.isoformat(),
            "description": "Mapped incident, service dependencies, and evidence associations (non-causal).",
            "evidence_refs": [e.evidence_id for e in evidence_rows[:3]],
            "status": "COMPLETED",
            "is_demo": inc.is_demo,
        },
        {
            "step": 6,
            "stage": "Hypothesis Generation",
            "title": f"{len(hyps)} Competing Hypothesis(es)",
            "timestamp": hyps[0].created_at.isoformat() if hyps else inc.updated_at.isoformat(),
            "description": hyps[0].title if hyps else "Run Investigation Room to generate competing root-cause hypotheses.",
            "evidence_refs": hyps[0].supporting_evidence if hyps else [],
            "status": "COMPLETED" if hyps else "PENDING",
            "is_demo": inc.is_demo,
        },
        {
            "step": 7,
            "stage": "Challenger Evaluation",
            "title": f"Challenger Result: {chal.challenger_result}" if chal else "Challenger Evaluation Pending",
            "timestamp": chal.created_at.isoformat() if chal else inc.updated_at.isoformat(),
            "description": chal.findings if chal else "Independent Challenger Agent critique not yet executed.",
            "evidence_refs": chal.contradictory_evidence if chal else [],
            "status": chal.challenger_result if chal else "PENDING",
            "is_demo": inc.is_demo,
        },
        {
            "step": 8,
            "stage": "Final Forensic Verdict",
            "title": f"Outcome: {verdict.outcome}" if verdict else "Verdict Pending",
            "timestamp": verdict.created_at.isoformat() if verdict else inc.updated_at.isoformat(),
            "description": verdict.summary if verdict else "Complete the 8-agent workflow to issue a verdict.",
            "evidence_refs": verdict.supporting_evidence if verdict else [],
            "status": verdict.outcome if verdict else "PENDING",
            "is_demo": inc.is_demo,
        },
    ]

    return {"incident_id": incident_id, "is_demo": inc.is_demo, "frames": frames}


@router.get("/incidents/{incident_id}/blast-radius")
def incident_blast_radius(incident_id: str, target_service: str | None = None, db: Session = Depends(get_db)):
    inc = db.scalar(select(Incident).where(Incident.incident_id == incident_id))
    if not inc:
        raise HTTPException(status_code=404, detail=f"Incident {incident_id} not found.")

    services = list(db.scalars(select(Service)))
    evidence_rows = list(db.scalars(select(Evidence).where(Evidence.incident_id == incident_id)))

    # Build directed dependency graph: A -> B means A depends on B
    G = nx.DiGraph()
    for s in services:
        G.add_node(s.service_name, status=s.current_status, response_time=s.response_time)
    for src, dst in SERVICE_DEPENDENCIES:
        G.add_edge(src, dst)

    seeds = [target_service] if target_service and target_service in G else [
        s.service_name for s in services if s.current_status in ("Critical", "Warning")
    ]
    if not seeds and "PostgreSQL" in G:
        seeds = ["PostgreSQL"]

    rev = G.reverse(copy=True)  # edges point from dependency -> dependent
    direct_dependents: set[str] = set()
    indirect_dependents: set[str] = set()
    dependency_paths: list[dict] = []

    for seed in seeds:
        lengths = nx.single_source_shortest_path_length(rev, seed)
        for node, dist in lengths.items():
            if dist == 0:
                continue
            if dist == 1:
                direct_dependents.add(node)
            else:
                indirect_dependents.add(node)
            path = nx.shortest_path(rev, seed, node)
            dependency_paths.append({
                "source": seed,
                "impacted_candidate": node,
                "hop_distance": dist,
                "path": list(reversed(path)),  # caller -> ... -> dependency
            })

    indirect_dependents -= direct_dependents
    return {
        "incident_id": incident_id,
        "is_demo": inc.is_demo,
        "seed_services": seeds,
        "direct_dependents": sorted(direct_dependents),
        "indirect_dependents": sorted(indirect_dependents),
        "dependency_paths": dependency_paths,
        "supporting_evidence": [
            {"evidence_id": e.evidence_id, "source": e.source, "title": e.title}
            for e in evidence_rows
        ],
        "confidence_limitations": [
            "Structural service dependency does NOT prove actual runtime impact without corroborating latency/error telemetry.",
            "Dynamic or undocumented async queues outside the static dependency map may not appear here.",
        ],
    }
