from __future__ import annotations

import json
from typing import Any

from app.agents.llm_client import invoke_gemini_structured
from app.schemas.investigation import VerdictOutput

SYSTEM_PROMPT = """You are Agent 8 (Forensic Verdict Agent) in NEXUS-TRACE.
Synthesize incident details, integrity summary, timeline, competing hypotheses, and Challenger findings.
Rules:
1. Return SUPPORTED, PARTIALLY_SUPPORTED, or INCONCLUSIVE.
2. NEVER claim a confirmed root cause when evidence is contradictory, tampered, or insufficient.
3. Explicitly list limitations and next investigative actions.
4. Clearly note support scores are non-calibrated alignment scores, not probabilities.
"""


def _apply_deterministic_gates(
    verdict: VerdictOutput,
    integrity_summary: dict[str, int],
    challenge: dict[str, Any] | None,
    missing_ts: list[dict[str, Any]],
) -> VerdictOutput:
    """
    Hard deterministic safety gates override overly confident outcomes.
    """
    mismatched = integrity_summary.get("mismatched", 0)
    errors = integrity_summary.get("error", 0)
    chal_res = (challenge or {}).get("challenger_result", "INCONCLUSIVE")

    if mismatched > 0 or errors > 0:
        verdict.outcome = "INCONCLUSIVE"
        verdict.limitations.append(
            f"Hard gate triggered: {mismatched} hash mismatch(es) and {errors} read error(s) invalidate conclusive attribution."
        )
    elif chal_res == "INCONCLUSIVE":
        verdict.outcome = "INCONCLUSIVE"
    elif chal_res == "CHALLENGED" and verdict.outcome == "SUPPORTED":
        verdict.outcome = "PARTIALLY_SUPPORTED"
    elif missing_ts and verdict.outcome == "SUPPORTED":
        verdict.outcome = "PARTIALLY_SUPPORTED"
        verdict.limitations.append("Missing event timestamp(s) limit full chronological confidence.")

    return verdict


def run_verdict_agent(
    *,
    incident: dict[str, Any],
    hypotheses: list[dict[str, Any]],
    challenges: list[dict[str, Any]],
    integrity_summary: dict[str, int],
    missing_ts: list[dict[str, Any]],
) -> tuple[dict[str, Any], str]:
    """Agent 8: Produce final explainable forensic verdict with safety gates."""
    leading = hypotheses[0] if hypotheses else None
    challenge = challenges[0] if challenges else None

    if not leading:
        empty = VerdictOutput(
            outcome="INCONCLUSIVE",
            leading_hypothesis_id=None,
            summary="No supported hypotheses could be generated from the collected evidence.",
            limitations=["Insufficient usable evidence records."],
            recommendations=["Collect logs, metrics, and deployment history from affected services."],
        )
        return {**empty.model_dump(), "integrity_summary": integrity_summary}, "DETERMINISTIC_FALLBACK"

    user_prompt = (
        f"Incident: {json.dumps(incident)}\n"
        f"Leading hypothesis: {json.dumps(leading)}\n"
        f"Challenger findings: {json.dumps(challenge)}\n"
        f"Integrity summary: {json.dumps(integrity_summary)}\n"
        f"Missing timestamps: {len(missing_ts)}"
    )

    llm_result, mode = invoke_gemini_structured(
        system_instruction=SYSTEM_PROMPT,
        user_prompt=user_prompt,
        schema=VerdictOutput,
    )
    if llm_result is not None:
        gated = _apply_deterministic_gates(llm_result, integrity_summary, challenge, missing_ts)
        return {**gated.model_dump(), "integrity_summary": integrity_summary}, mode

    chal_res = (challenge or {}).get("challenger_result", "INCONCLUSIVE")
    outcome_map = {
        "SUPPORTED": "SUPPORTED",
        "PARTIALLY_SUPPORTED": "PARTIALLY_SUPPORTED",
        "CHALLENGED": "PARTIALLY_SUPPORTED",
        "INCONCLUSIVE": "INCONCLUSIVE",
    }
    outcome = outcome_map.get(chal_res, "INCONCLUSIVE")
    limitations = list(leading.get("limitations") or [])
    limitations.append(
        "SHA-256 verification confirms byte consistency with stored digests, not independent upstream authenticity."
    )
    recommendations = [
        *(f"Collect missing artifact: {m}" for m in (challenge or {}).get("missing_evidence", [])[:3]),
        "Review competing hypotheses and verify findings with service owners before making infrastructure changes.",
        "Keep read-only forensic posture; do not automate production remediation from AI output.",
    ]

    verdict = VerdictOutput(
        outcome=outcome,
        leading_hypothesis_id=leading["hypothesis_id"] if outcome != "INCONCLUSIVE" else leading["hypothesis_id"],
        summary=(
            f"Forensic outcome: {outcome}. Leading explanation '{leading['title']}' "
            f"(non-calibrated alignment score {leading['support_score']:.0f}/100) was evaluated by the "
            f"independent Challenger Agent with result {chal_res}. "
            f"{(challenge or {}).get('findings', '')}"
        ),
        supporting_evidence=list(leading.get("supporting_evidence") or []),
        contradictory_evidence=list((challenge or {}).get("contradictory_evidence") or []),
        missing_evidence=list((challenge or {}).get("missing_evidence") or []),
        support_score=leading.get("support_score"),
        limitations=limitations,
        recommendations=recommendations,
    )
    gated = _apply_deterministic_gates(verdict, integrity_summary, challenge, missing_ts)
    return {**gated.model_dump(), "integrity_summary": integrity_summary}, "DETERMINISTIC_FALLBACK"
