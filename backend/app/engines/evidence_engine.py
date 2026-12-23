from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

from app.config import get_settings
from app.security.safety import compute_sha256_bytes, resolve_safe_path


def _safe_filename_segment(value: str) -> str:
    return re.sub(r"[^A-Za-z0-9_-]", "_", value)


def store_evidence_bytes(
    incident_id: str,
    evidence_id: str,
    content: bytes,
    extension: str = "json",
    storage_root: Path | None = None,
) -> tuple[str, str]:
    """
    Persist raw evidence bytes inside the sandboxed evidence store.
    Returns (relative_key, sha256_hex_digest).
    """
    root = (storage_root or get_settings().evidence_root).resolve()
    safe_inc = _safe_filename_segment(incident_id)
    safe_evd = _safe_filename_segment(evidence_id)
    safe_ext = re.sub(r"[^a-z0-9]", "", extension.lower()) or "txt"
    relative_key = f"{safe_inc}/{safe_evd}.{safe_ext}"

    target = resolve_safe_path(root, relative_key)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(content)

    digest = compute_sha256_bytes(content)
    return relative_key, digest


def read_evidence_bytes(relative_key: str, storage_root: Path | None = None) -> bytes:
    """Safely read exact stored evidence bytes from the sandboxed store."""
    root = (storage_root or get_settings().evidence_root).resolve()
    target = resolve_safe_path(root, relative_key)
    if not target.exists() or not target.is_file():
        raise FileNotFoundError(f"Stored evidence file not found for key '{relative_key}'.")
    return target.read_bytes()


def format_evidence_preview(raw_bytes: bytes, max_chars: int = 1200) -> str:
    text = raw_bytes.decode("utf-8", errors="replace")
    try:
        parsed = json.loads(text)
        pretty = json.dumps(parsed, indent=2)
        return pretty[:max_chars] + ("\n... [truncated preview]" if len(pretty) > max_chars else "")
    except Exception:
        return text[:max_chars] + ("\n... [truncated preview]" if len(text) > max_chars else "")


def build_provenance(
    *,
    source: str,
    connector: str,
    query_id: str,
    is_demo: bool,
    extra: dict[str, Any] | None = None,
) -> dict[str, Any]:
    return {
        "source": source,
        "connector": connector,
        "access_mode": "READ_ONLY",
        "approved_query_id": query_id,
        "is_demo": is_demo,
        "data_label": "DEMO" if is_demo else "LIVE",
        **(extra or {}),
    }
