from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import PlainTextResponse
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, require_role
from app.database.session import get_db
from app.engines.evidence_engine import format_evidence_preview, read_evidence_bytes
from app.engines.integrity_engine import verify_single_evidence
from app.models.entities import Evidence, EvidenceAccessHistory, GraphNode, IntegrityCheck, TimelineEvent, User
from app.schemas.common import EvidenceOut, PaginatedResponse
from app.security.safety import record_audit_event

router = APIRouter(tags=["Evidence"], dependencies=[Depends(get_current_user)])


@router.get("/evidence", response_model=PaginatedResponse[EvidenceOut])
def list_evidence(
    search: str | None = None,
    evidence_type: str | None = None,
    source: str | None = None,
    incident_id: str | None = None,
    integrity_status: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(Evidence)
    if evidence_type:
        stmt = stmt.where(Evidence.evidence_type == evidence_type)
    if source:
        stmt = stmt.where(Evidence.source == source)
    if incident_id:
        stmt = stmt.where(Evidence.incident_id == incident_id)
    if integrity_status:
        stmt = stmt.where(Evidence.integrity_status == integrity_status.upper())

    rows = list(db.scalars(stmt.order_by(desc(Evidence.collected_at), Evidence.evidence_id.asc())))
    if search:
        q = search.strip().lower()
        rows = [
            r for r in rows
            if q in r.evidence_id.lower()
            or q in r.title.lower()
            or q in r.source.lower()
            or q in r.evidence_type.lower()
            or q in r.incident_id.lower()
        ]
    total = len(rows)
    sliced = rows[(page - 1) * page_size : page * page_size]
    return PaginatedResponse(
        items=[EvidenceOut.model_validate(r) for r in sliced],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/evidence/{evidence_id}")
def get_evidence_detail(evidence_id: str, db: Session = Depends(get_db)):
    ev = db.scalar(select(Evidence).where(Evidence.evidence_id == evidence_id))
    if not ev:
        raise HTTPException(status_code=404, detail=f"Evidence {evidence_id} not found.")

    try:
        raw_bytes = read_evidence_bytes(ev.content_reference)
        preview = format_evidence_preview(raw_bytes)
    except (FileNotFoundError, PermissionError, ValueError):
        preview = "Evidence content unavailable in storage."

    rel_events = list(
        db.scalars(select(TimelineEvent.event_id).where(TimelineEvent.evidence_id == evidence_id))
    )
    rel_nodes = list(
        db.scalars(
            select(GraphNode.node_id).where(
                GraphNode.incident_id == ev.incident_id,
                GraphNode.node_id == evidence_id,
            )
        )
    )

    record_audit_event(
        db,
        actor="investigator",
        action="VIEW_EVIDENCE",
        target_type="evidence",
        target_id=evidence_id,
        result="SUCCESS",
        metadata={"incident_id": ev.incident_id},
    )
    db.add(
        EvidenceAccessHistory(
            evidence_id=ev.evidence_id,
            incident_id=ev.incident_id,
            actor="investigator",
            action="VIEW_EVIDENCE",
            original_hash=ev.sha256_hash,
            current_hash=ev.sha256_hash,
            details="Evidence metadata and preview inspected.",
        )
    )
    db.commit()

    payload = EvidenceOut.model_validate(ev).model_dump()
    payload["content_preview"] = preview
    payload["related_timeline_events"] = rel_events
    payload["related_graph_nodes"] = rel_nodes
    return payload


@router.get("/evidence/{evidence_id}/raw")
def get_evidence_raw(evidence_id: str, db: Session = Depends(get_db)):
    ev = db.scalar(select(Evidence).where(Evidence.evidence_id == evidence_id))
    if not ev:
        raise HTTPException(status_code=404, detail=f"Evidence {evidence_id} not found.")

    try:
        raw_bytes = read_evidence_bytes(ev.content_reference)
    except PermissionError as exc:
        record_audit_event(
            db,
            actor="investigator",
            action="READ_RAW_EVIDENCE",
            target_type="evidence",
            target_id=evidence_id,
            result="DENIED",
            metadata={"reason": "path_traversal_blocked"},
        )
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail="Stored evidence file is missing.") from exc

    record_audit_event(
        db,
        actor="investigator",
        action="READ_RAW_EVIDENCE",
        target_type="evidence",
        target_id=evidence_id,
        result="SUCCESS",
        metadata={"byte_length": len(raw_bytes)},
    )
    return PlainTextResponse(
        content=raw_bytes.decode("utf-8", errors="replace"),
        headers={"X-Content-Type-Options": "nosniff"},
    )


@router.get("/evidence/{evidence_id}/custody")
def get_evidence_custody(evidence_id: str, db: Session = Depends(get_db)):
    ev = db.scalar(select(Evidence).where(Evidence.evidence_id == evidence_id))
    if not ev:
        raise HTTPException(status_code=404, detail=f"Evidence {evidence_id} not found.")

    checks = list(
        db.scalars(
            select(IntegrityCheck)
            .where(IntegrityCheck.evidence_id == evidence_id)
            .order_by(IntegrityCheck.checked_at.asc())
        )
    )
    access_rows = list(
        db.scalars(
            select(EvidenceAccessHistory)
            .where(EvidenceAccessHistory.evidence_id == evidence_id)
            .order_by(EvidenceAccessHistory.timestamp.asc())
        )
    )
    latest_hash = checks[-1].calculated_hash if checks else None
    version_changed = bool(latest_hash and latest_hash.lower() != ev.sha256_hash.lower())

    return {
        "evidence_id": ev.evidence_id,
        "incident_id": ev.incident_id,
        "source": ev.source,
        "collected_at": ev.collected_at.isoformat(),
        "collector_id": ev.collector_id,
        "original_hash": ev.sha256_hash,
        "current_hash": latest_hash,
        "integrity_status": ev.integrity_status,
        "version_changed": version_changed,
        "verification_history": [
            {
                "result": c.result,
                "expected_hash": c.expected_hash,
                "calculated_hash": c.calculated_hash,
                "checked_at": c.checked_at.isoformat(),
                "checked_by": c.checked_by,
                "details": c.details,
            }
            for c in checks
        ],
        "access_history": [
            {
                "actor": a.actor,
                "action": a.action,
                "original_hash": a.original_hash,
                "current_hash": a.current_hash,
                "details": a.details,
                "timestamp": a.timestamp.isoformat(),
            }
            for a in access_rows
        ],
    }


@router.post("/evidence/{evidence_id}/verify")
def verify_evidence(
    evidence_id: str,
    user: User = Depends(require_role("Investigator", "Administrator")),
    db: Session = Depends(get_db),
):
    ev = db.scalar(select(Evidence).where(Evidence.evidence_id == evidence_id))
    if not ev:
        raise HTTPException(status_code=404, detail=f"Evidence {evidence_id} not found.")
    return verify_single_evidence(db, ev, checked_by=user.username)
