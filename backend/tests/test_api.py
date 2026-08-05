"""API tests for AIRE Worklist Application."""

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
    """Test health check endpoint."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "aire-worklist"


@pytest.mark.anyio
async def test_list_tickets(client: AsyncClient):
    """Test listing tickets."""
    response = await client.get("/api/v1/tickets")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "page" in data
    assert "limit" in data
    assert isinstance(data["items"], list)
    assert data["total"] >= 0


@pytest.mark.anyio
async def test_list_tickets_with_filters(client: AsyncClient):
    """Test listing tickets with filters."""
    response = await client.get("/api/v1/tickets?status=open&priority=high")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    for item in data["items"]:
        assert item["status"] == "open"
        assert item["priority"] == "high"


@pytest.mark.anyio
async def test_create_ticket(client: AsyncClient):
    """Test creating a ticket."""
    ticket_data = {
        "title": "Test Ticket",
        "description": "This is a test ticket description.",
        "category_id": "cat-001",
        "priority": "medium",
        "reporter_name": "Test User",
        "reporter_email": "test@example.com",
    }
    response = await client.post("/api/v1/tickets", json=ticket_data)
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test Ticket"
    assert data["priority"] == "medium"
    assert data["status"] == "open"
    assert data["id"].startswith("INC-")


@pytest.mark.anyio
async def test_get_ticket(client: AsyncClient):
    """Test getting a specific ticket."""
    # First create a ticket
    ticket_data = {
        "title": "Get Test Ticket",
        "description": "Description for get test.",
        "category_id": "cat-002",
        "priority": "low",
        "reporter_name": "Get Tester",
        "reporter_email": "gettester@example.com",
    }
    create_response = await client.post("/api/v1/tickets", json=ticket_data)
    assert create_response.status_code == 201
    ticket_id = create_response.json()["id"]
    
    # Then get it
    response = await client.get(f"/api/v1/tickets/{ticket_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == ticket_id
    assert data["title"] == "Get Test Ticket"


@pytest.mark.anyio
async def test_get_ticket_not_found(client: AsyncClient):
    """Test getting a non-existent ticket."""
    response = await client.get("/api/v1/tickets/INC-99999")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_ticket(client: AsyncClient):
    """Test updating a ticket."""
    # First create a ticket
    ticket_data = {
        "title": "Update Test Ticket",
        "description": "Description for update test.",
        "category_id": "cat-003",
        "priority": "medium",
        "reporter_name": "Update Tester",
        "reporter_email": "updatetester@example.com",
    }
    create_response = await client.post("/api/v1/tickets", json=ticket_data)
    assert create_response.status_code == 201
    ticket_id = create_response.json()["id"]
    
    # Update it
    update_data = {"title": "Updated Title", "priority": "high"}
    response = await client.put(f"/api/v1/tickets/{ticket_id}", json=update_data)
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "Updated Title"
    assert data["priority"] == "high"


@pytest.mark.anyio
async def test_update_ticket_status(client: AsyncClient):
    """Test updating ticket status."""
    # First create a ticket
    ticket_data = {
        "title": "Status Update Test",
        "description": "Description for status test.",
        "category_id": "cat-001",
        "priority": "low",
        "reporter_name": "Status Tester",
        "reporter_email": "statustester@example.com",
    }
    create_response = await client.post("/api/v1/tickets", json=ticket_data)
    assert create_response.status_code == 201
    ticket_id = create_response.json()["id"]
    
    # Update status
    response = await client.patch(
        f"/api/v1/tickets/{ticket_id}/status",
        json={"status": "in_progress"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "in_progress"


@pytest.mark.anyio
async def test_list_employees(client: AsyncClient):
    """Test listing employees."""
    response = await client.get("/api/v1/employees")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert isinstance(data["items"], list)
    assert data["total"] > 0  # Seeded data


@pytest.mark.anyio
async def test_list_available_employees(client: AsyncClient):
    """Test listing available employees."""
    response = await client.get("/api/v1/employees/available")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    for emp in data:
        assert emp["availability"] in ["available", "busy"]


@pytest.mark.anyio
async def test_create_employee(client: AsyncClient):
    """Test creating an employee."""
    employee_data = {
        "email": "newemployee@example.com",
        "full_name": "New Employee",
        "role": "Support Engineer",
        "skills": ["Python", "AWS"],
        "availability": "available",
    }
    response = await client.post("/api/v1/employees", json=employee_data)
    assert response.status_code == 201
    data = response.json()
    assert data["full_name"] == "New Employee"
    assert data["email"] == "newemployee@example.com"
    assert "id" in data


@pytest.mark.anyio
async def test_get_employee(client: AsyncClient):
    """Test getting a specific employee."""
    # Get list first to get an ID
    list_response = await client.get("/api/v1/employees")
    employees = list_response.json()["items"]
    assert len(employees) > 0
    
    employee_id = employees[0]["id"]
    response = await client.get(f"/api/v1/employees/{employee_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == employee_id


@pytest.mark.anyio
async def test_get_employee_not_found(client: AsyncClient):
    """Test getting a non-existent employee."""
    response = await client.get("/api/v1/employees/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_categories(client: AsyncClient):
    """Test listing categories."""
    response = await client.get("/api/v1/categories")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0  # Seeded data


@pytest.mark.anyio
async def test_dashboard_summary(client: AsyncClient):
    """Test dashboard summary endpoint."""
    response = await client.get("/api/v1/dashboard/summary")
    assert response.status_code == 200
    data = response.json()
    assert "total_tickets" in data
    assert "open_tickets" in data
    assert "in_progress_tickets" in data
    assert "resolved_today" in data
    assert "sla_breached" in data
    assert "avg_resolve_time_hours" in data


@pytest.mark.anyio
async def test_sla_health(client: AsyncClient):
    """Test SLA health endpoint."""
    response = await client.get("/api/v1/dashboard/sla-health")
    assert response.status_code == 200
    data = response.json()
    assert "within_sla_percent" in data
    assert "at_risk_percent" in data
    assert "breached_percent" in data


@pytest.mark.anyio
async def test_employee_workloads(client: AsyncClient):
    """Test employee workloads endpoint."""
    response = await client.get("/api/v1/dashboard/workload")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_monthly_report(client: AsyncClient):
    """Test monthly report endpoint."""
    response = await client.get("/api/v1/reports/monthly?period=2024-01")
    assert response.status_code == 200
    data = response.json()
    assert "period" in data
    assert "total_tickets" in data
    assert "resolved_tickets" in data
    assert "sla_met_percent" in data


@pytest.mark.anyio
async def test_ticket_activities(client: AsyncClient):
    """Test ticket activities endpoint."""
    # Create a ticket first
    ticket_data = {
        "title": "Activity Test Ticket",
        "description": "Description for activity test.",
        "category_id": "cat-001",
        "priority": "medium",
        "reporter_name": "Activity Tester",
        "reporter_email": "activitytester@example.com",
    }
    create_response = await client.post("/api/v1/tickets", json=ticket_data)
    assert create_response.status_code == 201
    ticket_id = create_response.json()["id"]
    
    # Get activities
    response = await client.get(f"/api/v1/tickets/{ticket_id}/activities")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0  # Should have at least creation activity


@pytest.mark.anyio
async def test_add_note(client: AsyncClient):
    """Test adding internal note to ticket."""
    # Create a ticket first
    ticket_data = {
        "title": "Note Test Ticket",
        "description": "Description for note test.",
        "category_id": "cat-002",
        "priority": "low",
        "reporter_name": "Note Tester",
        "reporter_email": "notetester@example.com",
    }
    create_response = await client.post("/api/v1/tickets", json=ticket_data)
    assert create_response.status_code == 201
    ticket_id = create_response.json()["id"]
    
    # Add note
    note_data = {"content": "This is an internal note for testing."}
    response = await client.post(f"/api/v1/tickets/{ticket_id}/notes", json=note_data)
    assert response.status_code == 201
    data = response.json()
    assert data["content"] == "This is an internal note for testing."
    assert data["ticket_id"] == ticket_id
