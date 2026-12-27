from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.engines.evidence_engine import read_evidence_bytes
from app.models.entities import Evidence, EvidenceAccessHistory, IntegrityCheck
from app.security.safety import (
    compute_sha256_bytes,
    record_audit_event,
    verify_sha256_digest,
)


def verify_single_evidence(
    db: Session,
    evidence: Evidence,
    *,
    checked_by: str = "agent-integrity-v1",
) -> dict[str, Any]:
    """
    Deterministically recalculate SHA-256 over the exact stored evidence bytes
    and compare against the stored digest using constant-time comparison.
    Never returns VERIFIED unless an actual hash comparison succeeds.
    """
    now = datetime.now(timezone.utc)
    expected = evidence.sha256_hash
    calculated: str | None = None
    result = "ERROR"
    details = ""
    audit_result = "FAILED"

    try:
        raw_bytes = read_evidence_bytes(evidence.content_reference)
        calculated = compute_sha256_bytes(raw_bytes)
        if verify_sha256_digest(expected, calculated):
            result = "VERIFIED"
            audit_result = "SUCCESS"
            details = (
                "SHA-256 digest matches stored record. "
                "Note: proves byte consistency only, not independent source authenticity."
            )
        else:
            result = "MISMATCH"
            audit_result = "MISMATCH"
            details = "Calculated SHA-256 differs from stored digest — possible tampering or corruption."
    except PermissionError as exc:
        result = "ERROR"
        audit_result = "DENIED"
        details = f"Storage boundary check blocked verification: {exc}"
    except FileNotFoundError:
        result = "ERROR"
        audit_result = "FAILED"
        details = "Stored evidence file is missing; cannot verify integrity."
    except OSError as exc:
        result = "ERROR"
        audit_result = "FAILED"
        details = f"Read failure during integrity check: {exc}"

    evidence.integrity_status = result
    check_row = IntegrityCheck(
        evidence_id=evidence.evidence_id,
        expected_hash=expected,
        calculated_hash=calculated,
        result=result,
        checked_at=now,
        checked_by=checked_by,
        details=details,
    )
    db.add(check_row)
    db.add(
        EvidenceAccessHistory(
            evidence_id=evidence.evidence_id,
            incident_id=evidence.incident_id,
            actor=checked_by,
            action=f"INTEGRITY_CHECK_{result}",
            original_hash=expected,
            current_hash=calculated,
            details=details,
            timestamp=now,
        )
    )
    db.commit()
    db.refresh(check_row)

    record_audit_event(
        db,
        actor=checked_by,
        action="VERIFY_EVIDENCE_INTEGRITY",
        target_type="evidence",
        target_id=evidence.evidence_id,
        result=audit_result,
        metadata={
            "incident_id": evidence.incident_id,
            "integrity_result": result,
        },
    )

    return {
        "evidence_id": evidence.evidence_id,
        "incident_id": evidence.incident_id,
        "algorithm": "SHA-256",
        "expected_hash": expected,
        "calculated_hash": calculated,
        "result": result,
        "checked_at": now.isoformat(),
        "checked_by": checked_by,
        "details": details,
    }


def verify_incident_evidence(
    db: Session,
    incident_id: str,
    *,
    checked_by: str = "agent-integrity-v1",
) -> list[dict[str, Any]]:
    records = list(
        db.scalars(
            select(Evidence)
            .where(Evidence.incident_id == incident_id)
            .order_by(Evidence.evidence_id.asc())
        )
    )
    return [verify_single_evidence(db, ev, checked_by=checked_by) for ev in records]


def summarize_integrity(db: Session, incident_id: str | None = None) -> dict[str, int]:
    stmt = select(Evidence)
    if incident_id:
        stmt = stmt.where(Evidence.incident_id == incident_id)
    rows = list(db.scalars(stmt))
    return {
        "total": len(rows),
        "verified": sum(1 for r in rows if r.integrity_status == "VERIFIED"),
        "pending": sum(1 for r in rows if r.integrity_status == "PENDING"),
        "mismatched": sum(1 for r in rows if r.integrity_status == "MISMATCH"),
        "error": sum(1 for r in rows if r.integrity_status == "ERROR"),
    }
