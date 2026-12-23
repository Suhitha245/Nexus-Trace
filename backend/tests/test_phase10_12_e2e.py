from fastapi.testclient import TestClient

from app.main import app


def test_full_11_stage_end_to_end_workflow():
    with TestClient(app) as client:
        # 1. Reset to clean baseline INC-001
        reset = client.post("/api/simulator/reset")
        assert reset.status_code == 200

        # 2. Dashboard & services
        ov = client.get("/api/dashboard/overview")
        assert ov.status_code == 200
        assert ov.json()["counts"]["evidence_collected"] == 6

        # 3. Inspect evidence
        ev = client.get("/api/evidence/EVD-001")
        assert ev.status_code == 200
        assert ev.json()["integrity_status"] == "PENDING"

        # 4. Verify integrity (genuine SHA-256)
        ver = client.post("/api/evidence/EVD-001/verify")
        assert ver.status_code == 200
        assert ver.json()["result"] == "VERIFIED"

        # 5. Timeline reconstruction
        tl = client.get("/api/incidents/INC-001/timeline")
        assert tl.status_code == 200
        assert len(tl.json()["events"]) == 6

        # 6. Relationship graph
        g = client.get("/api/incidents/INC-001/graph")
        assert g.status_code == 200
        assert g.json()["summary"]["node_count"] >= 12

        # 7. Run 8-agent LangGraph investigation
        inv = client.post("/api/incidents/INC-001/investigate")
        assert inv.status_code == 200
        assert inv.json()["status"] == "COMPLETED"

        # 8. Confirm hypotheses, challenger & verdict
        hyps = client.get("/api/incidents/INC-001/hypotheses").json()["items"]
        chals = client.get("/api/incidents/INC-001/challenges").json()["items"]
        verdict = client.get("/api/incidents/INC-001/verdict").json()
        assert len(hyps) >= 2
        assert len(chals) == 1
        assert verdict["outcome"] in ("SUPPORTED", "PARTIALLY_SUPPORTED")

        # 9. Generate forensic PDF report
        rep = client.post("/api/incidents/INC-001/reports")
        assert rep.status_code == 200
        report_id = rep.json()["report_id"]
        assert len(rep.json()["sha256_hash"]) == 64

        # 10. Preview & download real PDF bytes
        preview = client.get(f"/api/reports/{report_id}")
        assert preview.status_code == 200
        assert "executive_summary" in preview.json()["content"]

        dl = client.get(f"/api/reports/{report_id}/download")
        assert dl.status_code == 200
        assert dl.headers["content-type"] == "application/pdf"
        assert dl.content.startswith(b"%PDF-")

        # 11. Audit logs contain complete lifecycle
        audit = client.get("/api/audit-logs?page_size=100").json()["items"]
        actions = {a["action"] for a in audit}
        assert {
            "VERIFY_EVIDENCE_INTEGRITY",
            "START_INVESTIGATION",
            "COMPLETE_INVESTIGATION",
            "GENERATE_REPORT",
            "DOWNLOAD_REPORT",
        }.issubset(actions)

        # Clean baseline for live demo
        client.post("/api/simulator/reset")
