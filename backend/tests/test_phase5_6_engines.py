from fastapi.testclient import TestClient

from app.config import get_settings
from app.main import app
from app.security.safety import resolve_safe_path


def test_verify_integrity_verified_and_tampered_mismatch():
    with TestClient(app) as client:
        client.post("/api/simulator/reset")

        # 1. Real verification succeeds -> VERIFIED
        ok_res = client.post("/api/evidence/EVD-001/verify")
        assert ok_res.status_code == 200
        ok_body = ok_res.json()
        assert ok_body["result"] == "VERIFIED"
        assert ok_body["expected_hash"] == ok_body["calculated_hash"]

        # History persisted
        hist = client.get("/api/integrity/history?evidence_id=EVD-001")
        assert hist.status_code == 200
        assert hist.json()["total"] == 1

        # 2. Tamper stored bytes on disk -> MISMATCH (never falsely VERIFIED)
        settings = get_settings()
        target = resolve_safe_path(settings.evidence_root, "INC-001/EVD-001.log")
        original = target.read_bytes()
        try:
            target.write_bytes(original + b"\nTAMPERED_LINE")
            bad_res = client.post("/api/evidence/EVD-001/verify")
            assert bad_res.status_code == 200
            bad_body = bad_res.json()
            assert bad_body["result"] == "MISMATCH"
            assert bad_body["expected_hash"] != bad_body["calculated_hash"]

            # Audit log records the MISMATCH security event
            sec = client.get("/api/security/status")
            assert sec.status_code == 200
            assert sec.json()["security_event_count"] >= 1
        finally:
            target.write_bytes(original)

        # 3. Missing file -> ERROR
        backup = target.read_bytes()
        target.unlink()
        try:
            err_res = client.post("/api/evidence/EVD-001/verify")
            assert err_res.status_code == 200
            assert err_res.json()["result"] == "ERROR"
        finally:
            target.write_bytes(backup)


def test_timeline_utc_sorting_and_missing_timestamp_isolation():
    with TestClient(app) as client:
        client.post("/api/simulator/reset")

        # Baseline INC-001 timeline sorted ascending
        tl = client.get("/api/incidents/INC-001/timeline")
        assert tl.status_code == 200
        events = tl.json()["events"]
        assert len(events) == 6
        timestamps = [e["timestamp"] for e in events]
        assert timestamps == sorted(timestamps)

        # Ambiguous scenario contains 1 missing timestamp isolated cleanly
        trig = client.post("/api/simulator/scenarios/inventory_overload/trigger")
        inc_id = trig.json()["incident_id"]
        tl2 = client.get(f"/api/incidents/{inc_id}/timeline")
        assert tl2.status_code == 200
        body = tl2.json()
        assert len(body["missing_timestamp_events"]) == 1
        assert body["missing_timestamp_events"][0]["timestamp"] is None

        client.post("/api/simulator/reset")


def test_networkx_relationship_graph():
    with TestClient(app) as client:
        client.post("/api/simulator/reset")
        g = client.get("/api/incidents/INC-001/graph")
        assert g.status_code == 200
        body = g.json()
        assert "never" in body["non_causal_notice"].lower()
        assert body["summary"]["node_count"] >= 12
        node_types = {n["type"] for n in body["nodes"]}
        assert {"Incident", "Service", "Evidence"}.issubset(node_types)
        edge_types = {e["relationship_type"] for e in body["edges"]}
        assert {"ASSOCIATED_WITH", "DEPENDS_ON", "GENERATED_BY"}.issubset(edge_types)
