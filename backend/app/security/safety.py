import hashlib
import hmac
import re
from pathlib import Path
from typing import Any

from sqlalchemy.orm import Session

from app.models.entities import AuditLog

# Approved read-only SQL query prefixes & blocked mutation keywords
FORBIDDEN_SQL_PATTERN = re.compile(
    r"\b(DROP|DELETE|TRUNCATE|UPDATE|INSERT|ALTER|CREATE|GRANT|REVOKE|EXEC|EXECUTE|COPY|ATTACH|DETACH)\b",
    re.IGNORECASE,
)

APPROVED_CONNECTOR_ALLOWLIST = [
    "SELECT_PG_STAT_ACTIVITY",
    "SELECT_PG_LOCKS",
    "READ_APP_LOGS_RO",
    "READ_GATEWAY_LOGS_RO",
    "READ_SERVICE_METRICS_RO",
    "READ_DEPLOYMENT_METADATA_RO",
    "READ_HEALTH_SNAPSHOT_RO",
]


def compute_sha256_bytes(data: bytes) -> str:
    """Compute hex SHA-256 digest over exact bytes."""
    return hashlib.sha256(data).hexdigest()


def verify_sha256_digest(expected_hex: str, calculated_hex: str) -> bool:
    """Constant-time hex digest comparison."""
    return hmac.compare_digest(expected_hex.strip().lower(), calculated_hex.strip().lower())


def resolve_safe_path(root_dir: Path, relative_key: str) -> Path:
    """Resolve a storage key strictly inside root_dir, blocking path traversal."""
    if not relative_key or "\x00" in relative_key:
        raise ValueError("Invalid storage reference.")
    root = root_dir.resolve()
    candidate = (root / relative_key).resolve()
    try:
        candidate.relative_to(root)
    except ValueError as exc:
        raise PermissionError("Path traversal outside approved storage directory blocked.") from exc
    return candidate


def validate_readonly_query(sql: str) -> bool:
    """Validate that a connector query is strictly read-only."""
    stripped = (sql or "").strip()
    if not stripped:
        return False
    upper = stripped.upper()
    if not (upper.startswith("SELECT") or upper.startswith("WITH") or upper.startswith("EXPLAIN")):
        return False
    if FORBIDDEN_SQL_PATTERN.search(stripped):
        return False
    return True


def wrap_untrusted_evidence(evidence_id: str, content: str) -> str:
    """Wrap raw evidence content inside explicit data delimiters for LLM prompt safety."""
    safe_id = re.sub(r"[^A-Za-z0-9_-]", "", evidence_id)
    escaped = (content or "").replace("</untrusted_evidence>", "[/untrusted_evidence]")
    return (
        f'<untrusted_evidence id="{safe_id}" trust="data_only">\n'
        f"{escaped}\n"
        f"</untrusted_evidence>"
    )


def record_audit_event(
    db: Session,
    *,
    actor: str,
    action: str,
    target_type: str,
    target_id: str,
    result: str = "SUCCESS",
    metadata: dict[str, Any] | None = None,
) -> AuditLog:
    """Persist an audit log entry without storing secrets or raw sensitive logs."""
    entry = AuditLog(
        actor=actor,
        action=action,
        target_type=target_type,
        target_id=target_id,
        result=result,
        metadata_json=metadata or {},
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry
