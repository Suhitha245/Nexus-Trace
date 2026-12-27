from __future__ import annotations

import time
import uuid
from datetime import datetime, timezone
from typing import Any

try:
    from langgraph.graph import END, START, StateGraph
    LANGGRAPH_AVAILABLE = True
except (ImportError, OSError):
    END = "__end__"
    START = "__start__"
    StateGraph = None
    LANGGRAPH_AVAILABLE = False
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.agents.challenger_agent import run_challenger_agent
from app.agents.evidence_collector import run_evidence_collector_agent
from app.agents.hypothesis_agent import run_hypothesis_agent
from app.agents.integrity_agent import run_integrity_agent
from app.agents.relationship_agent import run_relationship_agent
from app.agents.sentinel import run_sentinel_agent
from app.agents.timeline_agent import run_timeline_agent
from app.agents.verdict_agent import run_verdict_agent
from app.engines.relationship_engine import rebuild_incident_graph
from app.models.entities import (
    AgentExecution,
    Challenge,
    Hypothesis,
    Incident,
    ReasoningTraceEvent,
    Verdict,
)
from app.orchestrator.state import InvestigationState
from app.security.safety import record_audit_event

AGENT_STEPS = [
    (1, "Sentinel Agent", "Detects unusual latency, errors, and resource saturation"),
    (2, "Evidence Collector Agent", "Gathers read-only logs, metrics, snapshots, and provenance"),
    (3, "Integrity Agent", "Verifies SHA-256 digests over exact stored evidence bytes"),
    (4, "Timeline Agent", "Normalizes timestamps to UTC and flags gaps or clock skew"),
    (5, "Relationship Agent", "Maps incident, service, and evidence relationships in NetworkX"),
    (6, "Hypothesis Agent", "Generates up to 4 competing evidence-grounded hypotheses"),
    (7, "Challenger Agent", "Independently challenges the leading hypothesis with gaps"),
    (8, "Forensic Verdict Agent", "Produces explainable SUPPORTED / PARTIALLY_SUPPORTED / INCONCLUSIVE verdict"),
]


def _init_execution_rows(db: Session, execution_id: str, incident_id: str) -> None:
    for step, name, role in AGENT_STEPS:
        db.add(
            AgentExecution(
                execution_id=execution_id,
                incident_id=incident_id,
                step_order=step,
                agent_name=name,
                agent_role=role,
                execution_status="WAITING",
            )
        )
    db.commit()


def _track_agent(
    db: Session,
    execution_id: str,
    agent_name: str,
    input_summary: dict[str, Any],
    fn,
):
    row = db.scalar(
        select(AgentExecution).where(
            AgentExecution.execution_id == execution_id,
            AgentExecution.agent_name == agent_name,
        )
    )
    started = datetime.now(timezone.utc)
    t0 = time.perf_counter()
    if row:
        row.execution_status = "RUNNING"
        row.started_at = started
        row.input_summary = input_summary
        db.commit()

    try:
        output_summary, mode, payload = fn()
        elapsed_ms = int((time.perf_counter() - t0) * 1000)
        if row:
            row.execution_status = "COMPLETED"
            row.completed_at = datetime.now(timezone.utc)
            row.duration_ms = elapsed_ms
            row.reasoning_mode = mode
            row.output_summary = output_summary
            row.error_message = None
            db.commit()
        return payload, "COMPLETED", mode, elapsed_ms
    except Exception as exc:
        elapsed_ms = int((time.perf_counter() - t0) * 1000)
        if row:
            row.execution_status = "FAILED"
            row.completed_at = datetime.now(timezone.utc)
            row.duration_ms = elapsed_ms
            row.error_message = str(exc)
            db.commit()
        raise


