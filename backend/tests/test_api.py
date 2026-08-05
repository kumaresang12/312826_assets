"""API tests for AIRE Worklist Dashboard."""

import pytest
from httpx import AsyncClient, ASGITransport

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
    """Test health endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "timestamp" in data


@pytest.mark.anyio
async def test_get_categories(client: AsyncClient):
    """Test categories list endpoint."""
    response = await client.get("/api/categories")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "name" in data[0]
    assert "id" in data[0]


@pytest.mark.anyio
async def test_get_priorities(client: AsyncClient):
    """Test priorities list endpoint."""
    response = await client.get("/api/priorities")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "name" in data[0]
    assert "response_hours" in data[0]


@pytest.mark.anyio
async def test_get_users(client: AsyncClient):
    """Test users list endpoint."""
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_get_tickets(client: AsyncClient):
    """Test tickets list endpoint."""
    response = await client.get("/api/tickets")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    ticket = data[0]
    assert "id" in ticket
    assert "ticket_id" in ticket
    assert "title" in ticket
    assert "status" in ticket


@pytest.mark.anyio
async def test_get_ticket_not_found(client: AsyncClient):
    """Test 404 for non-existent ticket."""
    response = await client.get("/api/tickets/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_ticket(client: AsyncClient):
    """Test ticket creation."""
    # Get required IDs
    categories_resp = await client.get("/api/categories")
    category_id = categories_resp.json()[0]["id"]
    
    priorities_resp = await client.get("/api/priorities")
    priority_id = priorities_resp.json()[0]["id"]
    
    users_resp = await client.get("/api/users")
    user_id = users_resp.json()[0]["id"]
    
    # Create ticket
    ticket_data = {
        "title": "Test ticket",
        "description": "This is a test ticket description",
        "reporter_id": user_id,
        "category_id": category_id,
        "priority_id": priority_id,
    }
    
    response = await client.post("/api/tickets", json=ticket_data)
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test ticket"
    assert data["status"] == "Open"
    assert "INC-" in data["ticket_id"]


@pytest.mark.anyio
async def test_update_ticket(client: AsyncClient):
    """Test ticket update."""
    # Get a ticket
    tickets_resp = await client.get("/api/tickets")
    ticket = tickets_resp.json()[0]
    ticket_id = ticket["id"]
    
    # Update ticket
    update_data = {"title": "Updated title"}
    response = await client.patch(f"/api/tickets/{ticket_id}", json=update_data)
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "Updated title"


@pytest.mark.anyio
async def test_get_employees(client: AsyncClient):
    """Test employees list endpoint."""
    response = await client.get("/api/employees")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    employee = data[0]
    assert "id" in employee
    assert "name" in employee
    assert "skills" in employee


@pytest.mark.anyio
async def test_get_employee_not_found(client: AsyncClient):
    """Test 404 for non-existent employee."""
    response = await client.get("/api/employees/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_employee(client: AsyncClient):
    """Test employee creation."""
    employee_data = {
        "name": "Test Employee",
        "email": "test.employee@company.com",
        "role": "Engineer",
        "level": "Mid",
        "specialty": "Testing",
        "skills": ["Python", "Testing"],
    }
    
    response = await client.post("/api/employees", json=employee_data)
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Employee"
    assert data["status"] == "Available"


@pytest.mark.anyio
async def test_update_employee(client: AsyncClient):
    """Test employee update."""
    # Get an employee
    employees_resp = await client.get("/api/employees")
    employee = employees_resp.json()[0]
    employee_id = employee["id"]
    
    # Update employee
    update_data = {"role": "Senior Engineer"}
    response = await client.patch(f"/api/employees/{employee_id}", json=update_data)
    assert response.status_code == 200
    data = response.json()
    assert data["role"] == "Senior Engineer"


@pytest.mark.anyio
async def test_dashboard_metrics(client: AsyncClient):
    """Test dashboard metrics endpoint."""
    response = await client.get("/api/dashboard/metrics")
    assert response.status_code == 200
    data = response.json()
    assert "total_tickets" in data
    assert "open_tickets" in data
    assert "sla_breached" in data


@pytest.mark.anyio
async def test_dashboard_sla_health(client: AsyncClient):
    """Test SLA health endpoint."""
    response = await client.get("/api/dashboard/sla-health")
    assert response.status_code == 200
    data = response.json()
    assert "within_sla_percent" in data
    assert "breached_percent" in data


@pytest.mark.anyio
async def test_tickets_by_status(client: AsyncClient):
    """Test tickets by status endpoint."""
    response = await client.get("/api/dashboard/tickets-by-status")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_employee_workload(client: AsyncClient):
    """Test employee workload endpoint."""
    response = await client.get("/api/dashboard/workload")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_monthly_report(client: AsyncClient):
    """Test monthly report endpoint."""
    response = await client.get("/api/reports/monthly?year=2025&month=1")
    assert response.status_code == 200
    data = response.json()
    assert "total_tickets" in data
    assert "resolved_tickets" in data


@pytest.mark.anyio
async def test_sla_compliance(client: AsyncClient):
    """Test SLA compliance endpoint."""
    response = await client.get("/api/reports/sla-compliance")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_ticket_activity(client: AsyncClient):
    """Test ticket activity endpoint."""
    # Get a ticket
    tickets_resp = await client.get("/api/tickets")
    ticket = tickets_resp.json()[0]
    ticket_id = ticket["id"]
    
    response = await client.get(f"/api/tickets/{ticket_id}/activity")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_available_employees(client: AsyncClient):
    """Test available employees endpoint."""
    response = await client.get("/api/employees/available")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    # All should be available or busy, not on leave
    for emp in data:
        assert emp["status"] in ("Available", "Busy")


@pytest.mark.anyio
async def test_statuses(client: AsyncClient):
    """Test statuses lookup endpoint."""
    response = await client.get("/api/statuses")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) == 4  # Open, In Progress, Resolved, Closed
