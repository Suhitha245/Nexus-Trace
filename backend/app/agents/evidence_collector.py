from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.engines.evidence_engine import read_evidence_bytes
from app.models.entities import Evidence


def run_evidence_collector_agent(db: Session, incident_id: str) -> tuple[list[dict], dict, str]:
    """Agent 2: Read-only collection of evidence metadata and sandboxed payload text."""
    rows = list(
        db.scalars(
            select(Evidence)
            .where(Evidence.incident_id == incident_id)
            .order_by(Evidence.evidence_id.asc())
        )
    )
    items: list[dict] = []
    missing_files = 0
    for row in rows:
        try:
            raw_text = read_evidence_bytes(row.content_reference).decode("utf-8", errors="replace")
        except (FileNotFoundError, PermissionError, OSError, ValueError):
            raw_text = ""
            missing_files += 1
        items.append(
            {
                "evidence_id": row.evidence_id,
                "incident_id": row.incident_id,
                "title": row.title,
                "source": row.source,
                "evidence_type": row.evidence_type,
                "event_timestamp": row.event_timestamp.isoformat() if row.event_timestamp else None,
                "original_timezone": row.original_timezone,
                "collected_at": row.collected_at.isoformat() if row.collected_at else None,
                "sha256_hash": row.sha256_hash,
                "integrity_status": row.integrity_status,
                "is_demo": row.is_demo,
                "raw_content": raw_text,
            }
        )
    summary = {
        "collected_count": len(items),
        "missing_file_count": missing_files,
        "evidence_ids": [i["evidence_id"] for i in items],
    }
    return items, summary, "DETERMINISTIC"
