from fastapi.testclient import TestClient

from app.engines.detection_engine import detect_anomalies_from_metrics
from app.main import app


def test_detection_engine_flags_pool_exhaustion_and_latency():
    findings = detect_anomalies_from_metrics([
        {"service": "PostgreSQL", "response_time_ms": 1890, "db_pool_utilization": 0.99},
        {"service": "Payment Service", "response_time_ms": 2340, "error_rate": 0.11},
        {"service": "Inventory Service", "response_time_ms": 110, "error_rate": 0.0},
    ])
    names = {f["service"] for f in findings}
    assert "PostgreSQL" in names
    assert "Payment Service" in names
    assert "Inventory Service" not in names


def test_baseline_seeded_dashboard_and_evidence():
    with TestClient(app) as client:
        reset = client.post("/api/simulator/reset")
        assert reset.status_code == 200

        ov = client.get("/api/dashboard/overview")
        assert ov.status_code == 200
        body = ov.json()
        assert body["environment_mode"] == "DEMO ENVIRONMENT"
        assert body["counts"]["monitored_services"] == 5
        assert body["counts"]["active_incidents"] == 1
        assert body["counts"]["evidence_collected"] == 6
        assert body["counts"]["ai_agent_roles"] == 8
        # Never claim VERIFIED before explicit verification
        assert body["integrity_summary"]["verified"] == 0
        assert body["integrity_summary"]["pending"] == 6

        ev_list = client.get("/api/evidence")
        assert ev_list.status_code == 200
        assert ev_list.json()["total"] == 6

        detail = client.get("/api/evidence/EVD-001")
        assert detail.status_code == 200
        ev_body = detail.json()
        assert len(ev_body["sha256_hash"]) == 64
        assert "content_reference" not in ev_body  # Never expose internal path

        raw = client.get("/api/evidence/EVD-001/raw")
        assert raw.status_code == 200
        assert "too many clients" in raw.text


def test_trigger_all_scenarios_no_ground_truth_leak():
    with TestClient(app) as client:
        scens = client.get("/api/simulator/scenarios")
        assert scens.status_code == 200
        keys = [s["scenario_key"] for s in scens.json()["scenarios"]]
        assert set(keys) == {
            "db_pool_saturation",
            "network_latency",
            "faulty_deployment",
            "inventory_overload",
        }
        assert "expected_cause" not in scens.text

        for key in keys:
            res = client.post(f"/api/simulator/scenarios/{key}/trigger")
            assert res.status_code == 200
            assert "expected_cause" not in res.text
            assert len(res.json()["evidence_ids"]) >= 4

        # Reset back to clean baseline INC-001
        client.post("/api/simulator/reset")
