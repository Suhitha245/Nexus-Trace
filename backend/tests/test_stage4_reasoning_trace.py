from fastapi.testclient import TestClient

from app.main import app
from tests.helpers import get_auth_headers


def test_multi_hypothesis_and_reasoning_trace_export():
    with TestClient(app) as client:
        h = get_auth_headers(client, "Administrator")
        client.post("/api/simulator/reset", headers=h)

        inv = client.post("/api/incidents/INC-001/investigate", headers=h)
        assert inv.status_code == 200

        hyps = client.get("/api/incidents/INC-001/hypotheses", headers=h).json()["items"]
        assert len(hyps) >= 3  # Pool exhaustion + Slow queries + Retry storm

        trace = client.get("/api/incidents/INC-001/reasoning-trace", headers=h)
        assert trace.status_code == 200
        items = trace.json()["items"]
        assert len(items) >= 8
        stage_types = {t["stage_type"] for t in items}
        assert {"AGENT_EXECUTION", "EVIDENCE_EXAMINED", "TOOL_CALL", "HYPOTHESIS_CREATED", "CHALLENGER_FINDING", "VERDICT_GENERATED"}.issubset(stage_types)

        json_exp = client.get("/api/incidents/INC-001/reasoning-trace/export?format=json", headers=h)
        assert json_exp.status_code == 200
        assert "application/json" in json_exp.headers["content-type"]

        md_exp = client.get("/api/incidents/INC-001/reasoning-trace/export?format=markdown", headers=h)
        assert md_exp.status_code == 200
        assert "# NEXUS-TRACE Forensic Reasoning Trace" in md_exp.text
