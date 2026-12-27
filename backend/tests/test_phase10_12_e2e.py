from fastapi.testclient import TestClient

from app.main import app
from tests.helpers import get_auth_headers


def test_full_11_stage_end_to_end_workflow():
    with TestClient(app) as client:
        h = get_auth_headers(client, "Administrator")
        reset = client.post("/api/simulator/reset", headers=h)
        assert reset.status_code == 200

        ov = client.get("/api/dashboard/overview", headers=h)
        assert ov.status_code == 200
        assert ov.json()["counts"]["evidence_collected"] == 6

        ev = client.get("/api/evidence/EVD-001", headers=h)
        assert ev.status_code == 200
        assert ev.json()["integrity_status"] == "PENDING"

        ver = client.post("/api/evidence/EVD-001/verify", headers=h)
        assert ver.status_code == 200
        assert ver.json()["result"] == "VERIFIED"

        tl = client.get("/api/incidents/INC-001/timeline", headers=h)
        assert tl.status_code == 200
        assert len(tl.json()["events"]) == 6

        g = client.get("/api/incidents/INC-001/graph", headers=h)
        assert g.status_code == 200
        assert g.json()["summary"]["node_count"] >= 12

        inv = client.post("/api/incidents/INC-001/investigate", headers=h)
        assert inv.status_code == 200
        assert inv.json()["status"] == "COMPLETED"

        hyps = client.get("/api/incidents/INC-001/hypotheses", headers=h).json()["items"]
        chals = client.get("/api/incidents/INC-001/challenges", headers=h).json()["items"]
        verdict = client.get("/api/incidents/INC-001/verdict", headers=h).json()
        assert len(hyps) >= 2
        assert len(chals) == 1
        assert verdict["outcome"] in ("SUPPORTED", "PARTIALLY_SUPPORTED")

        rep = client.post("/api/incidents/INC-001/reports", headers=h)
        assert rep.status_code == 200
        report_id = rep.json()["report_id"]
        assert len(rep.json()["sha256_hash"]) == 64

        preview = client.get(f"/api/reports/{report_id}", headers=h)
        assert preview.status_code == 200
        assert "executive_summary" in preview.json()["content"]

        dl = client.get(f"/api/reports/{report_id}/download", headers=h)
        assert dl.status_code == 200
        assert dl.headers["content-type"] == "application/pdf"
        assert dl.content.startswith(b"%PDF-")

        audit = client.get("/api/audit-logs?page_size=100", headers=h).json()["items"]
        actions = {a["action"] for a in audit}
        assert {
            "VERIFY_EVIDENCE_INTEGRITY",
            "START_INVESTIGATION",
            "COMPLETE_INVESTIGATION",
            "GENERATE_REPORT",
            "DOWNLOAD_REPORT",
        }.issubset(actions)

        client.post("/api/simulator/reset", headers=h)
