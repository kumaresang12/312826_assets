"""Tests for AIRE Worklist API."""

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "aire-worklist"


@pytest.mark.anyio
async def test_list_categories(client: AsyncClient):
    response = await client.get("/api/categories")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "name" in data[0]
    assert "id" in data[0]


@pytest.mark.anyio
async def test_list_priorities(client: AsyncClient):
    response = await client.get("/api/priorities")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) == 4
    names = [p["name"] for p in data]
    assert "Critical" in names
    assert "High" in names
    assert "Medium" in names
    assert "Low" in names


@pytest.mark.anyio
async def test_list_tickets(client: AsyncClient):
    response = await client.get("/api/tickets")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    ticket = data[0]
    assert "id" in ticket
    assert "title" in ticket
    assert "status" in ticket
    assert "priority" in ticket
    assert "category_name" in ticket
    assert "sla_status" in ticket


@pytest.mark.anyio
async def test_get_ticket_by_id(client: AsyncClient):
    response = await client.get("/api/tickets/%23INC-1042")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == "#INC-1042"
    assert data["title"] == "Production server down — all services affected"
    assert data["priority"] == "Critical"


@pytest.mark.anyio
async def test_get_ticket_not_found(client: AsyncClient):
    response = await client.get("/api/tickets/%23INC-9999")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_ticket(client: AsyncClient):
    payload = {
        "title": "Test ticket",
        "description": "Test description",
        "category_id": "cat-1",
        "priority": "Medium",
        "reported_by_name": "Test User",
    }
    response = await client.post("/api/tickets", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test ticket"
    assert data["status"] == "Open"
    assert "#INC-" in data["id"]


@pytest.mark.anyio
async def test_update_ticket(client: AsyncClient):
    response = await client.patch(
        "/api/tickets/%23INC-1041",
        json={"status": "In Progress"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "In Progress"


@pytest.mark.anyio
async def test_get_ticket_activity(client: AsyncClient):
    response = await client.get("/api/tickets/%23INC-1042/activity")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "description" in data[0]
    assert "timestamp" in data[0]


@pytest.mark.anyio
async def test_add_ticket_note(client: AsyncClient):
    payload = {
        "content": "Test note content",
        "actor_name": "Test User"
    }
    response = await client.post("/api/tickets/%23INC-1042/notes", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["description"] == "Test note content"
    assert data["type"] == "note_added"


@pytest.mark.anyio
async def test_list_employees(client: AsyncClient):
    response = await client.get("/api/employees")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 5
    employee = data[0]
    assert "name" in employee
    assert "email" in employee
    assert "role" in employee
    assert "active_tickets" in employee


@pytest.mark.anyio
async def test_get_employee_by_id(client: AsyncClient):
    response = await client.get("/api/employees/emp-1")
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "James Dornan"
    assert data["email"] == "james@company.com"


@pytest.mark.anyio
async def test_get_employee_not_found(client: AsyncClient):
    response = await client.get("/api/employees/emp-999")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_get_employee_workload(client: AsyncClient):
    response = await client.get("/api/employees/emp-1/workload")
    assert response.status_code == 200
    data = response.json()
    assert "open_tickets" in data
    assert "in_progress_tickets" in data
    assert "resolved_tickets" in data


@pytest.mark.anyio
async def test_dashboard_summary(client: AsyncClient):
    response = await client.get("/api/dashboard/summary")
    assert response.status_code == 200
    data = response.json()
    assert "total_tickets" in data
    assert "open_count" in data
    assert "in_progress_count" in data
    assert "sla_breached" in data
    assert "avg_resolve_time" in data


@pytest.mark.anyio
async def test_sla_health(client: AsyncClient):
    response = await client.get("/api/dashboard/sla-health")
    assert response.status_code == 200
    data = response.json()
    assert "within_sla_percent" in data
    assert "at_risk_percent" in data
    assert "breached_percent" in data


@pytest.mark.anyio
async def test_breached_tickets(client: AsyncClient):
    response = await client.get("/api/dashboard/breached")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_monthly_report(client: AsyncClient):
    response = await client.get("/api/reports/monthly?month=Jul%202026")
    assert response.status_code == 200
    data = response.json()
    assert data["period"] == "Jul 2026"
    assert data["total_tickets"] == 186
    assert data["resolved"] == 162
    assert "tickets_by_category" in data
    assert "employee_performance" in data
    assert "sla_by_priority" in data
