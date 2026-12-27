from fastapi.testclient import TestClient

from app.config import get_settings


def get_auth_headers(client: TestClient, role: str = "Administrator") -> dict[str, str]:
    settings = get_settings()
    creds = {
        "Administrator": ("admin_demo", settings.demo_admin_password),
        "Investigator": ("investigator_demo", settings.demo_investigator_password),
        "Viewer": ("viewer_demo", settings.demo_viewer_password),
    }
    username, password = creds[role]
    res = client.post(
        "/api/auth/login",
        json={"identifier": username, "password": password},
    )
    assert res.status_code == 200, f"Login failed for {username}: {res.text}"
    return {"Authorization": f"Bearer {res.json()['access_token']}"}
