from fastapi.testclient import TestClient


def test_health_get_returns_ok(client: TestClient):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


def test_health_head_is_allowed(client: TestClient):
    resp = client.head("/api/health")
    assert resp.status_code == 200
