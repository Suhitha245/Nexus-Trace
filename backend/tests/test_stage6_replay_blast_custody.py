from fastapi.testclient import TestClient

from app.main import app
from tests.helpers import get_auth_headers


def test_chain_of_custody_replay_and_blast_radius():
    with TestClient(app) as client:
        h = get_auth_headers(client, "Administrator")
        client.post("/api/simulator/reset", headers=h)

        # View & verify EVD-001 -> populates Chain of Custody
        client.get("/api/evidence/EVD-001", headers=h)
        client.post("/api/evidence/EVD-001/verify", headers=h)
        custody = client.get("/api/evidence/EVD-001/custody", headers=h)
        assert custody.status_code == 200
        c_body = custody.json()
        assert c_body["original_hash"] == c_body["current_hash"]
        assert c_body["version_changed"] is False
        assert len(c_body["access_history"]) >= 2

        # Replay frames
        client.post("/api/incidents/INC-001/investigate", headers=h)
        rep = client.get("/api/incidents/INC-001/replay", headers=h)
        assert rep.status_code == 200
        assert len(rep.json()["frames"]) == 8

        # Blast radius
        br = client.get("/api/incidents/INC-001/blast-radius?target_service=PostgreSQL", headers=h)
        assert br.status_code == 200
        br_body = br.json()
        assert "Payment Service" in br_body["direct_dependents"]
        assert "Order Service" in br_body["indirect_dependents"]
        assert "API Gateway" in br_body["indirect_dependents"]
