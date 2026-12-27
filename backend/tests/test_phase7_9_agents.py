from fastapi.testclient import TestClient

from app.config import get_settings
from app.main import app
from app.security.safety import resolve_safe_path
from tests.helpers import get_auth_headers


def test_full_8_agent_investigation_db_pool_saturation():
    with TestClient(app) as client:
        h = get_auth_headers(client, "Administrator")
        client.post("/api/simulator/reset", headers=h)

        res = client.post("/api/incidents/INC-001/investigate", headers=h)
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "COMPLETED"
        exec_id = body["execution_id"]

        agents_res = client.get(f"/api/investigations/{exec_id}/agents", headers=h)
        assert agents_res.status_code == 200
        agents = agents_res.json()["agents"]
        assert len(agents) == 8
        assert all(a["execution_status"] == "COMPLETED" for a in agents)

        hyps = client.get("/api/incidents/INC-001/hypotheses", headers=h).json()["items"]
        assert len(hyps) >= 2
        ev_ids = {e["evidence_id"] for e in client.get("/api/evidence", headers=h).json()["items"]}
        for hyp in hyps:
            assert set(hyp["supporting_evidence"]).issubset(ev_ids)

        chals = client.get("/api/incidents/INC-001/challenges", headers=h).json()["items"]
        assert len(chals) == 1
        assert len(chals[0]["challenge_questions"]) >= 2

        verdict = client.get("/api/incidents/INC-001/verdict", headers=h).json()
        assert verdict["outcome"] in ("SUPPORTED", "PARTIALLY_SUPPORTED")
        assert verdict["leading_hypothesis_id"] == hyps[0]["hypothesis_id"]

        graph = client.get("/api/incidents/INC-001/graph", headers=h).json()
        assert any(n["type"] == "Hypothesis" for n in graph["nodes"])
        assert any(e["relationship_type"] == "SUPPORTS" for e in graph["edges"])


def test_inconclusive_verdict_on_conflicting_and_missing_timestamp_scenario():
    with TestClient(app) as client:
        h = get_auth_headers(client, "Administrator")
        client.post("/api/simulator/reset", headers=h)
        trig = client.post("/api/simulator/scenarios/inventory_overload/trigger", headers=h)
        inc_id = trig.json()["incident_id"]

        res = client.post(f"/api/incidents/{inc_id}/investigate", headers=h)
        assert res.status_code == 200
        verdict = res.json()["verdict"]
        assert verdict["outcome"] == "INCONCLUSIVE"
        client.post("/api/simulator/reset", headers=h)


def test_integrity_mismatch_gate_forces_inconclusive():
    with TestClient(app) as client:
        h = get_auth_headers(client, "Administrator")
        client.post("/api/simulator/reset", headers=h)
        settings = get_settings()
        target = resolve_safe_path(settings.evidence_root, "INC-001/EVD-001.log")
        original = target.read_bytes()
        try:
            target.write_bytes(original + b"\nTAMPERED")
            res = client.post("/api/incidents/INC-001/investigate", headers=h)
            assert res.status_code == 200
            verdict = res.json()["verdict"]
            assert verdict["outcome"] == "INCONCLUSIVE"
            assert verdict["integrity_summary"]["mismatched"] == 1
        finally:
            target.write_bytes(original)
            client.post("/api/simulator/reset", headers=h)
