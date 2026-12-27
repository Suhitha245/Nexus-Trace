from __future__ import annotations

import json

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, require_role
from app.config import get_settings
from app.database.session import get_db
from app.engines.report_engine import generate_forensic_report
from app.models.entities import Incident, Report, User
from app.security.safety import record_audit_event, resolve_safe_path

router = APIRouter(tags=["Forensic Reports"], dependencies=[Depends(get_current_user)])


@router.post("/incidents/{incident_id}/reports")
def create_report(
    incident_id: str,
    user: User = Depends(require_role("Investigator", "Administrator")),
    db: Session = Depends(get_db),
):
    if not db.scalar(select(Incident.id).where(Incident.incident_id == incident_id)):
        raise HTTPException(status_code=404, detail=f"Incident {incident_id} not found.")
    return generate_forensic_report(db, incident_id, created_by=user.username)


@router.get("/reports")
def list_reports(db: Session = Depends(get_db)):
    rows = list(db.scalars(select(Report).order_by(desc(Report.created_at))))
    return {
        "items": [
            {
                "report_id": r.report_id,
                "incident_id": r.incident_id,
                "sha256_hash": r.sha256_hash,
                "created_by": r.created_by,
                "created_at": r.created_at.isoformat(),
            }
            for r in rows
        ]
    }


@router.get("/reports/{report_id}")
def get_report(report_id: str, db: Session = Depends(get_db)):
    r = db.scalar(select(Report).where(Report.report_id == report_id))
    if not r:
        raise HTTPException(status_code=404, detail=f"Report {report_id} not found.")
    return {
        "report_id": r.report_id,
        "incident_id": r.incident_id,
        "sha256_hash": r.sha256_hash,
        "created_by": r.created_by,
        "created_at": r.created_at.isoformat(),
        "content": r.summary_snapshot,
    }


@router.get("/reports/{report_id}/download")
def download_report(report_id: str, db: Session = Depends(get_db)):
    r = db.scalar(select(Report).where(Report.report_id == report_id))
    if not r:
        raise HTTPException(status_code=404, detail=f"Report {report_id} not found.")

    try:
        path = resolve_safe_path(get_settings().report_root, r.file_reference)
        pdf_bytes = path.read_bytes()
    except (FileNotFoundError, PermissionError, OSError) as exc:
        raise HTTPException(status_code=404, detail="Generated PDF file is unavailable.") from exc

    record_audit_event(
        db,
        actor="investigator",
        action="DOWNLOAD_REPORT",
        target_type="report",
        target_id=report_id,
        result="SUCCESS",
        metadata={"incident_id": r.incident_id, "bytes": len(pdf_bytes)},
    )

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{report_id}.pdf"',
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.get("/reports/{report_id}/approval-package")
def download_approval_package(report_id: str, db: Session = Depends(get_db)):
    r = db.scalar(select(Report).where(Report.report_id == report_id))
    if not r:
        raise HTTPException(status_code=404, detail=f"Report {report_id} not found.")

    snap = r.summary_snapshot or {}
    package = {
        "package_type": "NEXUS-TRACE_FORENSIC_APPROVAL_PACKAGE",
        "report_id": r.report_id,
        "incident_id": r.incident_id,
        "investigator_identity": r.created_by,
        "generated_at": r.created_at.isoformat(),
        "report_pdf_sha256": r.sha256_hash,
        "incident": snap.get("incident"),
        "executive_summary": snap.get("executive_summary"),
        "evidence_manifest": snap.get("evidence", []),
        "integrity_summary": snap.get("integrity_summary", {}),
        "timeline": snap.get("timeline", []),
        "hypotheses": snap.get("hypotheses", []),
        "challenges": snap.get("challenges", []),
        "verdict": snap.get("verdict", {}),
        "passport_verification_reference": snap.get("passport_reference"),
        "audit_trail": snap.get("audit_trail", []),
    }
    record_audit_event(
        db,
        actor="investigator",
        action="DOWNLOAD_APPROVAL_PACKAGE",
        target_type="report",
        target_id=report_id,
        result="SUCCESS",
        metadata={"incident_id": r.incident_id},
    )
    return Response(
        content=json.dumps(package, indent=2),
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="{report_id}-approval-package.json"'},
    )
