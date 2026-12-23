from fastapi.testclient import TestClient

from app.config import get_settings
from app.main import app
from app.security.safety import resolve_safe_path


def test_full_8_agent_investigation_db_pool_saturation():
    with TestClient(app) as client:
        client.post("/api/simulator/reset")

        res = client.post("/api/incidents/INC-001/investigate")
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "COMPLETED"
        exec_id = body["execution_id"]

        # Verify all 8 agents executed
        agents_res = client.get(f"/api/investigations/{exec_id}/agents")
        assert agents_res.status_code == 200
        agents = agents_res.json()["agents"]
        assert len(agents) == 8
        assert all(a["execution_status"] == "COMPLETED" for a in agents)

        # Verify competing hypotheses cite valid EVD IDs
        hyps = client.get("/api/incidents/INC-001/hypotheses").json()["items"]
        assert len(hyps) >= 2
        ev_ids = {e["evidence_id"] for e in client.get("/api/evidence").json()["items"]}
        for h in hyps:
            assert set(h["supporting_evidence"]).issubset(ev_ids)

        # Challenger ran independently
        chals = client.get("/api/incidents/INC-001/challenges").json()["items"]
        assert len(chals) == 1
        assert len(chals[0]["challenge_questions"]) >= 2

        # Verdict produced
        verdict = client.get("/api/incidents/INC-001/verdict").json()
        assert verdict["outcome"] in ("SUPPORTED", "PARTIALLY_SUPPORTED")
        assert verdict["leading_hypothesis_id"] == hyps[0]["hypothesis_id"]

        # Graph now includes Hypothesis nodes & SUPPORTS edges
        graph = client.get("/api/incidents/INC-001/graph").json()
        assert any(n["type"] == "Hypothesis" for n in graph["nodes"])
        assert any(e["relationship_type"] == "SUPPORTS" for e in graph["edges"])


def test_inconclusive_verdict_on_conflicting_and_missing_timestamp_scenario():
    with TestClient(app) as client:
        client.post("/api/simulator/reset")
        trig = client.post("/api/simulator/scenarios/inventory_overload/trigger")
        inc_id = trig.json()["incident_id"]

        res = client.post(f"/api/incidents/{inc_id}/investigate")
        assert res.status_code == 200
        verdict = res.json()["verdict"]
        # Conflicting cache metrics + missing timestamp MUST yield INCONCLUSIVE
        assert verdict["outcome"] == "INCONCLUSIVE"
        client.post("/api/simulator/reset")


def test_integrity_mismatch_gate_forces_inconclusive():
    with TestClient(app) as client:
        client.post("/api/simulator/reset")
        settings = get_settings()
        target = resolve_safe_path(settings.evidence_root, "INC-001/EVD-001.log")
        original = target.read_bytes()
        try:
            target.write_bytes(original + b"\nTAMPERED")
            res = client.post("/api/incidents/INC-001/investigate")
            assert res.status_code == 200
            verdict = res.json()["verdict"]
            assert verdict["outcome"] == "INCONCLUSIVE"
            assert verdict["integrity_summary"]["mismatched"] == 1
        finally:
            target.write_bytes(original)
            client.post("/api/simulator/reset")
