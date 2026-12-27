from __future__ import annotations

import hashlib
import hmac
import io
import json
import uuid
from datetime import datetime, timezone
from typing import Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.engines.evidence_engine import read_evidence_bytes
from app.models.entities import (
    AgentExecution,
    AuditLog,
    Challenge,
    Evidence,
    Hypothesis,
    Incident,
    IntegrityCheck,
    InvestigationPassport,
    PassportSignature,
    ReasoningTraceEvent,
    Report,
    Verdict,
)
from app.security.safety import compute_sha256_bytes, record_audit_event, verify_sha256_digest


def canonical_json_bytes(payload: dict[str, Any]) -> bytes:
    """Produce deterministic canonical JSON bytes for cryptographic hashing and signing."""
    return json.dumps(payload, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def _sign_manifest(manifest_bytes: bytes) -> dict[str, str] | None:
    settings = get_settings()
    key = (settings.passport_signing_key or "").strip()
    if not key:
        return None
    sig = hmac.new(key.encode("utf-8"), manifest_bytes, hashlib.sha256).hexdigest()
    return {
        "algorithm": "HMAC-SHA256",
        "key_id": settings.passport_key_id,
        "signature_hex": sig,
    }


def generate_trust_passport(
    db: Session,
    incident_id: str,
    *,
    investigator_username: str,
) -> dict[str, Any]:
    incident = db.scalar(select(Incident).where(Incident.incident_id == incident_id))
    if not incident:
        raise ValueError(f"Incident {incident_id} not found.")

    evidence_rows = list(
        db.scalars(
            select(Evidence).where(Evidence.incident_id == incident_id).order_by(Evidence.evidence_id.asc())
        )
    )
    ev_ids = [e.evidence_id for e in evidence_rows]

    integrity_rows = (
        list(
            db.scalars(
                select(IntegrityCheck)
                .where(IntegrityCheck.evidence_id.in_(ev_ids))
                .order_by(IntegrityCheck.checked_at.asc())
            )
        )
        if ev_ids
        else []
    )
    access_rows = list(
        db.scalars(
            select(AuditLog)
            .where(
                (AuditLog.target_id == incident_id) | (AuditLog.target_id.in_(ev_ids) if ev_ids else False)
            )
            .order_by(AuditLog.timestamp.asc())
            .limit(100)
        )
    )
    agent_rows = list(
        db.scalars(
            select(AgentExecution)
            .where(AgentExecution.incident_id == incident_id)
            .order_by(desc(AgentExecution.id))
            .limit(8)
        )
    )
    agent_rows.sort(key=lambda r: r.step_order)
    trace_rows = list(
        db.scalars(
            select(ReasoningTraceEvent)
            .where(ReasoningTraceEvent.incident_id == incident_id)
            .order_by(ReasoningTraceEvent.step_order.asc(), ReasoningTraceEvent.id.asc())
        )
    )
    hyp_rows = list(
        db.scalars(
            select(Hypothesis)
            .where(Hypothesis.incident_id == incident_id)
            .order_by(desc(Hypothesis.support_score))
        )
    )
    hyp_ids = [h.hypothesis_id for h in hyp_rows]
    chal_rows = (
        list(
            db.scalars(
                select(Challenge).where(Challenge.hypothesis_id.in_(hyp_ids)).order_by(desc(Challenge.created_at))
            )
        )
        if hyp_ids
        else []
    )
    verdict_row = db.scalar(
        select(Verdict).where(Verdict.incident_id == incident_id).order_by(desc(Verdict.created_at)).limit(1)
    )
    latest_report = db.scalar(
        select(Report).where(Report.incident_id == incident_id).order_by(desc(Report.created_at)).limit(1)
    )

    now = datetime.now(timezone.utc)
    passport_id = f"PSP-{uuid.uuid4().hex[:10].upper()}"
    settings = get_settings()

    reasoning_modes = sorted({r.reasoning_mode for r in agent_rows if r.reasoning_mode})
    model_info = {
        "gemini_model": settings.gemini_model if settings.gemini_configured else None,
        "reasoning_modes_used": reasoning_modes or ["DETERMINISTIC"],
    }

    manifest = {
        "passport_version": "1.0",
        "passport_id": passport_id,
        "generated_at": now.isoformat(),
        "incident": {
            "incident_id": incident.incident_id,
            "title": incident.title,
            "description": incident.description,
            "severity": incident.severity,
            "status": incident.status,
            "is_demo": incident.is_demo,
            "detected_at": incident.detected_at.isoformat(),
        },
        "investigator_identity": investigator_username,
        "ai_model_info": model_info,
        "report_reference": latest_report.report_id if latest_report else None,
        "evidence_ids": ev_ids,
        "evidence_manifest": [
            {
                "evidence_id": e.evidence_id,
                "title": e.title,
                "source": e.source,
                "evidence_type": e.evidence_type,
                "collected_at": e.collected_at.isoformat() if e.collected_at else None,
                "collector_id": e.collector_id,
                "sha256_hash": e.sha256_hash,
                "integrity_status": e.integrity_status,
                "provenance_metadata": e.provenance_metadata,
            }
            for e in evidence_rows
        ],
        "integrity_checks": [
            {
                "evidence_id": c.evidence_id,
                "expected_hash": c.expected_hash,
                "calculated_hash": c.calculated_hash,
                "result": c.result,
                "checked_at": c.checked_at.isoformat(),
                "checked_by": c.checked_by,
            }
            for c in integrity_rows
        ],
        "collection_and_access_history": [
            {
                "event_id": f"AUD-{a.id:05d}",
                "actor": a.actor,
                "action": a.action,
                "target": f"{a.target_type}:{a.target_id}",
                "result": a.result,
                "timestamp": a.timestamp.isoformat(),
            }
            for a in access_rows
        ],
        "agent_executions": [
            {
                "step": r.step_order,
                "agent_name": r.agent_name,
                "status": r.execution_status,
                "reasoning_mode": r.reasoning_mode,
                "duration_ms": r.duration_ms,
                "started_at": r.started_at.isoformat() if r.started_at else None,
                "completed_at": r.completed_at.isoformat() if r.completed_at else None,
            }
            for r in agent_rows
        ],
        "reasoning_trace": [
            {
                "trace_id": t.trace_id,
                "step_order": t.step_order,
                "stage_type": t.stage_type,
                "agent_name": t.agent_name,
                "summary": t.summary,
                "evidence_refs": t.evidence_refs,
            }
            for t in trace_rows
        ],
        "hypotheses": [
            {
                "hypothesis_id": h.hypothesis_id,
                "title": h.title,
                "explanation": h.explanation,
                "supporting_evidence": h.supporting_evidence,
                "contradictory_evidence": h.contradictory_evidence,
                "missing_evidence": h.missing_evidence,
                "support_score": h.support_score,
                "limitations": h.limitations,
            }
            for h in hyp_rows
        ],
        "challenger_findings": [
            {
                "hypothesis_id": c.hypothesis_id,
                "challenger_result": c.challenger_result,
                "findings": c.findings,
                "contradictory_evidence": c.contradictory_evidence,
                "missing_evidence": c.missing_evidence,
            }
            for c in chal_rows
        ],
        "verdict": (
            {
                "outcome": verdict_row.outcome,
                "leading_hypothesis_id": verdict_row.leading_hypothesis_id,
                "summary": verdict_row.summary,
                "supporting_evidence": verdict_row.supporting_evidence,
                "contradictory_evidence": verdict_row.contradictory_evidence,
                "limitations": verdict_row.limitations,
            }
            if verdict_row
            else None
        ),
        "known_limitations": (
            verdict_row.limitations
            if verdict_row
            else ["Investigation not yet completed; verdict pending."]
        ),
    }

    canon_bytes = canonical_json_bytes(manifest)
    manifest_digest = compute_sha256_bytes(canon_bytes)
    sig_info = _sign_manifest(canon_bytes)

    passport_row = InvestigationPassport(
        passport_id=passport_id,
        incident_id=incident_id,
        execution_id=verdict_row.execution_id if verdict_row else None,
        investigator_username=investigator_username,
        manifest_json=manifest,
        manifest_sha256=manifest_digest,
        report_id=latest_report.report_id if latest_report else None,
        created_at=now,
    )
    db.add(passport_row)
    db.flush()

    if sig_info:
        db.add(
            PassportSignature(
                passport_id=passport_id,
                algorithm=sig_info["algorithm"],
                key_id=sig_info["key_id"],
                signature_hex=sig_info["signature_hex"],
                signed_at=now,
            )
        )
    db.commit()
    db.refresh(passport_row)

    record_audit_event(
        db,
        actor=investigator_username,
        action="GENERATE_PASSPORT",
        target_type="passport",
        target_id=passport_id,
        result="SUCCESS",
        metadata={"incident_id": incident_id, "signed": bool(sig_info)},
    )

    package = build_passport_package(passport_row, sig_info)
    verification = verify_passport_package(db, package, actor=investigator_username, record_audit=False)
    return {**package, "verification": verification}


def build_passport_package(
    row: InvestigationPassport,
    sig_override: dict[str, str] | None = None,
) -> dict[str, Any]:
    sig_info = sig_override
    if sig_info is None and row.signatures:
        latest_sig = row.signatures[-1]
        sig_info = {
            "algorithm": latest_sig.algorithm,
            "key_id": latest_sig.key_id,
            "signature_hex": latest_sig.signature_hex,
        }
    return {
        "passport_id": row.passport_id,
        "incident_id": row.incident_id,
        "investigator_username": row.investigator_username,
        "manifest_sha256": row.manifest_sha256,
        "signature": sig_info,
        "report_id": row.report_id,
        "created_at": row.created_at.isoformat(),
        "manifest": row.manifest_json,
    }


def verify_passport_package(
    db: Session,
    package: dict[str, Any],
    *,
    actor: str = "reviewer",
    record_audit: bool = True,
) -> dict[str, Any]:
    manifest = package.get("manifest")
    claimed_digest = (package.get("manifest_sha256") or "").strip().lower()
    passport_id = package.get("passport_id") or (manifest or {}).get("passport_id") or "UPLOADED"
    issues: list[str] = []

    # 1. Manifest integrity
    if not isinstance(manifest, dict) or not claimed_digest:
        manifest_integrity = "INVALID"
        calculated_digest = None
        issues.append("Passport package is missing 'manifest' object or 'manifest_sha256' digest.")
    else:
        canon = canonical_json_bytes(manifest)
        calculated_digest = compute_sha256_bytes(canon)
        if verify_sha256_digest(claimed_digest, calculated_digest):
            manifest_integrity = "VERIFIED"
        else:
            manifest_integrity = "MISMATCH"
            issues.append("Canonical manifest SHA-256 does not match 'manifest_sha256' — manifest was modified.")

    # 2. Signature validity
    sig_block = package.get("signature")
    settings = get_settings()
    if not sig_block or not sig_block.get("signature_hex"):
        signature_validity = "UNSIGNED"
    elif not (settings.passport_signing_key or "").strip():
        signature_validity = "KEY_UNAVAILABLE"
        issues.append("Signature present but PASSPORT_SIGNING_KEY is not configured on this verifier.")
    elif not isinstance(manifest, dict):
        signature_validity = "MISMATCH"
    else:
        expected_sig = hmac.new(
            settings.passport_signing_key.strip().encode("utf-8"),
            canonical_json_bytes(manifest),
            hashlib.sha256,
        ).hexdigest()
        if verify_sha256_digest(sig_block["signature_hex"], expected_sig):
            signature_validity = "VERIFIED"
        else:
            signature_validity = "MISMATCH"
            issues.append("Cryptographic signature verification failed.")

    # 3. Evidence hash consistency & 4. Provenance completeness
    ev_list = (manifest or {}).get("evidence_manifest") if isinstance(manifest, dict) else None
    if not isinstance(ev_list, list) or len(ev_list) == 0:
        evidence_hash_consistency = "MISSING"
        evidence_provenance_completeness = "INCOMPLETE"
        issues.append("No evidence manifest entries found inside passport.")
    else:
        mismatched_ev: list[str] = []
        missing_ev: list[str] = []
        incomplete_prov: list[str] = []

        for item in ev_list:
            eid = item.get("evidence_id", "UNKNOWN")
            if not all(item.get(k) for k in ("source", "collected_at", "collector_id", "sha256_hash")):
                incomplete_prov.append(eid)

            db_ev = db.scalar(select(Evidence).where(Evidence.evidence_id == eid))
            if db_ev:
                if not verify_sha256_digest(item.get("sha256_hash", ""), db_ev.sha256_hash):
                    mismatched_ev.append(eid)
                try:
                    raw = read_evidence_bytes(db_ev.content_reference)
                    if not verify_sha256_digest(item.get("sha256_hash", ""), compute_sha256_bytes(raw)):
                        if eid not in mismatched_ev:
                            mismatched_ev.append(eid)
                except (FileNotFoundError, PermissionError, OSError):
                    missing_ev.append(eid)

        if mismatched_ev:
            evidence_hash_consistency = "MISMATCH"
            issues.append(f"Evidence hash mismatch for: {', '.join(mismatched_ev)}.")
        elif missing_ev:
            evidence_hash_consistency = "MISSING"
            issues.append(f"Stored evidence bytes missing for: {', '.join(missing_ev)}.")
        else:
            evidence_hash_consistency = "VERIFIED"

        if incomplete_prov:
            evidence_provenance_completeness = "INCOMPLETE"
            issues.append(f"Incomplete provenance metadata for: {', '.join(incomplete_prov)}.")
        else:
            evidence_provenance_completeness = "COMPLETE"

    overall_valid = (
        manifest_integrity == "VERIFIED"
        and signature_validity in ("VERIFIED", "UNSIGNED")
        and evidence_hash_consistency == "VERIFIED"
        and evidence_provenance_completeness == "COMPLETE"
    )

    if record_audit:
        record_audit_event(
            db,
            actor=actor,
            action="VERIFY_PASSPORT",
            target_type="passport",
            target_id=str(passport_id),
            result="SUCCESS" if overall_valid else "MISMATCH",
            metadata={
                "manifest_integrity": manifest_integrity,
                "signature_validity": signature_validity,
                "evidence_hash_consistency": evidence_hash_consistency,
            },
        )

    return {
        "passport_id": passport_id,
        "overall_valid": overall_valid,
        "manifest_integrity": manifest_integrity,
        "signature_validity": signature_validity,
        "evidence_hash_consistency": evidence_hash_consistency,
        "evidence_provenance_completeness": evidence_provenance_completeness,
        "claimed_manifest_sha256": claimed_digest,
        "calculated_manifest_sha256": calculated_digest,
        "issues": issues,
        "authenticity_disclaimer": (
            "Cryptographic hashes and signatures verify manifest and byte consistency since creation; "
            "they do not independently prove upstream source authenticity."
        ),
        "verified_at": datetime.now(timezone.utc).isoformat(),
    }


def render_passport_pdf(package: dict[str, Any]) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=0.7 * inch, leftMargin=0.7 * inch, topMargin=0.7 * inch, bottomMargin=0.7 * inch)
    styles = getSampleStyleSheet()
    navy = colors.HexColor("#172438")
    h2 = ParagraphStyle("PPH2", parent=styles["Heading2"], textColor=navy, fontSize=12.5, spaceBefore=10, spaceAfter=5)
    body = ParagraphStyle("PPBody", parent=styles["Normal"], fontSize=9.2, leading=13, spaceAfter=5)
    manifest = package.get("manifest") or {}
    inc = manifest.get("incident") or {}

    story = [
        Paragraph("NEXUS-TRACE Forensic Trust Passport", ParagraphStyle("PPT", parent=styles["Title"], textColor=navy, fontSize=20)),
        Spacer(1, 0.1 * inch),
        Paragraph(f"<b>Passport ID:</b> {package['passport_id']} &nbsp;|&nbsp; <b>Incident:</b> {inc.get('incident_id')} — {inc.get('title')}", body),
        Paragraph(f"<b>Investigator:</b> {package['investigator_username']} &nbsp;|&nbsp; <b>Generated (UTC):</b> {package['created_at']}", body),
        Paragraph(f"<b>Canonical Manifest SHA-256:</b> <font size='8'>{package['manifest_sha256']}</font>", body),
        Paragraph(f"<b>Signature:</b> {package['signature']['algorithm'] + ' (' + package['signature']['key_id'] + ')' if package.get('signature') else 'UNSIGNED (No signing key configured)'}", body),
        Paragraph("Evidence Manifest", h2),
    ]

    ev_rows = [["Evidence ID", "Source", "Type", "Integrity", "SHA-256 (prefix)"]]
    for e in manifest.get("evidence_manifest", []):
        ev_rows.append([e["evidence_id"], e["source"], e["evidence_type"], e["integrity_status"], e["sha256_hash"][:18] + "..."])
    tbl = Table(ev_rows, colWidths=[1.0 * inch, 1.4 * inch, 0.9 * inch, 1.0 * inch, 2.0 * inch])
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), navy),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#e5e7eb")),
        ("FONTSIZE", (0, 0), (-1, -1), 8.2),
    ]))
    story.append(tbl)

    ver = manifest.get("verdict") or {}
    story.append(Paragraph("Forensic Verdict & Limitations", h2))
    story.append(Paragraph(f"<b>Outcome:</b> {ver.get('outcome', 'INCONCLUSIVE')}", body))
    story.append(Paragraph(ver.get("summary", "Investigation not yet completed."), body))
    for lim in manifest.get("known_limitations", []):
        story.append(Paragraph(f"• {lim}", body))

    doc.build(story)
    return buffer.getvalue()
