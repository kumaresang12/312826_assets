"""API tests for Service Desk backend."""
import pytest
from httpx import AsyncClient, ASGITransport
from src.main import app


@pytest.fixture
async def client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


async def test_health_check(client: AsyncClient):
    """Test health check endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "timestamp" in data


async def test_list_tickets(client: AsyncClient):
    """Test listing tickets returns 200 with list."""
    response = await client.get("/api/tickets")
    assert response.status_code == 200
    data = response.json()
    assert "tickets" in data
    assert "total" in data
    assert isinstance(data["tickets"], list)
    assert data["total"] >= 0


async def test_create_ticket(client: AsyncClient):
    """Test creating a new ticket returns 201."""
    ticket_data = {
        "title": "Test ticket",
        "description": "Test description",
        "category": "Software",
        "priority": "Medium",
        "reporter_name": "Test User"
    }
    response = await client.post("/api/tickets", json=ticket_data)
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test ticket"
    assert data["status"] == "Open"
    assert "id" in data
    assert data["ticket_number"].startswith("#INC-")


async def test_get_ticket_not_found(client: AsyncClient):
    """Test getting non-existent ticket returns 404."""
    response = await client.get("/api/tickets/non-existent-id")
    assert response.status_code == 404


async def test_list_employees(client: AsyncClient):
    """Test listing employees returns 200 with list."""
    response = await client.get("/api/employees")
    assert response.status_code == 200
    data = response.json()
    assert "employees" in data
    assert "total" in data
    assert isinstance(data["employees"], list)


async def test_get_employee_not_found(client: AsyncClient):
    """Test getting non-existent employee returns 404."""
    response = await client.get("/api/employees/non-existent-id")
    assert response.status_code == 404


async def test_dashboard_summary(client: AsyncClient):
    """Test dashboard summary returns 200."""
    response = await client.get("/api/dashboard/summary")
    assert response.status_code == 200
    data = response.json()
    assert "total_tickets" in data
    assert "open_tickets" in data
    assert "sla_breached" in data


async def test_tickets_by_priority(client: AsyncClient):
    """Test tickets by priority returns 200."""
    response = await client.get("/api/dashboard/tickets-by-priority")
    assert response.status_code == 200
    data = response.json()
    assert "critical" in data
    assert "high" in data
    assert "medium" in data
    assert "low" in data


async def test_sla_health(client: AsyncClient):
    """Test SLA health returns 200."""
    response = await client.get("/api/dashboard/sla-health")
    assert response.status_code == 200
    data = response.json()
    assert "within_sla" in data
    assert "at_risk" in data
    assert "breached" in data


async def test_employee_workload(client: AsyncClient):
    """Test employee workload returns 200."""
    response = await client.get("/api/dashboard/workload")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


async def test_monthly_report(client: AsyncClient):
    """Test monthly report returns 200."""
    response = await client.get("/api/reports/monthly?month=7&year=2026")
    assert response.status_code == 200
    data = response.json()
    assert "total_tickets" in data
    assert "resolved" in data
    assert "sla_met_percent" in data


async def test_employee_performance(client: AsyncClient):
    """Test employee performance returns 200."""
    response = await client.get("/api/reports/employee-performance")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
