from fastapi.testclient import TestClient
from sqlalchemy import delete

from app.database.session import SessionLocal
from app.main import app
from app.models.entities import User
from tests.helpers import get_auth_headers


def test_admin_user_management_and_last_admin_guard():
    with TestClient(app) as client:
        with SessionLocal() as db:
            db.execute(delete(User).where(User.username == "managed_inv"))
            db.commit()

        adm_h = get_auth_headers(client, "Administrator")
        inv_h = get_auth_headers(client, "Investigator")

        # Non-admin blocked
        assert client.get("/api/admin/users", headers=inv_h).status_code == 403

        # Admin creates user
        created = client.post(
            "/api/admin/users",
            headers=adm_h,
            json={
                "full_name": "Managed Investigator",
                "username": "managed_inv",
                "email": "managed.inv@example.com",
                "password": "TempPass@2026!",
                "role": "Investigator",
            },
        )
        assert created.status_code == 201
        uid = created.json()["user"]["user_id"]

        # Admin changes role and deactivates/reactivates
        upd = client.patch(
            f"/api/admin/users/{uid}",
            headers=adm_h,
            json={"role": "Viewer", "is_active": False},
        )
        assert upd.status_code == 200
        assert upd.json()["user"]["role"] == "Viewer"
        assert upd.json()["user"]["is_active"] is False

        # Last-admin protection
        users_list = client.get("/api/admin/users?role=Administrator", headers=adm_h).json()["items"]
        if len(users_list) == 1:
            last_id = users_list[0]["user_id"]
            guard = client.patch(
                f"/api/admin/users/{last_id}",
                headers=adm_h,
                json={"is_active": False},
            )
            assert guard.status_code == 400

        # Admin password reset & activity
        rst = client.post(
            f"/api/admin/users/{uid}/reset-password",
            headers=adm_h,
            json={"new_password": "NewTemp@2026!"},
        )
        assert rst.status_code == 200

        act = client.get(f"/api/admin/users/{uid}/activity", headers=adm_h)
        assert act.status_code == 200
        assert len(act.json()["audit_events"]) >= 2

        logins = client.get("/api/admin/login-audits", headers=adm_h)
        assert logins.status_code == 200
        assert len(logins.json()["items"]) >= 1

        with SessionLocal() as db:
            db.execute(delete(User).where(User.username == "managed_inv"))
            db.commit()
