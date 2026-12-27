from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.models.entities import AgentExecution, Challenge, Evidence, Hypothesis, Verdict
from app.orchestrator.graph import run_investigation_workflow
from app.simulator.evaluation import SIMULATOR_GROUND_TRUTH
from app.simulator.scenarios import SCENARIO_CATALOG, trigger_demo_scenario

BENCHMARK_CATEGORIES = [
    {
        "category_key": "db_pool_saturation",
        "label": "Database Connection Pool Saturation",
        "scenario_key": "db_pool_saturation",
    },
    {
        "category_key": "network_latency",
        "label": "API Latency Spike / Cross-AZ Network Delay",
        "scenario_key": "network_latency",
    },
    {
        "category_key": "faulty_deployment",
        "label": "Service Dependency & Faulty Deployment",
        "scenario_key": "faulty_deployment",
    },
    {
        "category_key": "inventory_overload",
        "label": "Abnormal Traffic / Inventory Overload (Ambiguous)",
        "scenario_key": "inventory_overload",
    },
]


def run_benchmark_suite(db: Session, *, actor: str = "investigator") -> dict[str, Any]:
    """
    Execute the 8-agent investigation pipeline across evaluation incident bundles.
    Ground truth is kept hidden from agents and used ONLY post-hoc for measured metrics.
    """
    results: list[dict[str, Any]] = []
    for item in BENCHMARK_CATEGORIES:
        skey = item["scenario_key"]
        if skey not in SCENARIO_CATALOG:
            continue

        trig = trigger_demo_scenario(db, skey, actor=f"benchmark:{actor}")
        inc_id = trig["incident_id"]
        inv = run_investigation_workflow(db, inc_id, actor=f"benchmark:{actor}")
        exec_id = inv["execution_id"]

        ev_rows = list(db.scalars(select(Evidence).where(Evidence.incident_id == inc_id)))
        ev_ids = {e.evidence_id for e in ev_rows}
        verified_count = sum(1 for e in ev_rows if e.integrity_status == "VERIFIED")

        exec_rows = list(db.scalars(select(AgentExecution).where(AgentExecution.execution_id == exec_id)))
        failed_agents = sum(1 for r in exec_rows if r.execution_status == "FAILED")
        completed_agents = sum(1 for r in exec_rows if r.execution_status == "COMPLETED")

        hyps = list(db.scalars(select(Hypothesis).where(Hypothesis.incident_id == inc_id).order_by(desc(Hypothesis.support_score))))
        chal = db.scalar(
            select(Challenge).where(Challenge.hypothesis_id.in_([h.hypothesis_id for h in hyps])).limit(1)
        ) if hyps else None
        verdict = db.scalar(select(Verdict).where(Verdict.incident_id == inc_id).order_by(desc(Verdict.created_at)).limit(1))

        # Measure actual observed metrics
        valid_cited_hyps = sum(1 for h in hyps if set(h.supporting_evidence or []).issubset(ev_ids) and len(h.supporting_evidence or []) > 0)
        contra_detected = bool(
            any(len(h.contradictory_evidence or []) > 0 for h in hyps)
            or (chal and len(chal.contradictory_evidence or []) > 0)
        )
        unsupported_verdict = bool(verdict and verdict.outcome == "SUPPORTED" and len(verdict.supporting_evidence or []) == 0)

        truth = SIMULATOR_GROUND_TRUTH.get(skey, {})
        expected_outcomes = truth.get("expected_verdict_range", [])
        outcome_matched_expectation = bool(verdict and verdict.outcome in expected_outcomes)

        results.append({
            "category": item["label"],
            "scenario_key": skey,
            "incident_id": inc_id,
            "is_demo": True,
            "evidence_total": len(ev_rows),
            "evidence_verified": verified_count,
            "evidence_coverage_ratio": round(verified_count / len(ev_rows), 2) if ev_rows else 0.0,
            "hypotheses_generated": len(hyps),
            "hypotheses_with_valid_citations": valid_cited_hyps,
            "contradictory_evidence_detected": contra_detected,
            "challenger_result": chal.challenger_result if chal else None,
            "verdict_outcome": verdict.outcome if verdict else None,
            "outcome_within_expected_range": outcome_matched_expectation,
            "unsupported_conclusion": unsupported_verdict,
            "agents_completed": completed_agents,
            "execution_errors": failed_agents,
        })

    total = len(results)
    return {
        "run_at": datetime.now(timezone.utc).isoformat(),
        "total_bundles": total,
        "completed_bundles": sum(1 for r in results if r["agents_completed"] == 8 and r["execution_errors"] == 0),
        "unsupported_conclusion_count": sum(1 for r in results if r["unsupported_conclusion"]),
        "total_execution_errors": sum(r["execution_errors"] for r in results),
        "measurement_note": "All metrics are actual measured observations from real 8-agent runs over simulated DEMO bundles.",
        "results": results,
    }
