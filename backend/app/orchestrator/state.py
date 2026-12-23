from __future__ import annotations

from typing import Any, TypedDict


class InvestigationState(TypedDict, total=False):
    """
    Shared LangGraph state for the 8-agent investigation pipeline.
    Ground truth is STRICTLY excluded from this state.
    """

    execution_id: str
    incident_id: str
    incident: dict[str, Any]
    sentinel_findings: list[dict[str, Any]]
    evidence: list[dict[str, Any]]
    integrity_results: list[dict[str, Any]]
    integrity_summary: dict[str, int]
    timeline: list[dict[str, Any]]
    missing_timestamp_events: list[dict[str, Any]]
    relationship_graph: dict[str, Any]
    hypotheses: list[dict[str, Any]]
    challenges: list[dict[str, Any]]
    verdict: dict[str, Any]
    execution_status: dict[str, dict[str, Any]]
    errors: list[str]
    resume_from_step: int
