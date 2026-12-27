from fastapi.testclient import TestClient

from app.engines.detection_engine import detect_anomalies_from_metrics
from app.main import app
from tests.helpers import get_auth_headers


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
        h = get_auth_headers(client, "Administrator")
        reset = client.post("/api/simulator/reset", headers=h)
        assert reset.status_code == 200

        ov = client.get("/api/dashboard/overview", headers=h)
        assert ov.status_code == 200
        body = ov.json()
        assert body["environment_mode"] == "DEMO ENVIRONMENT"
        assert body["counts"]["monitored_services"] == 5
        assert body["counts"]["active_incidents"] == 1
        assert body["counts"]["evidence_collected"] == 6
        assert body["counts"]["ai_agent_roles"] == 8
        assert body["integrity_summary"]["verified"] == 0
        assert body["integrity_summary"]["pending"] == 6

        ev_list = client.get("/api/evidence", headers=h)
        assert ev_list.status_code == 200
        assert ev_list.json()["total"] == 6

        detail = client.get("/api/evidence/EVD-001", headers=h)
        assert detail.status_code == 200
        ev_body = detail.json()
        assert len(ev_body["sha256_hash"]) == 64
        assert "content_reference" not in ev_body

        raw = client.get("/api/evidence/EVD-001/raw", headers=h)
        assert raw.status_code == 200
        assert "too many clients" in raw.text


def test_trigger_all_scenarios_no_ground_truth_leak():
    with TestClient(app) as client:
        h = get_auth_headers(client, "Administrator")
        scens = client.get("/api/simulator/scenarios", headers=h)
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
            res = client.post(f"/api/simulator/scenarios/{key}/trigger", headers=h)
            assert res.status_code == 200
            assert "expected_cause" not in res.text
            assert len(res.json()["evidence_ids"]) >= 4

        client.post("/api/simulator/reset", headers=h)
