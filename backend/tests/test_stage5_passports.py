import copy
from fastapi.testclient import TestClient

from app.main import app
from tests.helpers import get_auth_headers


def test_trust_passport_generation_verification_and_tamper_detection():
    with TestClient(app) as client:
        h = get_auth_headers(client, "Administrator")
        client.post("/api/simulator/reset", headers=h)
        client.post("/api/incidents/INC-001/investigate", headers=h)

        gen = client.post("/api/incidents/INC-001/passports", headers=h)
        assert gen.status_code == 200
        pkg = gen.json()
        pid = pkg["passport_id"]
        assert len(pkg["manifest_sha256"]) == 64
        assert pkg["verification"]["manifest_integrity"] == "VERIFIED"
        assert pkg["verification"]["evidence_hash_consistency"] == "VERIFIED"
        assert pkg["verification"]["evidence_provenance_completeness"] == "COMPLETE"

        # JSON & PDF downloads
        dl_json = client.get(f"/api/passports/{pid}/download?format=json", headers=h)
        assert dl_json.status_code == 200
        dl_pdf = client.get(f"/api/passports/{pid}/download?format=pdf", headers=h)
        assert dl_pdf.status_code == 200
        assert dl_pdf.content.startswith(b"%PDF-")

        # Tampered manifest detected
        tampered = copy.deepcopy(pkg)
        tampered["manifest"]["incident"]["title"] = "TAMPERED TITLE"
        ver_bad = client.post("/api/passports/verify", headers=h, json={"package": tampered})
        assert ver_bad.status_code == 200
        assert ver_bad.json()["manifest_integrity"] == "MISMATCH"
        assert ver_bad.json()["overall_valid"] is False

        # Missing evidence detected
        missing_ev = copy.deepcopy(pkg)
        missing_ev["manifest"]["evidence_manifest"] = []
        ver_missing = client.post("/api/passports/verify", headers=h, json={"package": missing_ev})
        assert ver_missing.status_code == 200
        assert ver_missing.json()["evidence_hash_consistency"] == "MISSING"
