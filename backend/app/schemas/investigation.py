from __future__ import annotations

from typing import List, Literal, Optional

from pydantic import BaseModel, Field, field_validator


class HypothesisItem(BaseModel):
    hypothesis_id: str
    title: str
    explanation: str
    reasoning: str
    supporting_evidence: List[str] = Field(default_factory=list)
    contradictory_evidence: List[str] = Field(default_factory=list)
    missing_evidence: List[str] = Field(default_factory=list)
    related_services: List[str] = Field(default_factory=list)
    assessment_status: str = "COMPETING"
    support_score: float = Field(ge=0.0, le=100.0)
    limitations: List[str] = Field(default_factory=list)


class HypothesisBatch(BaseModel):
    hypotheses: List[HypothesisItem] = Field(min_length=1, max_length=4)

    def validate_citations(self, valid_evidence_ids: set[str]) -> "HypothesisBatch":
        for h in self.hypotheses:
            h.supporting_evidence = [e for e in h.supporting_evidence if e in valid_evidence_ids]
            h.contradictory_evidence = [e for e in h.contradictory_evidence if e in valid_evidence_ids]
        return self


class ChallengeOutput(BaseModel):
    hypothesis_id: str
    challenger_result: Literal["SUPPORTED", "PARTIALLY_SUPPORTED", "CHALLENGED", "INCONCLUSIVE"]
    challenge_questions: List[str] = Field(min_length=1)
    contradictory_evidence: List[str] = Field(default_factory=list)
    missing_evidence: List[str] = Field(default_factory=list)
    alternative_explanations: List[str] = Field(default_factory=list)
    findings: str

    @field_validator("findings")
    @classmethod
    def non_empty_findings(cls, v: str) -> str:
        if not v or len(v.strip()) < 15:
            raise ValueError("Challenger findings must provide substantive critique.")
        return v.strip()


class VerdictOutput(BaseModel):
    outcome: Literal["SUPPORTED", "PARTIALLY_SUPPORTED", "INCONCLUSIVE"]
    leading_hypothesis_id: Optional[str] = None
    summary: str
    supporting_evidence: List[str] = Field(default_factory=list)
    contradictory_evidence: List[str] = Field(default_factory=list)
    missing_evidence: List[str] = Field(default_factory=list)
    support_score: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    limitations: List[str] = Field(default_factory=list)
    recommendations: List[str] = Field(default_factory=list)
