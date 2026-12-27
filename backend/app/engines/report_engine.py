from __future__ import annotations

import io
import uuid
from datetime import datetime, timezone
from typing import Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.engines.integrity_engine import summarize_integrity
from app.engines.relationship_engine import get_incident_graph
from app.engines.timeline_engine import get_incident_timeline
from app.models.entities import (
    AuditLog,
    Challenge,
    Evidence,
    Hypothesis,
    Incident,
    InvestigationPassport,
    Report,
    Verdict,
)
from app.security.safety import compute_sha256_bytes, record_audit_event, resolve_safe_path


def build_report_content(db: Session, incident_id: str) -> dict[str, Any]:
    incident = db.scalar(select(Incident).where(Incident.incident_id == incident_id))
    if not incident:
        raise ValueError(f"Incident {incident_id} not found.")

    evidence_rows = list(
        db.scalars(
            select(Evidence)
            .where(Evidence.incident_id == incident_id)
            .order_by(Evidence.evidence_id.asc())
        )
    )
    integrity_summary = summarize_integrity(db, incident_id)
    timeline = get_incident_timeline(db, incident_id)
    graph = get_incident_graph(db, incident_id)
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
                select(Challenge)
                .where(Challenge.hypothesis_id.in_(hyp_ids))
                .order_by(desc(Challenge.created_at))
            )
        )
        if hyp_ids
        else []
    )
    verdict_row = db.scalar(
        select(Verdict)
        .where(Verdict.incident_id == incident_id)
        .order_by(desc(Verdict.created_at))
        .limit(1)
    )
    latest_passport = db.scalar(
        select(InvestigationPassport)
        .where(InvestigationPassport.incident_id == incident_id)
        .order_by(desc(InvestigationPassport.created_at))
        .limit(1)
    )
    audit_rows = list(
        db.scalars(
            select(AuditLog)
            .where(AuditLog.target_id == incident_id)
            .order_by(desc(AuditLog.timestamp))
            .limit(25)
        )
    )

    executive_summary = (
        verdict_row.summary
        if verdict_row
        else (
            f"Preliminary forensic inventory compiled for {incident.incident_id} "
            f"({incident.title}). Run the 8-agent investigation to generate hypotheses, "
            "challenger findings, and a final verdict."
        )
    )

    verdict_dict = (
        {
            "outcome": verdict_row.outcome,
            "leading_hypothesis_id": verdict_row.leading_hypothesis_id,
            "summary": verdict_row.summary,
            "supporting_evidence": verdict_row.supporting_evidence,
            "contradictory_evidence": verdict_row.contradictory_evidence,
            "missing_evidence": verdict_row.missing_evidence,
            "support_score": verdict_row.support_score,
            "limitations": verdict_row.limitations,
            "recommendations": verdict_row.recommendations,
        }
        if verdict_row
        else {
            "outcome": "INCONCLUSIVE",
            "leading_hypothesis_id": None,
            "summary": "No completed investigation verdict stored yet.",
            "supporting_evidence": [],
            "contradictory_evidence": [],
            "missing_evidence": ["Completed 8-agent investigation run"],
            "support_score": None,
            "limitations": ["Investigation has not been executed yet."],
            "recommendations": ["Run the 8-agent workflow in Investigation Room."],
        }
    )

    return {
        "executive_summary": executive_summary,
        "incident": {
            "incident_id": incident.incident_id,
            "title": incident.title,
            "description": incident.description,
            "severity": incident.severity,
            "status": incident.status,
            "is_demo": incident.is_demo,
            "detected_at": incident.detected_at.isoformat(),
        },
        "methodology": (
            "NEXUS-TRACE read-only forensic workflow: deterministic anomaly detection, "
            "read-only evidence collection with provenance metadata, Python hashlib SHA-256 "
            "digest comparison, UTC timeline normalization, NetworkX non-causal relationship "
            "mapping, competing root-cause hypothesis generation, independent Challenger critique, "
            "and deterministic safety-gated forensic verdict synthesis."
        ),
        "evidence": [
            {
                "evidence_id": e.evidence_id,
                "title": e.title,
                "source": e.source,
                "evidence_type": e.evidence_type,
                "event_timestamp": e.event_timestamp.isoformat() if e.event_timestamp else None,
                "sha256_hash": e.sha256_hash,
                "integrity_status": e.integrity_status,
                "is_demo": e.is_demo,
            }
            for e in evidence_rows
        ],
        "integrity_summary": integrity_summary,
        "timeline": timeline.get("events", []),
        "missing_timestamp_events": timeline.get("missing_timestamp_events", []),
        "graph_summary": (
            f"NetworkX graph contains {graph['summary']['node_count']} nodes, "
            f"{graph['summary']['edge_count']} edges, and "
            f"{graph['summary']['connected_components']} connected component(s). "
            f"{graph['non_causal_notice']}"
        ),
        "hypotheses": [
            {
                "hypothesis_id": h.hypothesis_id,
                "title": h.title,
                "explanation": h.explanation,
                "support_score": h.support_score,
                "supporting_evidence": h.supporting_evidence,
                "contradictory_evidence": h.contradictory_evidence,
                "missing_evidence": h.missing_evidence,
                "limitations": h.limitations,
            }
            for h in hyp_rows
        ],
        "challenges": [
            {
                "hypothesis_id": c.hypothesis_id,
                "challenger_result": c.challenger_result,
                "challenge_questions": c.challenge_questions,
                "contradictory_evidence": c.contradictory_evidence,
                "missing_evidence": c.missing_evidence,
                "alternative_explanations": c.alternative_explanations,
                "findings": c.findings,
            }
            for c in chal_rows
        ],
        "verdict": verdict_dict,
        "confidence_limitations": verdict_dict.get("limitations", []),
        "recommended_actions": verdict_dict.get("recommendations", []),
        "evidence_references": [e.evidence_id for e in evidence_rows],
        "passport_reference": (
            {
                "passport_id": latest_passport.passport_id,
                "manifest_sha256": latest_passport.manifest_sha256,
                "signed": bool(latest_passport.signatures),
                "created_at": latest_passport.created_at.isoformat(),
            }
            if latest_passport
            else None
        ),
        "audit_trail": [
            {
                "action": a.action,
                "actor": a.actor,
                "target_id": a.target_id,
                "timestamp": a.timestamp.isoformat(),
                "result": a.result,
            }
            for a in audit_rows
        ],
    }


