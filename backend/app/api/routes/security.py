from fastapi import APIRouter, Depends, Query
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from app.api.dependencies import require_role
from app.config import get_settings
from app.database.session import get_db
from app.engines.integrity_engine import summarize_integrity
from app.models.entities import AuditLog, IntegrityCheck, User
from app.schemas.common import AuditLogOut, PaginatedResponse
from app.security.safety import APPROVED_CONNECTOR_ALLOWLIST

router = APIRouter(tags=["Security & Audit"])


@router.get(
    "/audit-logs",
    response_model=PaginatedResponse[AuditLogOut],
    dependencies=[Depends(require_role("Administrator"))],
)
def list_audit_logs(
    actor: str | None = None,
    action: str | None = None,
    target_type: str | None = None,
    result: str | None = None,
    search: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(30, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(AuditLog)
    if actor:
        stmt = stmt.where(AuditLog.actor == actor)
    if action:
        stmt = stmt.where(AuditLog.action == action)
    if target_type:
        stmt = stmt.where(AuditLog.target_type == target_type)
    if result:
        stmt = stmt.where(AuditLog.result == result.upper())

    rows = list(db.scalars(stmt.order_by(desc(AuditLog.timestamp), desc(AuditLog.id))))
    if search:
        q = search.strip().lower()
        rows = [
            r for r in rows
            if q in r.action.lower() or q in r.actor.lower() or q in r.target_id.lower()
        ]
    total = len(rows)
    sliced = rows[(page - 1) * page_size : page * page_size]
    return PaginatedResponse(
        items=[AuditLogOut.model_validate(r) for r in sliced],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/integrity/history",
    dependencies=[Depends(require_role("Investigator", "Administrator"))],
)
def list_integrity_history(
    evidence_id: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(30, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(IntegrityCheck)
    if evidence_id:
        stmt = stmt.where(IntegrityCheck.evidence_id == evidence_id)
    rows = list(db.scalars(stmt.order_by(desc(IntegrityCheck.checked_at), desc(IntegrityCheck.id))))
    total = len(rows)
    sliced = rows[(page - 1) * page_size : page * page_size]
    return {
        "items": [
            {
                "id": r.id,
                "evidence_id": r.evidence_id,
                "expected_hash": r.expected_hash,
                "calculated_hash": r.calculated_hash,
                "result": r.result,
                "checked_at": r.checked_at.isoformat(),
                "checked_by": r.checked_by,
                "details": r.details,
            }
            for r in sliced
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get(
    "/security/status",
    dependencies=[Depends(require_role("Administrator"))],
)
def get_security_status(db: Session = Depends(get_db)):
    settings = get_settings()
    denied_count = db.scalar(
        select(func.count(AuditLog.id)).where(AuditLog.result.in_(["DENIED", "MISMATCH", "FAILED"]))
    ) or 0
    return {
        "read_only_enforced": True,
        "environment_mode": "DEMO ENVIRONMENT" if settings.demo_mode else "LIVE MONITORING",
        "query_policy": "Approved read-only query allowlist (destructive SQL blocked)",
        "storage_policy": "Sandboxed relative keys + strict path traversal blocking",
        "approved_connectors": APPROVED_CONNECTOR_ALLOWLIST,
        "integrity_summary": summarize_integrity(db),
        "security_event_count": denied_count,
    }
