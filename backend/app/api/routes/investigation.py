from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, require_role
from app.database.session import get_db
from app.models.entities import AgentExecution, Challenge, Hypothesis, Incident, ReasoningTraceEvent, User, Verdict
from app.orchestrator.graph import run_investigation_workflow

router = APIRouter(tags=["Multi-Agent Investigation"], dependencies=[Depends(get_current_user)])


def _serialize_agent(row: AgentExecution) -> dict:
    return {
        "step": row.step_order,
        "agent_name": row.agent_name,
        "agent_role": row.agent_role,
        "execution_status": row.execution_status,
        "reasoning_mode": row.reasoning_mode,
        "started_at": row.started_at.isoformat() if row.started_at else None,
        "completed_at": row.completed_at.isoformat() if row.completed_at else None,
        "duration_ms": row.duration_ms,
        "input_summary": row.input_summary,
        "output_summary": row.output_summary,
        "error_message": row.error_message,
    }


@router.post("/incidents/{incident_id}/investigate")
def investigate_incident(
    incident_id: str,
    user: User = Depends(require_role("Investigator", "Administrator")),
    db: Session = Depends(get_db),
):
    if not db.scalar(select(Incident.id).where(Incident.incident_id == incident_id)):
        raise HTTPException(status_code=404, detail=f"Incident {incident_id} not found.")
    try:
        return run_investigation_workflow(db, incident_id, actor=user.username)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Investigation execution failed: {exc}") from exc


@router.post("/investigations/{execution_id}/resume")
def resume_investigation(
    execution_id: str,
    user: User = Depends(require_role("Investigator", "Administrator")),
    db: Session = Depends(get_db),
):
    sample = db.scalar(select(AgentExecution).where(AgentExecution.execution_id == execution_id))
    if not sample:
        raise HTTPException(status_code=404, detail=f"Execution {execution_id} not found.")
    return run_investigation_workflow(
        db,
        sample.incident_id,
        execution_id=None,
        actor=user.username,
    )


@router.get("/investigations/{execution_id}")
def get_investigation(execution_id: str, db: Session = Depends(get_db)):
    rows = list(
        db.scalars(
            select(AgentExecution)
            .where(AgentExecution.execution_id == execution_id)
            .order_by(AgentExecution.step_order.asc())
        )
    )
    if not rows:
        raise HTTPException(status_code=404, detail=f"Execution {execution_id} not found.")
    completed = sum(1 for r in rows if r.execution_status == "COMPLETED")
    failed = sum(1 for r in rows if r.execution_status == "FAILED")
    return {
        "execution_id": execution_id,
        "incident_id": rows[0].incident_id,
        "status": "FAILED" if failed else ("COMPLETED" if completed == len(rows) else "RUNNING"),
        "completed_agents": completed,
        "total_agents": len(rows),
        "agents": [_serialize_agent(r) for r in rows],
    }


@router.get("/investigations/{execution_id}/agents")
def get_investigation_agents(execution_id: str, db: Session = Depends(get_db)):
    rows = list(
        db.scalars(
            select(AgentExecution)
            .where(AgentExecution.execution_id == execution_id)
            .order_by(AgentExecution.step_order.asc())
        )
    )
    if not rows:
        raise HTTPException(status_code=404, detail=f"Execution {execution_id} not found.")
    return {"execution_id": execution_id, "agents": [_serialize_agent(r) for r in rows]}


@router.get("/incidents/{incident_id}/investigations")
def list_incident_investigations(incident_id: str, db: Session = Depends(get_db)):
    rows = list(
        db.scalars(
            select(AgentExecution)
            .where(AgentExecution.incident_id == incident_id)
            .order_by(desc(AgentExecution.id))
        )
    )
    grouped: dict[str, list[AgentExecution]] = {}
    for r in rows:
        grouped.setdefault(r.execution_id, []).append(r)

    items = []
    for exe_id, grp in grouped.items():
        completed = sum(1 for r in grp if r.execution_status == "COMPLETED")
        failed = sum(1 for r in grp if r.execution_status == "FAILED")
        started = min((r.started_at for r in grp if r.started_at), default=None)
        items.append(
            {
                "execution_id": exe_id,
                "incident_id": incident_id,
                "status": "FAILED" if failed else ("COMPLETED" if completed == len(grp) else "RUNNING"),
                "completed_agents": completed,
                "started_at": started.isoformat() if started else None,
            }
        )
    return {"items": items}