def render_pdf_bytes(report_id: str, generated_at: str, content: dict[str, Any]) -> bytes:
    """Render a clean 15-section enterprise PDF forensic report using ReportLab."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=0.7 * inch,
        leftMargin=0.7 * inch,
        topMargin=0.7 * inch,
        bottomMargin=0.7 * inch,
        title=f"NEXUS-TRACE Forensic Report {report_id}",
    )

    styles = getSampleStyleSheet()
    navy = colors.HexColor("#172438")
    blue = colors.HexColor("#2563eb")
    muted = colors.HexColor("#64748b")

    title_style = ParagraphStyle("NTTitle", parent=styles["Title"], textColor=navy, fontSize=22, spaceAfter=10)
    h2_style = ParagraphStyle("NTH2", parent=styles["Heading2"], textColor=navy, fontSize=13, spaceBefore=12, spaceAfter=6)
    body_style = ParagraphStyle("NTBody", parent=styles["Normal"], fontSize=9.5, leading=13, spaceAfter=6)
    small_style = ParagraphStyle("NTSmall", parent=styles["Normal"], fontSize=8, leading=10.5, textColor=muted)

    story: list[Any] = []
    inc = content["incident"]
    verdict = content["verdict"]

    # 1. Cover Page
    story.append(Spacer(1, 1.4 * inch))
    story.append(Paragraph("NEXUS-TRACE", ParagraphStyle("Brand", parent=styles["Heading1"], textColor=blue, fontSize=14)))
    story.append(Paragraph("Digital Forensic Investigation Report", title_style))
    story.append(Spacer(1, 0.2 * inch))
    story.append(Paragraph(f"<b>Report ID:</b> {report_id}", body_style))
    story.append(Paragraph(f"<b>Incident:</b> {inc['incident_id']} — {inc['title']}", body_style))
    story.append(Paragraph(f"<b>Severity:</b> {inc['severity']} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Verdict:</b> {verdict['outcome']}", body_style))
    story.append(Paragraph(f"<b>Environment:</b> {'DEMO ENVIRONMENT (Simulated Data)' if inc['is_demo'] else 'LIVE MONITORING'}", body_style))
    story.append(Paragraph(f"<b>Generated (UTC):</b> {generated_at}", body_style))
    story.append(Spacer(1, 0.4 * inch))
    story.append(
        Paragraph(
            "Integrity Disclaimer: SHA-256 hashes confirm byte consistency with previously recorded digests. "
            "They do not independently prove upstream source authenticity. Support scores represent "
            "non-calibrated evidence-alignment heuristics, not statistical probabilities.",
            small_style,
        )
    )
    story.append(PageBreak())

    # 2. Executive Summary
    story.append(Paragraph("2. Executive Summary", h2_style))
    story.append(Paragraph(content["executive_summary"], body_style))

    # 3. Incident Information
    story.append(Paragraph("3. Incident Information", h2_style))
    inc_table = Table(
        [
            ["Incident ID", inc["incident_id"]],
            ["Title", inc["title"]],
            ["Severity", inc["severity"]],
            ["Status", inc["status"]],
            ["Detected (UTC)", inc["detected_at"]],
            ["Description", Paragraph(inc["description"], body_style)],
        ],
        colWidths=[1.6 * inch, 5.1 * inch],
    )
    inc_table.setStyle(TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e5e7eb")),
        ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f8fafc")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
    ]))
    story.append(inc_table)

    # 4. Investigation Methodology
    story.append(Paragraph("4. Investigation Methodology", h2_style))
    story.append(Paragraph(content["methodology"], body_style))

    # 5. Evidence Inventory
    story.append(Paragraph("5. Evidence Inventory", h2_style))
    ev_data = [["ID", "Title", "Source", "Type", "Integrity"]]
    for e in content["evidence"]:
        ev_data.append([e["evidence_id"], e["title"][:28], e["source"], e["evidence_type"], e["integrity_status"]])
    ev_table = Table(ev_data, colWidths=[0.8 * inch, 2.2 * inch, 1.4 * inch, 0.9 * inch, 1.1 * inch])
    ev_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), navy),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#e5e7eb")),
        ("FONTSIZE", (0, 0), (-1, -1), 8.2),
    ]))
    story.append(ev_table)

    # 6. SHA-256 Integrity Results
    story.append(Paragraph("6. SHA-256 Integrity Verification Summary", h2_style))
    isum = content["integrity_summary"]
    story.append(
        Paragraph(
            f"Total: {isum['total']} | VERIFIED: {isum['verified']} | "
            f"PENDING: {isum['pending']} | MISMATCH: {isum['mismatched']} | ERROR: {isum['error']}",
            body_style,
        )
    )

    # 7. Chronological Timeline
    story.append(Paragraph("7. Chronological Timeline (UTC)", h2_style))
    for t in content["timeline"]:
        story.append(Paragraph(f"<b>{t['timestamp']}</b> [{t['source']}] {t['description']}", body_style))
    if content["missing_timestamp_events"]:
        story.append(Paragraph(f"<i>{len(content['missing_timestamp_events'])} event(s) had missing timestamps and were not placed into sequence.</i>", small_style))

    # 8. Relationship Graph Summary
    story.append(Paragraph("8. Relationship Graph Summary", h2_style))
    story.append(Paragraph(content["graph_summary"], body_style))

    # 9. Hypothesis Comparison
    story.append(Paragraph("9. Hypothesis Comparison", h2_style))
    if not content["hypotheses"]:
        story.append(Paragraph("No hypotheses recorded.", body_style))
    for h in content["hypotheses"]:
        story.append(
            Paragraph(
                f"<b>{h['hypothesis_id']}: {h['title']}</b> (Score: {h['support_score']:.0f}/100*)<br/>"
                f"{h['explanation']}<br/>"
                f"<i>Supporting:</i> {', '.join(h['supporting_evidence']) or 'None'} | "
                f"<i>Contradictory:</i> {', '.join(h['contradictory_evidence']) or 'None'}",
                body_style,
            )
        )

    # 10. Challenger Findings
    story.append(Paragraph("10. Challenger Agent Findings", h2_style))
    if not content["challenges"]:
        story.append(Paragraph("No challenger critique recorded.", body_style))
    for c in content["challenges"]:
        story.append(Paragraph(f"<b>Target {c['hypothesis_id']} — Result: {c['challenger_result']}</b><br/>{c['findings']}", body_style))

    # 11. Final Verdict
    story.append(Paragraph("11. Final Verdict", h2_style))
    story.append(Paragraph(f"<b>Outcome:</b> {verdict['outcome']}", body_style))
    story.append(Paragraph(verdict["summary"], body_style))

    # 12. Confidence Limitations
    story.append(Paragraph("12. Confidence Limitations", h2_style))
    for lim in content["confidence_limitations"]:
        story.append(Paragraph(f"• {lim}", body_style))

    # 13. Recommended Next Actions
    story.append(Paragraph("13. Recommended Next Actions", h2_style))
    for rec in content["recommended_actions"]:
        story.append(Paragraph(f"• {rec}", body_style))

    # 14. Evidence References
    story.append(Paragraph("14. Evidence References", h2_style))
    story.append(Paragraph(", ".join(content["evidence_references"]) or "None", body_style))

    # 15. Audit Information
    story.append(Paragraph("15. Audit Trail Summary", h2_style))
    for a in content["audit_trail"][:12]:
        story.append(Paragraph(f"{a['timestamp']} — {a['action']} by {a['actor']} [{a['result']}]", small_style))

    doc.build(story)
    return buffer.getvalue()


def generate_forensic_report(
    db: Session,
    incident_id: str,
    *,
    created_by: str = "investigator",
) -> dict[str, Any]:
    content = build_report_content(db, incident_id)
    report_id = f"RPT-{uuid.uuid4().hex[:8].upper()}"
    now = datetime.now(timezone.utc)
    pdf_bytes = render_pdf_bytes(report_id, now.isoformat(), content)

    root = get_settings().report_root
    rel_key = f"{report_id}.pdf"
    target = resolve_safe_path(root, rel_key)
    target.write_bytes(pdf_bytes)
    pdf_hash = compute_sha256_bytes(pdf_bytes)

    row = Report(
        report_id=report_id,
        incident_id=incident_id,
        file_reference=rel_key,
        sha256_hash=pdf_hash,
        summary_snapshot=content,
        created_by=created_by,
        created_at=now,
    )
    db.add(row)
    db.commit()
    db.refresh(row)

    record_audit_event(
        db,
        actor=created_by,
        action="GENERATE_REPORT",
        target_type="report",
        target_id=report_id,
        result="SUCCESS",
        metadata={"incident_id": incident_id, "pdf_bytes": len(pdf_bytes)},
    )

    return {
        "report_id": report_id,
        "incident_id": incident_id,
        "sha256_hash": pdf_hash,
        "created_by": created_by,
        "created_at": now.isoformat(),
        "content": content,
    }
