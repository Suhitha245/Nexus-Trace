from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.engines.relationship_engine import get_incident_graph
from app.engines.timeline_engine import get_incident_timeline
from app.models.entities import Incident

router = APIRouter(tags=["Timeline & Relationships"])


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
