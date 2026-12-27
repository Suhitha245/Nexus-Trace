from fastapi.testclient import TestClient

from app.main import app
from tests.helpers import get_auth_headers


def test_approval_package_and_benchmark_suite():
    with TestClient(app) as client:
        h = get_auth_headers(client, "Administrator")
        client.post("/api/simulator/reset", headers=h)
        client.post("/api/incidents/INC-001/investigate", headers=h)
        client.post("/api/incidents/INC-001/passports", headers=h)

        rep = client.post("/api/incidents/INC-001/reports", headers=h)
        assert rep.status_code == 200
        rid = rep.json()["report_id"]

        pkg = client.get(f"/api/reports/{rid}/approval-package", headers=h)
        assert pkg.status_code == 200
        pkg_body = pkg.json()
        assert pkg_body["package_type"] == "NEXUS-TRACE_FORENSIC_APPROVAL_PACKAGE"
        assert pkg_body["passport_verification_reference"] is not None

        bench = client.post("/api/benchmark/run", headers=h)
        assert bench.status_code == 200
        b_body = bench.json()
        assert b_body["total_bundles"] == 4
        assert b_body["completed_bundles"] == 4
        assert b_body["unsupported_conclusion_count"] == 0
        assert b_body["total_execution_errors"] == 0

        client.post("/api/simulator/reset", headers=h)
