import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


pytestmark = pytest.mark.anyio


async def _client() -> AsyncClient:
    transport = ASGITransport(app=app)
    return AsyncClient(transport=transport, base_url="http://test")


async def _login(client: AsyncClient, email: str = "admin@example.com", role: str = "Admin") -> str:
    response = await client.post("/api/auth/login", json={"email": email, "password": "password123", "role": role})
    assert response.status_code == 200
    return response.json()["token"]


async def test_health() -> None:
    async with await _client() as client:
        response = await client.get("/api/health")
        assert response.status_code == 200
        assert response.json()["status"] == "ok"


async def test_requests_crud_and_bad_id() -> None:
    async with await _client() as client:
        token = await _login(client)
        headers = {"Authorization": f"Bearer {token}"}
        listing = await client.get("/api/requests", headers=headers)
        assert listing.status_code == 200
        assert isinstance(listing.json()["items"], list)
        settings = await client.get("/api/settings", headers=headers)
        category = settings.json()["categories"][0]
        payload = {
            "title": "Printer cannot connect",
            "categoryId": category["id"],
            "subCategoryId": category["subCategories"][0]["id"],
            "priority": "High",
            "description": "The office printer cannot connect from my workstation.",
            "attachments": [{"fileName": "error.txt", "fileType": "text/plain", "fileSize": 128}],
        }
        created = await client.post("/api/requests", json=payload, headers=headers)
        assert created.status_code == 201
        request_id = created.json()["id"]
        patched = await client.patch("/api/requests/" + request_id, json={"status": "In Progress"}, headers=headers)
        assert patched.status_code == 200
        assert patched.json()["request"]["status"] == "In Progress"
        missing = await client.get("/api/requests/bad-id", headers=headers)
        assert missing.status_code == 404


async def test_dashboard_reports_settings_users() -> None:
    async with await _client() as client:
        token = await _login(client)
        headers = {"Authorization": f"Bearer {token}"}
        dashboard = await client.get("/api/dashboard", headers=headers)
        assert dashboard.status_code == 200
        assert dashboard.json()["kpis"]["total"] >= 1
        reports = await client.get("/api/reports", headers=headers)
        assert reports.status_code == 200
        export = await client.get("/api/reports/export", headers=headers)
        assert export.status_code == 200
        assert "Ticket ID" in export.json()["content"]
        users = await client.get("/api/users", headers=headers)
        assert users.status_code == 200
        assert isinstance(users.json(), list)
        category = await client.post("/api/settings/categories", json={"name": "Legal", "subCategories": [{"name": "Contracts"}]}, headers=headers)
        assert category.status_code == 201
        renamed = await client.patch(f"/api/settings/categories/{category.json()['id']}", json={"name": "Legal Ops", "subCategories": [{"name": "Contracts"}]}, headers=headers)
        assert renamed.status_code == 200
        assert renamed.json()["name"] == "Legal Ops"


async def test_employee_boundaries_and_internal_notes() -> None:
    async with await _client() as client:
        employee_token = await _login(client, "employee@example.com", "Employee")
        employee_headers = {"Authorization": f"Bearer {employee_token}"}
        forbidden = await client.get("/api/requests", headers=employee_headers)
        assert forbidden.status_code == 403
        mine = await client.get("/api/requests?mine=true", headers=employee_headers)
        assert mine.status_code == 200
        request_id = mine.json()["items"][0]["id"]
        detail = await client.get(f"/api/requests/{request_id}", headers=employee_headers)
        assert detail.status_code == 200
        assert all(comment["visibility"] == "Public" for comment in detail.json()["comments"])
