"""API tests for AIRE-Worklist."""

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"


@pytest.mark.anyio
async def test_list_cases(client: AsyncClient):
    """Test listing cases returns 200 and list."""
    response = await client.get("/api/cases")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "stats" in data
    assert isinstance(data["items"], list)


@pytest.mark.anyio
async def test_get_case_detail(client: AsyncClient):
    """Test getting a case by ID."""
    response = await client.get("/api/cases/INC-1042")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == "INC-1042"
    assert "title" in data
    assert "status" in data


@pytest.mark.anyio
async def test_get_case_not_found(client: AsyncClient):
    """Test 404 for non-existent case."""
    response = await client.get("/api/cases/INC-9999")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_employees(client: AsyncClient):
    """Test listing employees returns 200."""
    response = await client.get("/api/employees")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "stats" in data
    assert len(data["items"]) > 0


@pytest.mark.anyio
async def test_dashboard_metrics(client: AsyncClient):
    """Test dashboard metrics endpoint."""
    response = await client.get("/api/dashboard/metrics")
    assert response.status_code == 200
    data = response.json()
    assert "total_tickets" in data
    assert "open_tickets" in data


@pytest.mark.anyio
async def test_dashboard_status_board(client: AsyncClient):
    """Test dashboard status board endpoint."""
    response = await client.get("/api/dashboard/status-board")
    assert response.status_code == 200
    data = response.json()
    assert "distribution" in data
    assert "open_cases" in data


@pytest.mark.anyio
async def test_dashboard_sla_health(client: AsyncClient):
    """Test SLA health endpoint."""
    response = await client.get("/api/dashboard/sla-health")
    assert response.status_code == 200
    data = response.json()
    assert "within_sla_percent" in data
    assert "breached_cases" in data


@pytest.mark.anyio
async def test_monthly_report(client: AsyncClient):
    """Test monthly report endpoint."""
    response = await client.get("/api/reports/monthly")
    assert response.status_code == 200
    data = response.json()
    assert "metrics" in data
    assert "daily_volume" in data
    assert "employee_performance" in data


@pytest.mark.anyio
async def test_worklist(client: AsyncClient):
    """Test worklist endpoint."""
    response = await client.get("/api/worklist")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "clients" in data


@pytest.mark.anyio
async def test_update_case_status(client: AsyncClient):
    """Test updating case status."""
    response = await client.patch(
        "/api/cases/INC-1041",
        json={"status": "In Progress"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "In Progress"


@pytest.mark.anyio
async def test_create_case(client: AsyncClient):
    """Test creating a new case."""
    response = await client.post(
        "/api/cases",
        json={
            "title": "Test case",
            "description": "Test description",
            "category": "Software",
            "priority": "Medium",
            "reported_by": {"name": "Test User", "email": "test@example.com"},
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert "id" in data
    assert data["title"] == "Test case"


@pytest.mark.anyio
async def test_assign_case(client: AsyncClient):
    """Test assigning a case to an employee."""
    # First get an employee ID
    emp_response = await client.get("/api/employees")
    employees = emp_response.json()["items"]
    employee_id = employees[0]["id"]
    
    response = await client.post(
        "/api/cases/INC-1041/assign",
        json={"employee_id": employee_id}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["assignee_id"] == employee_id


@pytest.mark.anyio
async def test_update_worklist_task_status(client: AsyncClient):
    """Test updating worklist task status."""
    response = await client.patch(
        "/api/worklist/wl-1/status",
        json={"status": "Completed"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "Completed"
