from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.config import get_settings
from app.database.session import get_db
from app.models.entities import AgentExecution, Evidence, Incident, Service, User
from app.schemas.common import IncidentOut, PaginatedResponse, ServiceOut

router = APIRouter(tags=["Dashboard & Infrastructure"], dependencies=[Depends(get_current_user)])

AGENT_CATALOG = [
    (1, "Sentinel Agent", "Detects unusual latency, errors, and resource saturation"),
    (2, "Evidence Collector Agent", "Gathers read-only logs, metrics, snapshots, and provenance"),
    (3, "Integrity Agent", "Verifies SHA-256 digests over exact stored evidence bytes"),
    (4, "Timeline Agent", "Normalizes timestamps to UTC and flags gaps or clock skew"),
    (5, "Relationship Agent", "Maps incident, service, and evidence relationships in NetworkX"),
    (6, "Hypothesis Agent", "Generates up to 4 competing evidence-grounded hypotheses"),
    (7, "Challenger Agent", "Independently challenges the leading hypothesis with gaps"),
    (8, "Forensic Verdict Agent", "Produces explainable SUPPORTED / PARTIALLY_SUPPORTED / INCONCLUSIVE verdict"),
]


def _serialize_incident(db: Session, inc: Incident) -> dict:
    ev_count = db.scalar(select(func.count(Evidence.id)).where(Evidence.incident_id == inc.incident_id)) or 0
    return IncidentOut(
        incident_id=inc.incident_id,
        title=inc.title,
        description=inc.description,
        severity=inc.severity,
        status=inc.status,
        is_demo=inc.is_demo,
        scenario_key=inc.scenario_key,
        detected_at=inc.detected_at,
        created_at=inc.created_at,
        updated_at=inc.updated_at,
        evidence_count=ev_count,
    ).model_dump()


@router.get("/dashboard/overview")
def get_dashboard_overview(db: Session = Depends(get_db)):
    settings = get_settings()

    services = list(db.scalars(select(Service).order_by(Service.id.asc())))
    incidents = list(db.scalars(select(Incident).order_by(desc(Incident.detected_at))))
    active_incidents = [i for i in incidents if i.status in ("DETECTED", "INVESTIGATING")]

    total_ev = db.scalar(select(func.count(Evidence.id))) or 0
    verified_ev = db.scalar(select(func.count(Evidence.id)).where(Evidence.integrity_status == "VERIFIED")) or 0
    pending_ev = db.scalar(select(func.count(Evidence.id)).where(Evidence.integrity_status == "PENDING")) or 0
    mismatch_ev = db.scalar(select(func.count(Evidence.id)).where(Evidence.integrity_status == "MISMATCH")) or 0
    error_ev = db.scalar(select(func.count(Evidence.id)).where(Evidence.integrity_status == "ERROR")) or 0

    latest_exec = db.scalar(select(AgentExecution.execution_id).order_by(desc(AgentExecution.id)).limit(1))
    exec_map: dict[str, AgentExecution] = {}
    if latest_exec:
        for row in db.scalars(select(AgentExecution).where(AgentExecution.execution_id == latest_exec)):
            exec_map[row.agent_name] = row

    agents = []
    for step, name, role in AGENT_CATALOG:
        row = exec_map.get(name)
        agents.append(
            {
                "step": step,
                "agent_name": name,
                "agent_role": role,
                "execution_status": row.execution_status if row else "Waiting",
                "duration_ms": row.duration_ms if row else None,
                "reasoning_mode": row.reasoning_mode if row else None,
            }
        )

    return {
        "environment_mode": "DEMO ENVIRONMENT" if settings.demo_mode else "LIVE MONITORING",
        "backend_connected": True,
        "counts": {
            "monitored_services": len(services),
            "active_incidents": len(active_incidents),
            "evidence_collected": total_ev,
            "ai_agent_roles": 8,
        },
        "integrity_summary": {
            "total": total_ev,
            "verified": verified_ev,
            "pending": pending_ev,
            "mismatched": mismatch_ev,
            "error": error_ev,
        },
        "services": [ServiceOut.model_validate(s).model_dump() for s in services],
        "active_incidents": [_serialize_incident(db, inc) for inc in active_incidents[:5]],
        "agents": agents,
    }


@router.get("/services", response_model=list[ServiceOut])
def list_services(db: Session = Depends(get_db)):
    services = list(db.scalars(select(Service).order_by(Service.id.asc())))
    return [ServiceOut.model_validate(s) for s in services]


@router.get("/incidents", response_model=PaginatedResponse[IncidentOut])
def list_incidents(
    severity: str | None = None,
    status: str | None = None,
    search: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(Incident)
    if severity:
        stmt = stmt.where(Incident.severity == severity.upper())
    if status:
        stmt = stmt.where(Incident.status == status.upper())
    rows = list(db.scalars(stmt.order_by(desc(Incident.detected_at))))
    if search:
        q = search.strip().lower()
        rows = [r for r in rows if q in r.incident_id.lower() or q in r.title.lower() or q in r.description.lower()]
    total = len(rows)
    sliced = rows[(page - 1) * page_size : page * page_size]
    return PaginatedResponse(
        items=[IncidentOut(**_serialize_incident(db, r)) for r in sliced],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/incidents/{incident_id}", response_model=IncidentOut)
def get_incident(incident_id: str, db: Session = Depends(get_db)):
    inc = db.scalar(select(Incident).where(Incident.incident_id == incident_id))
    if not inc:
        raise HTTPException(status_code=404, detail=f"Incident {incident_id} not found.")
    return IncidentOut(**_serialize_incident(db, inc))
