from datetime import datetime
from typing import Any, Generic, List, Optional, TypeVar

from pydantic import BaseModel, ConfigDict, Field

T = TypeVar("T")


class ErrorBody(BaseModel):
    code: str
    message: str
    details: Any = None


class ErrorResponse(BaseModel):
    error: ErrorBody


class PaginatedResponse(BaseModel, Generic[T]):
    items: List[T]
    total: int
    page: int
    page_size: int


class HealthResponse(BaseModel):
    status: str
    app_name: str
    environment_mode: str
    database_dialect: str
    gemini_configured: bool
    read_only_enforced: bool = True
    timestamp: datetime


class ServiceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    service_name: str
    service_type: str
    current_status: str
    response_time: Optional[float] = None
    is_demo: bool = True
    last_updated: Optional[datetime] = None


class IncidentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    incident_id: str
    title: str
    description: str
    severity: str
    status: str
    is_demo: bool = True
    scenario_key: Optional[str] = None
    detected_at: datetime
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    evidence_count: int = 0


class EvidenceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    evidence_id: str
    incident_id: str
    title: str
    source: str
    evidence_type: str
    event_timestamp: Optional[datetime] = None
    original_timezone: Optional[str] = None
    collected_at: datetime
    sha256_hash: str
    collector_id: str
    provenance_metadata: dict = Field(default_factory=dict)
    integrity_status: str
    is_demo: bool = True


class AuditLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    actor: str
    action: str
    target_type: str
    target_id: str
    timestamp: datetime
    result: str
    metadata_json: dict = Field(default_factory=dict)
