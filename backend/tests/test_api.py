"""API tests for AIRE Worklist."""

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
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "AIRE Worklist API"


# =============================================================================
# Projects API Tests
# =============================================================================

@pytest.mark.anyio
async def test_list_projects(client: AsyncClient):
    response = await client.get("/api/projects")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_get_project_not_found(client: AsyncClient):
    response = await client.get("/api/projects/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_project(client: AsyncClient):
    response = await client.post("/api/projects", json={
        "name": "Test Project",
        "description": "A test project",
        "status": "Planning",
        "member_ids": []
    })
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Project"
    assert data["status"] == "Planning"
    assert "id" in data


@pytest.mark.anyio
async def test_update_project(client: AsyncClient):
    # First create a project
    create_response = await client.post("/api/projects", json={
        "name": "Update Test",
        "status": "Planning",
        "member_ids": []
    })
    project_id = create_response.json()["id"]
    
    # Then update it
    response = await client.patch(f"/api/projects/{project_id}", json={
        "name": "Updated Name",
        "status": "On track"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Updated Name"
    assert data["status"] == "On track"


@pytest.mark.anyio
async def test_projects_summary(client: AsyncClient):
    response = await client.get("/api/projects/summary")
    assert response.status_code == 200
    data = response.json()
    assert "total" in data
    assert "on_track" in data
    assert "at_risk" in data


# =============================================================================
# Users API Tests
# =============================================================================

@pytest.mark.anyio
async def test_list_users(client: AsyncClient):
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    response = await client.get("/api/users/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_user(client: AsyncClient):
    response = await client.post("/api/users", json={
        "name": "Test User",
        "email": "test.user@example.com",
        "role": "Member",
        "avatar_color": "#FF5733"
    })
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test User"
    assert data["email"] == "test.user@example.com"
    assert data["initials"] == "TU"


@pytest.mark.anyio
async def test_update_user(client: AsyncClient):
    # Create a user
    create_response = await client.post("/api/users", json={
        "name": "Update User",
        "email": "update.user@example.com",
        "role": "Member",
        "avatar_color": "#10B981"
    })
    user_id = create_response.json()["id"]
    
    # Update it
    response = await client.patch(f"/api/users/{user_id}", json={
        "role": "Admin"
    })
    assert response.status_code == 200
    assert response.json()["role"] == "Admin"


@pytest.mark.anyio
async def test_users_summary(client: AsyncClient):
    response = await client.get("/api/users/summary")
    assert response.status_code == 200
    data = response.json()
    assert "total" in data
    assert "admins" in data
    assert "members" in data


# =============================================================================
# Clients API Tests
# =============================================================================

@pytest.mark.anyio
async def test_list_clients(client: AsyncClient):
    response = await client.get("/api/clients")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_client_not_found(client: AsyncClient):
    response = await client.get("/api/clients/nonexistent-id")
    assert response.status_code == 404


# =============================================================================
# Tasks API Tests
# =============================================================================

@pytest.mark.anyio
async def test_list_tasks(client: AsyncClient):
    response = await client.get("/api/tasks")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_task_not_found(client: AsyncClient):
    response = await client.get("/api/tasks/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_task_status(client: AsyncClient):
    # Get existing tasks
    tasks_response = await client.get("/api/tasks")
    tasks = tasks_response.json()
    if tasks:
        task_id = tasks[0]["id"]
        response = await client.patch(f"/api/tasks/{task_id}", json={
            "status": "Completed"
        })
        assert response.status_code == 200
        assert response.json()["status"] == "Completed"


# =============================================================================
# Employees API Tests
# =============================================================================

@pytest.mark.anyio
async def test_list_employees(client: AsyncClient):
    response = await client.get("/api/employees")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_employee_not_found(client: AsyncClient):
    response = await client.get("/api/employees/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_employee(client: AsyncClient):
    response = await client.post("/api/employees", json={
        "name": "Test Employee",
        "email": "test.employee@example.com",
        "role": "Engineer",
        "skills": ["Python", "AWS"],
        "availability": "Available"
    })
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Employee"
    assert "Python" in data["skills"]


@pytest.mark.anyio
async def test_employees_summary(client: AsyncClient):
    response = await client.get("/api/employees/summary")
    assert response.status_code == 200
    data = response.json()
    assert "total" in data
    assert "available" in data


# =============================================================================
# Tickets API Tests
# =============================================================================

@pytest.mark.anyio
async def test_list_tickets(client: AsyncClient):
    response = await client.get("/api/tickets")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_ticket_not_found(client: AsyncClient):
    response = await client.get("/api/tickets/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_ticket(client: AsyncClient):
    response = await client.post("/api/tickets", json={
        "title": "Test Ticket",
        "description": "A test ticket",
        "priority": "Medium",
        "status": "Open",
        "category": "Software",
        "reporter": "Test User",
        "affected_services": ["Email"],
        "location": "Building A"
    })
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test Ticket"
    assert "ticket_number" in data
    assert data["ticket_number"].startswith("INC-")


# =============================================================================
# Dashboard API Tests
# =============================================================================

@pytest.mark.anyio
async def test_dashboard_metrics(client: AsyncClient):
    response = await client.get("/api/dashboard/metrics")
    assert response.status_code == 200
    data = response.json()
    assert "total_tickets" in data
    assert "open_tickets" in data
    assert "sla_breached" in data


@pytest.mark.anyio
async def test_tickets_by_status(client: AsyncClient):
    response = await client.get("/api/dashboard/tickets-by-status")
    assert response.status_code == 200
    data = response.json()
    assert "open" in data
    assert "in_progress" in data
    assert "resolved" in data


@pytest.mark.anyio
async def test_tickets_by_priority(client: AsyncClient):
    response = await client.get("/api/dashboard/tickets-by-priority")
    assert response.status_code == 200
    data = response.json()
    assert "critical" in data
    assert "high" in data


@pytest.mark.anyio
async def test_top_categories(client: AsyncClient):
    response = await client.get("/api/dashboard/top-categories")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_employee_workload(client: AsyncClient):
    response = await client.get("/api/dashboard/employee-workload")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_sla_health(client: AsyncClient):
    response = await client.get("/api/dashboard/sla-health")
    assert response.status_code == 200
    data = response.json()
    assert "within_sla_percent" in data
    assert "at_risk_percent" in data
    assert "breached_percent" in data


# =============================================================================
# Worklist API Tests
# =============================================================================

@pytest.mark.anyio
async def test_worklist(client: AsyncClient):
    response = await client.get("/api/worklist")
    assert response.status_code == 200
    data = response.json()
    assert "clients" in data
    assert "total_tasks" in data
    assert "total_clients" in data