def run_investigation_workflow(
    db: Session,
    incident_id: str,
    *,
    execution_id: str | None = None,
    actor: str = "investigator",
) -> dict[str, Any]:
    """
    Execute the 8-agent LangGraph investigation pipeline against persisted incident data.
    """
    incident_row = db.scalar(select(Incident).where(Incident.incident_id == incident_id))
    if not incident_row:
        raise ValueError(f"Incident {incident_id} not found.")

    exec_id = execution_id or f"EXE-{uuid.uuid4().hex[:10].upper()}"
    is_new = execution_id is None
    if is_new:
        _init_execution_rows(db, exec_id, incident_id)

    incident_row.status = "INVESTIGATING"
    db.commit()

    record_audit_event(
        db,
        actor=actor,
        action="START_INVESTIGATION",
        target_type="incident",
        target_id=incident_id,
        result="SUCCESS",
        metadata={"execution_id": exec_id},
    )

    incident_dict = {
        "incident_id": incident_row.incident_id,
        "title": incident_row.title,
        "description": incident_row.description,
        "severity": incident_row.severity,
        "is_demo": incident_row.is_demo,
    }

    def _record_trace(
        step_order: int,
        stage_type: str,
        agent_name: str,
        summary: str,
        evidence_refs: list[str] | None = None,
        details: dict[str, Any] | None = None,
        status: str = "COMPLETED",
    ) -> None:
        db.add(
            ReasoningTraceEvent(
                trace_id=f"TRC-{uuid.uuid4().hex[:10].upper()}",
                execution_id=exec_id,
                incident_id=incident_id,
                step_order=step_order,
                stage_type=stage_type,
                agent_name=agent_name,
                summary=summary,
                evidence_refs=evidence_refs or [],
                details_json=details or {},
                status=status,
            )
        )
        db.commit()

    def sentinel_node(state: InvestigationState) -> dict:
        out, _status, _mode, _ms = _track_agent(
            db, exec_id, "Sentinel Agent",
            {"incident_id": incident_id},
            lambda: (lambda res, m: ({"anomaly_count": res["anomaly_count"], "detection_status": res["detection_status"]}, m, res))(*run_sentinel_agent(db, state["incident"])),
        )
        _record_trace(1, "AGENT_EXECUTION", "Sentinel Agent", f"Detected {out['anomaly_count']} anomaly indicator(s) [{out['detection_status']}].", details={"findings": out["findings"]})
        return {"sentinel_findings": out["findings"]}

    def collector_node(state: InvestigationState) -> dict:
        items, _status, _mode, _ms = _track_agent(
            db, exec_id, "Evidence Collector Agent",
            {"incident_id": incident_id},
            lambda: (lambda items_l, summ, m: (summ, m, items_l))(*run_evidence_collector_agent(db, incident_id)),
        )
        ev_ids = [i["evidence_id"] for i in items]
        _record_trace(2, "EVIDENCE_EXAMINED", "Evidence Collector Agent", f"Collected {len(items)} read-only evidence record(s).", evidence_refs=ev_ids, details={"tool": "read_only_evidence_connector"})
        return {"evidence": items}

    def integrity_node(state: InvestigationState) -> dict:
        data, _status, _mode, _ms = _track_agent(
            db, exec_id, "Integrity Agent",
            {"evidence_count": len(state.get("evidence", []))},
            lambda: (lambda res, summ, m: (summ, m, (res, summ)))(*run_integrity_agent(db, incident_id)),
        )
        results, summary = data
        _record_trace(3, "TOOL_CALL", "Integrity Agent", f"SHA-256 verification: {summary['verified']} VERIFIED, {summary['mismatched']} MISMATCH, {summary['error']} ERROR.", evidence_refs=[r["evidence_id"] for r in results], details=summary)
        return {"integrity_results": results, "integrity_summary": summary}

    def timeline_node(state: InvestigationState) -> dict:
        tl, _status, _mode, _ms = _track_agent(
            db, exec_id, "Timeline Agent",
            {"evidence_count": len(state.get("evidence", []))},
            lambda: (lambda res, m: ({"placed_events": len(res["events"]), "missing_timestamps": len(res["missing_timestamp_events"])}, m, res))(*run_timeline_agent(db, incident_id)),
        )
        _record_trace(4, "AGENT_EXECUTION", "Timeline Agent", f"Normalized {len(tl['events'])} UTC event(s); isolated {len(tl['missing_timestamp_events'])} missing-timestamp record(s).", details={"clock_skew_count": tl.get("clock_skew_count", 0)})
        return {"timeline": tl["events"], "missing_timestamp_events": tl["missing_timestamp_events"]}

    def relationship_node(state: InvestigationState) -> dict:
        graph, _status, _mode, _ms = _track_agent(
            db, exec_id, "Relationship Agent",
            {"timeline_events": len(state.get("timeline", []))},
            lambda: (lambda res, m: (res["summary"], m, res))(*run_relationship_agent(db, incident_id)),
        )
        _record_trace(5, "TOOL_CALL", "Relationship Agent", f"Built NetworkX graph ({graph['summary']['node_count']} nodes, {graph['summary']['edge_count']} edges).", details=graph["summary"])
        return {"relationship_graph": graph}

    def hypothesis_node(state: InvestigationState) -> dict:
        hyps, _status, mode, _ms = _track_agent(
            db, exec_id, "Hypothesis Agent",
            {"evidence_count": len(state.get("evidence", [])), "integrity_summary": state.get("integrity_summary", {})},
            lambda: (lambda res, m: ({"hypothesis_count": len(res), "ids": [h["hypothesis_id"] for h in res]}, m, res))(
                *run_hypothesis_agent(
                    execution_id=exec_id,
                    incident=state["incident"],
                    evidence=state.get("evidence", []),
                    integrity_summary=state.get("integrity_summary", {}),
                    timeline=state.get("timeline", []),
                    missing_ts=state.get("missing_timestamp_events", []),
                    graph_summary=state.get("relationship_graph", {}).get("summary", {}),
                )
            ),
        )
        # Persist latest hypotheses for this incident (clear previous run's active set for clean graph links)
        db.execute(delete(Challenge).where(Challenge.hypothesis_id.in_(select(Hypothesis.hypothesis_id).where(Hypothesis.incident_id == incident_id))))
        db.execute(delete(Verdict).where(Verdict.incident_id == incident_id))
        db.execute(delete(Hypothesis).where(Hypothesis.incident_id == incident_id))
        db.flush()
        for idx, h in enumerate(hyps):
            db.add(
                Hypothesis(
                    hypothesis_id=h["hypothesis_id"],
                    execution_id=exec_id,
                    incident_id=incident_id,
                    title=h["title"],
                    explanation=h["explanation"],
                    reasoning=h.get("reasoning", ""),
                    supporting_evidence=h.get("supporting_evidence", []),
                    contradictory_evidence=h.get("contradictory_evidence", []),
                    missing_evidence=h.get("missing_evidence", []),
                    support_score=h.get("support_score", 0.0),
                    limitations=h.get("limitations", []),
                )
            )
            _record_trace(
                6,
                "HYPOTHESIS_CREATED" if idx == 0 or h.get("support_score", 0) >= 40 else "HYPOTHESIS_REJECTED",
                "Hypothesis Agent",
                f"{h['hypothesis_id']}: {h['title']} (alignment score {h.get('support_score', 0):.0f}/100, mode={mode}).",
                evidence_refs=h.get("supporting_evidence", []),
                details={"contradictory": h.get("contradictory_evidence", []), "missing": h.get("missing_evidence", [])},
            )
        db.commit()
        return {"hypotheses": hyps}

    def challenger_node(state: InvestigationState) -> dict:
        hyps = state.get("hypotheses", [])
        leading = hyps[0]
        alternatives = hyps[1:]

        chal, _status, _mode, _ms = _track_agent(
            db, exec_id, "Challenger Agent",
            {"target_hypothesis": leading["hypothesis_id"]},
            lambda: (lambda res, m: ({"challenger_result": res["challenger_result"], "hypothesis_id": res["hypothesis_id"]}, m, res))(
                *run_challenger_agent(
                    leading_hypothesis=leading,
                    alternatives=alternatives,
                    evidence=state.get("evidence", []),
                    integrity_summary=state.get("integrity_summary", {}),
                    timeline=state.get("timeline", []),
                    missing_ts=state.get("missing_timestamp_events", []),
                )
            ),
        )
        db.add(
            Challenge(
                execution_id=exec_id,
                hypothesis_id=chal["hypothesis_id"],
                challenger_result=chal["challenger_result"],
                challenge_questions=chal.get("challenge_questions", []),
                contradictory_evidence=chal.get("contradictory_evidence", []),
                missing_evidence=chal.get("missing_evidence", []),
                alternative_explanations=chal.get("alternative_explanations", []),
                findings=chal.get("findings", ""),
            )
        )
        db.commit()
        _record_trace(7, "CHALLENGER_FINDING", "Challenger Agent", f"Evaluated {chal['hypothesis_id']} -> {chal['challenger_result']}: {chal.get('findings', '')}", evidence_refs=chal.get("contradictory_evidence", []), details={"questions": chal.get("challenge_questions", [])})
        return {"challenges": [chal]}

    def verdict_node(state: InvestigationState) -> dict:
        verdict, _status, _mode, _ms = _track_agent(
            db, exec_id, "Forensic Verdict Agent",
            {"hypotheses_count": len(state.get("hypotheses", []))},
            lambda: (lambda res, m: ({"outcome": res["outcome"], "leading_hypothesis_id": res.get("leading_hypothesis_id")}, m, res))(
                *run_verdict_agent(
                    incident=state["incident"],
                    hypotheses=state.get("hypotheses", []),
                    challenges=state.get("challenges", []),
                    integrity_summary=state.get("integrity_summary", {}),
                    missing_ts=state.get("missing_timestamp_events", []),
                )
            ),
        )
        db.add(
            Verdict(
                execution_id=exec_id,
                incident_id=incident_id,
                outcome=verdict["outcome"],
                leading_hypothesis_id=verdict.get("leading_hypothesis_id"),
                summary=verdict["summary"],
                supporting_evidence=verdict.get("supporting_evidence", []),
                contradictory_evidence=verdict.get("contradictory_evidence", []),
                missing_evidence=verdict.get("missing_evidence", []),
                integrity_summary=verdict.get("integrity_summary", {}),
                support_score=verdict.get("support_score"),
                limitations=verdict.get("limitations", []),
                recommendations=verdict.get("recommendations", []),
            )
        )
        incident_row.status = "INCONCLUSIVE" if verdict["outcome"] == "INCONCLUSIVE" else "RESOLVED"
        db.commit()
        _record_trace(8, "VERDICT_GENERATED", "Forensic Verdict Agent", f"Final Verdict: {verdict['outcome']} (leader={verdict.get('leading_hypothesis_id')}).", evidence_refs=verdict.get("supporting_evidence", []), details={"limitations": verdict.get("limitations", [])})

        updated_graph = rebuild_incident_graph(db, incident_id)
        return {"verdict": verdict, "relationship_graph": updated_graph}

    initial_state: InvestigationState = {
        "execution_id": exec_id,
        "incident_id": incident_id,
        "incident": incident_dict,
        "errors": [],
    }

    if LANGGRAPH_AVAILABLE and StateGraph is not None:
        builder = StateGraph(InvestigationState)
        builder.add_node("sentinel", sentinel_node)
        builder.add_node("collector", collector_node)
        builder.add_node("integrity", integrity_node)
        builder.add_node("timeline", timeline_node)
        builder.add_node("relationship", relationship_node)
        builder.add_node("hypothesis", hypothesis_node)
        builder.add_node("challenger", challenger_node)
        builder.add_node("verdict", verdict_node)

        builder.add_edge(START, "sentinel")
        builder.add_edge("sentinel", "collector")
        builder.add_edge("collector", "integrity")
        builder.add_edge("integrity", "timeline")
        builder.add_edge("timeline", "relationship")
        builder.add_edge("relationship", "hypothesis")
        builder.add_edge("hypothesis", "challenger")
        builder.add_edge("challenger", "verdict")
        builder.add_edge("verdict", END)

        graph = builder.compile()
        final_state = graph.invoke(initial_state)
    else:
        final_state = dict(initial_state)
        for node_fn in (
            sentinel_node,
            collector_node,
            integrity_node,
            timeline_node,
            relationship_node,
            hypothesis_node,
            challenger_node,
            verdict_node,
        ):
            final_state.update(node_fn(final_state))

    record_audit_event(
        db,
        actor="langgraph-orchestrator",
        action="COMPLETE_INVESTIGATION",
        target_type="incident",
        target_id=incident_id,
        result="SUCCESS",
        metadata={
            "execution_id": exec_id,
            "outcome": final_state.get("verdict", {}).get("outcome"),
        },
    )

    return {
        "execution_id": exec_id,
        "incident_id": incident_id,
        "status": "COMPLETED",
        "verdict": final_state.get("verdict"),
    }
