"""API tests for Service Desk Application."""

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
    """Test health check endpoint."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "timestamp" in data


@pytest.mark.anyio
async def test_list_tickets(client: AsyncClient):
    """Test listing tickets."""
    response = await client.get("/api/tickets")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert isinstance(data["items"], list)


@pytest.mark.anyio
async def test_list_tickets_with_filters(client: AsyncClient):
    """Test listing tickets with filters."""
    response = await client.get("/api/tickets?status=open&priority=high")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data


@pytest.mark.anyio
async def test_get_ticket_summary(client: AsyncClient):
    """Test ticket summary endpoint."""
    response = await client.get("/api/tickets/summary")
    assert response.status_code == 200
    data = response.json()
    assert "total" in data
    assert "open" in data
    assert "in_progress" in data


@pytest.mark.anyio
async def test_create_ticket(client: AsyncClient):
    """Test creating a ticket."""
    # First get a user ID
    users_response = await client.get("/api/users")
    assert users_response.status_code == 200
    users = users_response.json()
    assert len(users) > 0
    reporter_id = users[0]["id"]
    
    ticket_data = {
        "title": "Test ticket",
        "description": "This is a test ticket description",
        "category": "Infrastructure",
        "priority": "medium",
        "reporter_id": reporter_id,
    }
    response = await client.post("/api/tickets", json=ticket_data)
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test ticket"
    assert data["status"] == "open"
    assert "ticket_number" in data


@pytest.mark.anyio
async def test_get_ticket_not_found(client: AsyncClient):
    """Test getting a non-existent ticket."""
    response = await client.get("/api/tickets/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_employees(client: AsyncClient):
    """Test listing employees."""
    response = await client.get("/api/employees")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert len(data["items"]) > 0


@pytest.mark.anyio
async def test_list_employees_brief(client: AsyncClient):
    """Test listing brief employee info."""
    response = await client.get("/api/employees/brief")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    if len(data) > 0:
        assert "id" in data[0]
        assert "name" in data[0]
        assert "initials" in data[0]


@pytest.mark.anyio
async def test_get_employee_stats(client: AsyncClient):
    """Test team statistics endpoint."""
    response = await client.get("/api/employees/stats")
    assert response.status_code == 200
    data = response.json()
    assert "total_employees" in data
    assert "available" in data


@pytest.mark.anyio
async def test_create_employee(client: AsyncClient):
    """Test creating an employee."""
    employee_data = {
        "name": "Test Employee",
        "email": "test.employee@company.com",
        "role": "Junior Engineer",
        "department": "IT Support",
        "skills": ["Testing", "Support"],
        "joined_date": "Jan 2024",
    }
    response = await client.post("/api/employees", json=employee_data)
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Employee"
    assert data["email"] == "test.employee@company.com"


@pytest.mark.anyio
async def test_get_employee_not_found(client: AsyncClient):
    """Test getting a non-existent employee."""
    response = await client.get("/api/employees/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_dashboard_summary(client: AsyncClient):
    """Test dashboard summary endpoint."""
    response = await client.get("/api/dashboard/summary")
    assert response.status_code == 200
    data = response.json()
    assert "total_tickets" in data
    assert "open_tickets" in data
    assert "avg_resolve_time" in data


@pytest.mark.anyio
async def test_dashboard_tickets_by_status(client: AsyncClient):
    """Test tickets by status endpoint."""
    response = await client.get("/api/dashboard/tickets-by-status")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_dashboard_sla_health(client: AsyncClient):
    """Test SLA health endpoint."""
    response = await client.get("/api/dashboard/sla-health")
    assert response.status_code == 200
    data = response.json()
    assert "within_sla_percent" in data
    assert "at_risk_percent" in data
    assert "breached_percent" in data


@pytest.mark.anyio
async def test_dashboard_workload(client: AsyncClient):
    """Test employee workload endpoint."""
    response = await client.get("/api/dashboard/workload")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_reports_monthly(client: AsyncClient):
    """Test monthly reports endpoint."""
    response = await client.get("/api/reports/monthly?period=Jul%202026")
    assert response.status_code == 200
    data = response.json()
    assert "total_tickets" in data
    assert "resolved" in data
    assert "sla_met_percent" in data


@pytest.mark.anyio
async def test_reports_volume(client: AsyncClient):
    """Test daily volume endpoint."""
    response = await client.get("/api/reports/volume")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_reports_performance(client: AsyncClient):
    """Test employee performance endpoint."""
    response = await client.get("/api/reports/performance")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_reports_sla_compliance(client: AsyncClient):
    """Test SLA compliance endpoint."""
    response = await client.get("/api/reports/sla-compliance")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_update_ticket(client: AsyncClient):
    """Test updating a ticket."""
    # First get a ticket
    tickets_response = await client.get("/api/tickets")
    assert tickets_response.status_code == 200
    tickets = tickets_response.json()
    assert len(tickets["items"]) > 0
    ticket_id = tickets["items"][0]["id"]
    
    # Update the ticket
    update_data = {"status": "in_progress"}
    response = await client.patch(f"/api/tickets/{ticket_id}", json=update_data)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "in_progress"


@pytest.mark.anyio
async def test_get_ticket_activity(client: AsyncClient):
    """Test getting ticket activity."""
    # First get a ticket
    tickets_response = await client.get("/api/tickets")
    tickets = tickets_response.json()
    ticket_id = tickets["items"][0]["id"]
    
    response = await client.get(f"/api/tickets/{ticket_id}/activity")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_add_ticket_note(client: AsyncClient):
    """Test adding an internal note to a ticket."""
    # First get a ticket
    tickets_response = await client.get("/api/tickets")
    tickets = tickets_response.json()
    ticket_id = tickets["items"][0]["id"]
    
    note_data = {"content": "This is a test internal note"}
    response = await client.post(f"/api/tickets/{ticket_id}/notes", json=note_data)
    assert response.status_code == 201
    data = response.json()
    assert data["content"] == "This is a test internal note"


@pytest.mark.anyio
async def test_get_users(client: AsyncClient):
    """Test listing users."""
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_sla_config(client: AsyncClient):
    """Test getting SLA config."""
    response = await client.get("/api/sla-config/critical")
    assert response.status_code == 200
    data = response.json()
    assert data["priority"] == "critical"
    assert "response_hours" in data
    assert "resolution_hours" in data
