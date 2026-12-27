import io
from fastapi.testclient import TestClient

from app.main import app
from tests.helpers import get_auth_headers


def test_copilot_suggestions_and_general_chat():
    with TestClient(app) as client:
        h = get_auth_headers(client, "Administrator")
        client.post("/api/simulator/reset", headers=h)

        sug = client.get("/api/copilot/suggestions?incident_id=INC-001", headers=h)
        assert sug.status_code == 200
        assert len(sug.json()["suggestions"]) >= 7

        general = client.post(
            "/api/copilot/chat",
            headers=h,
            json={"message": "Give me an overview of active incidents"},
        )
        assert general.status_code == 200
        body = general.json()
        assert body["conversation_id"].startswith("CONV-")
        assert "INC-001" in body["answer"]
        assert body["agents_used"][0]["name"] == "Sentinel Agent"


def test_copilot_incident_evidence_citations_and_history_crud():
    with TestClient(app) as client:
        h = get_auth_headers(client, "Administrator")
        client.post("/api/simulator/reset", headers=h)
        client.post("/api/incidents/INC-001/investigate", headers=h)

        chat = client.post(
            "/api/copilot/chat",
            headers=h,
            json={
                "incident_id": "INC-001",
                "message": "Why did the database connection pool fail? Compare EVD-001 and EVD-002.",
            },
        )
        assert chat.status_code == 200
        res = chat.json()
        conv_id = res["conversation_id"]
        msg_id = res["message_id"]

        cited_ids = {e["evidence_id"] for e in res["evidence_references"]}
        assert {"EVD-001", "EVD-002"}.issubset(cited_ids)
        assert any(a["name"] == "Evidence Collector Agent" for a in res["agents_used"])

        turn2 = client.post(
            "/api/copilot/chat",
            headers=h,
            json={
                "conversation_id": conv_id,
                "incident_id": "INC-001",
                "message": "Compare the leading hypotheses and tell me if the investigation is conclusive.",
            },
        )
        assert turn2.status_code == 200
        assert len(turn2.json()["hypotheses"]) >= 2

        listed = client.get("/api/copilot/conversations", headers=h).json()["items"]
        assert any(c["id"] == conv_id for c in listed)

        detail = client.get(f"/api/copilot/conversations/{conv_id}", headers=h).json()
        assert len(detail["messages"]) == 4

        patch = client.patch(
            f"/api/copilot/conversations/{conv_id}",
            headers=h,
            json={"title": "INC-001 Pool Forensics"},
        )
        assert patch.status_code == 200
        assert patch.json()["title"] == "INC-001 Pool Forensics"

        fb = client.post(
            "/api/copilot/feedback",
            headers=h,
            json={"message_id": msg_id, "rating": "helpful"},
        )
        assert fb.status_code == 200
        assert fb.json()["status"] == "recorded"

        deleted = client.delete(f"/api/copilot/conversations/{conv_id}", headers=h)
        assert deleted.status_code == 200
        assert deleted.json()["deleted"] is True


def test_copilot_attachment_upload_and_inconclusive_handling():
    with TestClient(app) as client:
        h = get_auth_headers(client, "Administrator")
        client.post("/api/simulator/reset", headers=h)
        trig = client.post("/api/simulator/scenarios/inventory_overload/trigger", headers=h)
        inc_id = trig.json()["incident_id"]
        client.post(f"/api/incidents/{inc_id}/investigate", headers=h)

        res = client.post(
            "/api/copilot/chat",
            headers=h,
            json={
                "incident_id": inc_id,
                "message": "Is the investigation conclusive? Identify any timeline gaps.",
            },
        )
        assert res.status_code == 200
        assert "INCONCLUSIVE" in res.json()["answer"]

        up = client.post(
            "/api/copilot/chat/upload",
            headers=h,
            data={"incident_id": inc_id, "message": "Inspect this attached log"},
            files={"file": ("sample.log", io.BytesIO(b"ERROR timeout on inventory-service"), "text/plain")},
        )
        assert up.status_code == 200
        assert "untrusted data" in up.json()["answer"].lower()

        bad = client.post(
            "/api/copilot/chat/upload",
            headers=h,
            data={"message": "Inspect exe"},
            files={"file": ("evil.exe", io.BytesIO(b"MZ"), "application/octet-stream")},
        )
        assert bad.status_code == 400

        client.post("/api/simulator/reset", headers=h)
