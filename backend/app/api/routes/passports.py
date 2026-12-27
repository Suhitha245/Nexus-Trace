from __future__ import annotations

import json
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from pydantic import BaseModel
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, require_role
from app.database.session import get_db
from app.engines.passport_engine import (
    build_passport_package,
    generate_trust_passport,
    render_passport_pdf,
    verify_passport_package,
)
from app.models.entities import Incident, InvestigationPassport, User

router = APIRouter(tags=["Forensic Trust Passports"], dependencies=[Depends(get_current_user)])


class VerifyPassportRequest(BaseModel):
    passport_id: str | None = None
    package: dict[str, Any] | None = None


@router.post("/incidents/{incident_id}/passports")
def create_passport(
    incident_id: str,
    user: User = Depends(require_role("Investigator", "Administrator")),
    db: Session = Depends(get_db),
):
    if not db.scalar(select(Incident.id).where(Incident.incident_id == incident_id)):
        raise HTTPException(status_code=404, detail=f"Incident {incident_id} not found.")
    return generate_trust_passport(db, incident_id, investigator_username=user.username)


@router.get("/passports")
def list_passports(incident_id: str | None = None, db: Session = Depends(get_db)):
    stmt = select(InvestigationPassport)
    if incident_id:
        stmt = stmt.where(InvestigationPassport.incident_id == incident_id)
    rows = list(db.scalars(stmt.order_by(desc(InvestigationPassport.created_at))))
    return {
        "items": [
            {
                "passport_id": r.passport_id,
                "incident_id": r.incident_id,
                "investigator_username": r.investigator_username,
                "manifest_sha256": r.manifest_sha256,
                "signed": bool(r.signatures),
                "report_id": r.report_id,
                "created_at": r.created_at.isoformat(),
            }
            for r in rows
        ]
    }


@router.get("/passports/{passport_id}")
def get_passport(passport_id: str, db: Session = Depends(get_db)):
    row = db.scalar(select(InvestigationPassport).where(InvestigationPassport.passport_id == passport_id))
    if not row:
        raise HTTPException(status_code=404, detail=f"Passport {passport_id} not found.")
    pkg = build_passport_package(row)
    verification = verify_passport_package(db, pkg, record_audit=False)
    return {**pkg, "verification": verification}


@router.get("/passports/{passport_id}/download")
def download_passport(
    passport_id: str,
    format: str = Query("json", pattern="^(json|pdf|manifest|trace|verification)$"),
    db: Session = Depends(get_db),
):
    row = db.scalar(select(InvestigationPassport).where(InvestigationPassport.passport_id == passport_id))
    if not row:
        raise HTTPException(status_code=404, detail=f"Passport {passport_id} not found.")
    pkg = build_passport_package(row)

    if format == "pdf":
        pdf = render_passport_pdf(pkg)
        return Response(
            content=pdf,
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{passport_id}.pdf"'},
        )
    if format == "manifest":
        body = pkg["manifest"].get("evidence_manifest", [])
        return Response(
            content=json.dumps(body, indent=2),
            media_type="application/json",
            headers={"Content-Disposition": f'attachment; filename="{passport_id}-evidence-manifest.json"'},
        )
    if format == "trace":
        body = pkg["manifest"].get("reasoning_trace", [])
        return Response(
            content=json.dumps(body, indent=2),
            media_type="application/json",
            headers={"Content-Disposition": f'attachment; filename="{passport_id}-reasoning-trace.json"'},
        )
    if format == "verification":
        body = verify_passport_package(db, pkg, record_audit=False)
        return Response(
            content=json.dumps(body, indent=2),
            media_type="application/json",
            headers={"Content-Disposition": f'attachment; filename="{passport_id}-verification.json"'},
        )
    return Response(
        content=json.dumps(pkg, indent=2),
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="{passport_id}.json"'},
    )


@router.post("/passports/verify")
def verify_passport(
    payload: VerifyPassportRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    pkg = payload.package
    if not pkg and payload.passport_id:
        row = db.scalar(select(InvestigationPassport).where(InvestigationPassport.passport_id == payload.passport_id))
        if not row:
            raise HTTPException(status_code=404, detail=f"Passport {payload.passport_id} not found.")
        pkg = build_passport_package(row)
    if not pkg:
        raise HTTPException(status_code=400, detail="Provide either 'passport_id' or 'package' JSON to verify.")
    return verify_passport_package(db, pkg, actor=user.username, record_audit=True)