@router.get("/incidents/{incident_id}/hypotheses")
def get_incident_hypotheses(incident_id: str, db: Session = Depends(get_db)):
    rows = list(
        db.scalars(
            select(Hypothesis)
            .where(Hypothesis.incident_id == incident_id)
            .order_by(desc(Hypothesis.support_score))
        )
    )
    return {
        "items": [
            {
                "hypothesis_id": r.hypothesis_id,
                "execution_id": r.execution_id,
                "incident_id": r.incident_id,
                "title": r.title,
                "explanation": r.explanation,
                "reasoning": r.reasoning,
                "supporting_evidence": r.supporting_evidence,
                "contradictory_evidence": r.contradictory_evidence,
                "missing_evidence": r.missing_evidence,
                "support_score": r.support_score,
                "limitations": r.limitations,
            }
            for r in rows
        ]
    }


@router.get("/incidents/{incident_id}/challenges")
def get_incident_challenges(incident_id: str, db: Session = Depends(get_db)):
    hyp_ids = list(db.scalars(select(Hypothesis.hypothesis_id).where(Hypothesis.incident_id == incident_id)))
    if not hyp_ids:
        return {"items": []}
    rows = list(
        db.scalars(
            select(Challenge)
            .where(Challenge.hypothesis_id.in_(hyp_ids))
            .order_by(desc(Challenge.created_at))
        )
    )
    return {
        "items": [
            {
                "hypothesis_id": r.hypothesis_id,
                "execution_id": r.execution_id,
                "challenger_result": r.challenger_result,
                "challenge_questions": r.challenge_questions,
                "contradictory_evidence": r.contradictory_evidence,
                "missing_evidence": r.missing_evidence,
                "alternative_explanations": r.alternative_explanations,
                "findings": r.findings,
                "created_at": r.created_at.isoformat(),
            }
            for r in rows
        ]
    }


@router.get("/incidents/{incident_id}/verdict")
def get_incident_verdict(incident_id: str, db: Session = Depends(get_db)):
    row = db.scalar(
        select(Verdict)
        .where(Verdict.incident_id == incident_id)
        .order_by(desc(Verdict.created_at))
        .limit(1)
    )
    if not row:
        return {}
    return {
        "execution_id": row.execution_id,
        "incident_id": row.incident_id,
        "outcome": row.outcome,
        "leading_hypothesis_id": row.leading_hypothesis_id,
        "summary": row.summary,
        "supporting_evidence": row.supporting_evidence,
        "contradictory_evidence": row.contradictory_evidence,
        "missing_evidence": row.missing_evidence,
        "integrity_summary": row.integrity_summary,
        "support_score": row.support_score,
        "limitations": row.limitations,
        "recommendations": row.recommendations,
        "created_at": row.created_at.isoformat(),
    }


@router.get("/incidents/{incident_id}/reasoning-trace")
def get_reasoning_trace(incident_id: str, db: Session = Depends(get_db)):
    rows = list(
        db.scalars(
            select(ReasoningTraceEvent)
            .where(ReasoningTraceEvent.incident_id == incident_id)
            .order_by(ReasoningTraceEvent.step_order.asc(), ReasoningTraceEvent.id.asc())
        )
    )
    return {
        "incident_id": incident_id,
        "items": [
            {
                "trace_id": r.trace_id,
                "execution_id": r.execution_id,
                "step_order": r.step_order,
                "stage_type": r.stage_type,
                "agent_name": r.agent_name,
                "summary": r.summary,
                "evidence_refs": r.evidence_refs,
                "details": r.details_json,
                "status": r.status,
                "created_at": r.created_at.isoformat(),
            }
            for r in rows
        ],
    }


@router.get("/incidents/{incident_id}/reasoning-trace/export")
def export_reasoning_trace(
    incident_id: str,
    format: str = Query("json", pattern="^(json|markdown)$"),
    db: Session = Depends(get_db),
):
    data = get_reasoning_trace(incident_id, db)
    if format == "markdown":
        lines = [
            f"# NEXUS-TRACE Forensic Reasoning Trace — {incident_id}",
            "",
            *[
                f"### Step {item['step_order']}: {item['agent_name']} (`{item['stage_type']}`)\n"
                f"- **Summary:** {item['summary']}\n"
                f"- **Evidence Examined:** {', '.join(item['evidence_refs']) or 'None'}\n"
                f"- **Timestamp (UTC):** {item['created_at']}\n"
                for item in data["items"]
            ],
        ]
        return Response(
            content="\n".join(lines),
            media_type="text/markdown; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="{incident_id}-reasoning-trace.md"'},
        )
    import json
    return Response(
        content=json.dumps(data, indent=2),
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="{incident_id}-reasoning-trace.json"'},
    )
