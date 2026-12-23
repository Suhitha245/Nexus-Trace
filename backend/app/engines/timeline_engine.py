from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models.entities import Evidence, TimelineEvent


def _to_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def rebuild_incident_timeline(db: Session, incident_id: str) -> dict[str, Any]:
    """
    Deterministically reconstruct chronological timeline from stored evidence records.
    Preserves original timezone info, normalizes to UTC, flags clock skew risks,
    and isolates missing timestamps without fabricating sequence.
    """
    evidence_rows = list(
        db.scalars(
            select(Evidence)
            .where(Evidence.incident_id == incident_id)
            .order_by(Evidence.evidence_id.asc())
        )
    )

    db.execute(delete(TimelineEvent).where(TimelineEvent.incident_id == incident_id))
    db.flush()

    placed_rows: list[TimelineEvent] = []
    missing_rows: list[TimelineEvent] = []

    for idx, ev in enumerate(evidence_rows, start=1):
        ts_utc = _to_utc(ev.event_timestamp)
        collected_utc = _to_utc(ev.collected_at)
        skew_warning = False
        quality = "MISSING"

        if ts_utc is not None:
            quality = "EXACT_SIMULATED" if ev.is_demo else "EXACT"
            if collected_utc is not None and ts_utc > collected_utc:
                skew_warning = True
                quality = "CLOCK_SKEW_SUSPECTED"
        else:
            quality = "MISSING"

        evt_id = f"EVT-{incident_id}-{idx:03d}"
        meta = {
            "original_timezone": ev.original_timezone or "UNKNOWN",
            "quality": quality,
            "clock_skew_warning": skew_warning,
            "is_demo": ev.is_demo,
            "non_causal_note": "Temporal ordering does not independently prove causation.",
        }
        row = TimelineEvent(
            event_id=evt_id,
            incident_id=incident_id,
            evidence_id=ev.evidence_id,
            source=ev.source,
            event_category=ev.evidence_type,
            description=f"{ev.title} captured from {ev.source}.",
            timestamp=ts_utc,
            timestamp_metadata=meta,
        )
        db.add(row)
        if ts_utc is not None:
            placed_rows.append(row)
        else:
            missing_rows.append(row)

    db.commit()

    placed_rows.sort(key=lambda r: (r.timestamp, r.event_id))
    return {
        "incident_id": incident_id,
        "events": [_serialize_event(r) for r in placed_rows],
        "missing_timestamp_events": [_serialize_event(r) for r in missing_rows],
        "clock_skew_count": sum(1 for r in placed_rows if r.timestamp_metadata.get("clock_skew_warning")),
    }


def get_incident_timeline(
    db: Session,
    incident_id: str,
    *,
    service: str | None = None,
    event_category: str | None = None,
    start_time: str | None = None,
    end_time: str | None = None,
) -> dict[str, Any]:
    rows = list(db.scalars(select(TimelineEvent).where(TimelineEvent.incident_id == incident_id)))
    if not rows:
        return rebuild_incident_timeline(db, incident_id)

    def _matches(r: TimelineEvent) -> bool:
        if service and r.source != service:
            return False
        if event_category and r.event_category != event_category:
            return False
        if r.timestamp is not None:
            ts_iso = _to_utc(r.timestamp).isoformat()
            if start_time and ts_iso < start_time:
                return False
            if end_time and ts_iso > end_time:
                return False
        return True

    placed = [r for r in rows if r.timestamp is not None and _matches(r)]
    placed.sort(key=lambda r: (_to_utc(r.timestamp), r.event_id))
    missing = [r for r in rows if r.timestamp is None and _matches(r)]

    return {
        "incident_id": incident_id,
        "events": [_serialize_event(r) for r in placed],
        "missing_timestamp_events": [_serialize_event(r) for r in missing],
        "clock_skew_count": sum(1 for r in placed if r.timestamp_metadata.get("clock_skew_warning")),
    }


def _serialize_event(row: TimelineEvent) -> dict[str, Any]:
    return {
        "event_id": row.event_id,
        "incident_id": row.incident_id,
        "evidence_id": row.evidence_id,
        "source": row.source,
        "event_category": row.event_category,
        "description": row.description,
        "timestamp": _to_utc(row.timestamp).isoformat() if row.timestamp else None,
        "timestamp_metadata": row.timestamp_metadata,
    }
