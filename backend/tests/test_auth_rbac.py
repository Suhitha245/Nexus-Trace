from datetime import timedelta

from fastapi.testclient import TestClient
from sqlalchemy import delete, select

from app.config import get_settings
from app.database.session import SessionLocal
from app.main import app
from app.models.entities import LoginAudit, User, UserSession
from app.security.auth import utcnow


def _login(client: TestClient, identifier: str, password: str, remember_me: bool = False):
    return client.post(
        "/api/auth/login",
        json={"identifier": identifier, "password": password, "remember_me": remember_me},
    )


def test_unauthenticated_requests_rejected():
    with TestClient(app) as client:
        assert client.get("/api/dashboard/overview").status_code == 401
        assert client.get("/api/evidence").status_code == 401
        assert client.post("/api/incidents/INC-001/investigate").status_code == 401


def test_demo_login_by_username_and_email_and_logout():
    settings = get_settings()
    with TestClient(app) as client:
        # Clear any prior rate-limit entries
        with SessionLocal() as db:
            db.execute(delete(LoginAudit))
            db.commit()

        # Username login
        r1 = _login(client, "investigator_demo", settings.demo_investigator_password)
        assert r1.status_code == 200
        assert r1.json()["user"]["role"] == "Investigator"
        token = r1.json()["access_token"]

        # /me works with bearer
        me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert me.status_code == 200
        assert me.json()["user"]["username"] == "investigator_demo"

        # Logout invalidates session
        out = client.post("/api/auth/logout", headers={"Authorization": f"Bearer {token}"})
        assert out.status_code == 200
        me2 = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert me2.status_code == 401

        # Email login
        r2 = _login(client, "admin.demo@nexus-trace.local", settings.demo_admin_password)
        assert r2.status_code == 200
        assert r2.json()["user"]["role"] == "Administrator"


def test_invalid_login_unknown_user_and_rate_limiting():
    with TestClient(app) as client:
        with SessionLocal() as db:
            db.execute(delete(LoginAudit))
            db.commit()

        # Unknown user
        bad1 = _login(client, "nobody_here", "WrongPass@123")
        assert bad1.status_code == 401

        # Brute-force rate limit after 5 failed attempts
        for _ in range(5):
            _login(client, "viewer_demo", "WrongPass@123")
        locked = _login(client, "viewer_demo", "WrongPass@123")
        assert locked.status_code == 429

        with SessionLocal() as db:
            db.execute(delete(LoginAudit))
            db.commit()


def test_registration_duplicates_and_viewer_role_enforcement():
    with TestClient(app) as client:
        with SessionLocal() as db:
            db.execute(delete(User).where(User.username == "new_analyst"))
            db.commit()

        reg = client.post(
            "/api/auth/register",
            json={
                "full_name": "New Analyst",
                "username": "new_analyst",
                "email": "new.analyst@example.com",
                "password": "StrongPass@2026!",
                "confirm_password": "StrongPass@2026!",
            },
        )
        assert reg.status_code == 201
        assert reg.json()["user"]["role"] == "Viewer"

        # Duplicate username
        dup_u = client.post(
            "/api/auth/register",
            json={
                "full_name": "Other",
                "username": "new_analyst",
                "email": "other@example.com",
                "password": "StrongPass@2026!",
                "confirm_password": "StrongPass@2026!",
            },
        )
        assert dup_u.status_code == 409

        # Duplicate email
        dup_e = client.post(
            "/api/auth/register",
            json={
                "full_name": "Other",
                "username": "other_user",
                "email": "new.analyst@example.com",
                "password": "StrongPass@2026!",
                "confirm_password": "StrongPass@2026!",
            },
        )
        assert dup_e.status_code == 409

        # Change password & forgot password honest behavior
        login_res = _login(client, "new_analyst", "StrongPass@2026!")
        tok = login_res.json()["access_token"]
        cp = client.post(
            "/api/auth/change-password",
            headers={"Authorization": f"Bearer {tok}"},
            json={
                "current_password": "StrongPass@2026!",
                "new_password": "UpdatedPass@2026!",
                "confirm_password": "UpdatedPass@2026!",
            },
        )
        assert cp.status_code == 200

        fp = client.post("/api/auth/forgot-password", json={"email": "new.analyst@example.com"})
        assert fp.status_code == 501

        with SessionLocal() as db:
            db.execute(delete(User).where(User.username == "new_analyst"))
            db.commit()


def test_rbac_permissions_and_session_expiration():
    settings = get_settings()
    with TestClient(app) as client:
        with SessionLocal() as db:
            db.execute(delete(LoginAudit))
            db.commit()

        v_tok = _login(client, "viewer_demo", settings.demo_viewer_password).json()["access_token"]
        i_tok = _login(client, "investigator_demo", settings.demo_investigator_password).json()["access_token"]
        a_tok = _login(client, "admin_demo", settings.demo_admin_password).json()["access_token"]

        # Viewer can read dashboard & evidence, but CANNOT run agents, verify, use copilot, or read audit logs
        assert client.get("/api/dashboard/overview", headers={"Authorization": f"Bearer {v_tok}"}).status_code == 200
        assert client.post("/api/incidents/INC-001/investigate", headers={"Authorization": f"Bearer {v_tok}"}).status_code == 403
        assert client.post("/api/evidence/EVD-001/verify", headers={"Authorization": f"Bearer {v_tok}"}).status_code == 403
        assert client.post("/api/copilot/chat", headers={"Authorization": f"Bearer {v_tok}"}, json={"message": "hi"}).status_code == 403
        assert client.get("/api/audit-logs", headers={"Authorization": f"Bearer {v_tok}"}).status_code == 403

        # Investigator can verify integrity & use copilot, but CANNOT reset demo or read admin audit logs
        assert client.post("/api/evidence/EVD-001/verify", headers={"Authorization": f"Bearer {i_tok}"}).status_code == 200
        assert client.post("/api/simulator/reset", headers={"Authorization": f"Bearer {i_tok}"}).status_code == 403
        assert client.get("/api/audit-logs", headers={"Authorization": f"Bearer {i_tok}"}).status_code == 403

        # Administrator can read audit logs & reset demo
        assert client.get("/api/audit-logs", headers={"Authorization": f"Bearer {a_tok}"}).status_code == 200
        assert client.post("/api/simulator/reset", headers={"Authorization": f"Bearer {a_tok}"}).status_code == 200

        # Expired session is rejected
        with SessionLocal() as db:
            for s in db.scalars(select(UserSession)):
                s.expires_at = utcnow() - timedelta(minutes=5)
            db.commit()
        assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {a_tok}"}).status_code == 401
