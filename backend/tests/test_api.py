"""API tests for AIRE Worklist."""

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"


@pytest.mark.anyio
async def test_list_categories(client: AsyncClient):
    """Test categories endpoint returns list."""
    response = await client.get("/api/categories")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "name" in data[0]


@pytest.mark.anyio
async def test_list_priorities(client: AsyncClient):
    """Test priorities endpoint returns list with SLA info."""
    response = await client.get("/api/priorities")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) == 4  # Critical, High, Medium, Low
    assert "sla_response_hours" in data[0]


@pytest.mark.anyio
async def test_list_statuses(client: AsyncClient):
    """Test statuses endpoint returns list."""
    response = await client.get("/api/statuses")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) == 4  # Open, In Progress, Resolved, Closed


@pytest.mark.anyio
async def test_list_requests(client: AsyncClient):
    """Test requests list endpoint."""
    response = await client.get("/api/requests")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "summary" in data
    assert isinstance(data["items"], list)


@pytest.mark.anyio
async def test_list_requests_with_filters(client: AsyncClient):
    """Test requests list with status filter."""
    response = await client.get("/api/requests?status=open")
    assert response.status_code == 200
    data = response.json()
    for item in data["items"]:
        assert item["status"] == "open"


@pytest.mark.anyio
async def test_get_request(client: AsyncClient):
    """Test get single request."""
    response = await client.get("/api/requests/INC-1042")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == "INC-1042"
    assert "title" in data
    assert "status" in data


@pytest.mark.anyio
async def test_get_request_not_found(client: AsyncClient):
    """Test get request returns 404 for invalid ID."""
    response = await client.get("/api/requests/INVALID-ID")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_request(client: AsyncClient):
    """Test create new request."""
    payload = {
        "title": "Test request",
        "description": "Test description for new request",
        "category_id": "cat-infra",
        "priority": "high",
        "reporter_name": "Test User",
        "reporter_email": "test@company.com",
    }
    response = await client.post("/api/requests", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test request"
    assert data["status"] == "open"
    assert data["id"].startswith("INC-")


@pytest.mark.anyio
async def test_update_request_status(client: AsyncClient):
    """Test update request status."""
    payload = {"status": "in_progress"}
    response = await client.patch("/api/requests/INC-1041/status", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "in_progress"


@pytest.mark.anyio
async def test_assign_request(client: AsyncClient):
    """Test assign employee to request."""
    payload = {"employee_id": "emp-sara"}
    response = await client.patch("/api/requests/INC-1041/assign", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["assignee_id"] == "emp-sara"


@pytest.mark.anyio
async def test_add_note(client: AsyncClient):
    """Test add internal note to request."""
    payload = {"content": "This is a test note"}
    response = await client.post("/api/requests/INC-1042/notes", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert len(data["internal_notes"]) > 0


@pytest.mark.anyio
async def test_list_employees(client: AsyncClient):
    """Test employees list endpoint."""
    response = await client.get("/api/employees")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "summary" in data
    assert len(data["items"]) == 5  # 5 seeded employees


@pytest.mark.anyio
async def test_list_employees_search(client: AsyncClient):
    """Test employees search."""
    response = await client.get("/api/employees?search=james")
    assert response.status_code == 200
    data = response.json()
    assert len(data["items"]) == 1
    assert "James" in data["items"][0]["name"]


@pytest.mark.anyio
async def test_get_employee(client: AsyncClient):
    """Test get single employee."""
    response = await client.get("/api/employees/emp-james")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == "emp-james"
    assert "stats" in data


@pytest.mark.anyio
async def test_get_employee_not_found(client: AsyncClient):
    """Test get employee returns 404 for invalid ID."""
    response = await client.get("/api/employees/invalid-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_employee(client: AsyncClient):
    """Test create new employee."""
    payload = {
        "name": "New Employee",
        "email": "new@company.com",
        "role": "Junior Engineer",
        "specialty": "Testing",
        "skills": ["Python", "Testing"],
        "availability": "available",
    }
    response = await client.post("/api/employees", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "New Employee"
    assert data["email"] == "new@company.com"


@pytest.mark.anyio
async def test_dashboard_summary(client: AsyncClient):
    """Test dashboard summary endpoint."""
    response = await client.get("/api/dashboard/summary")
    assert response.status_code == 200
    data = response.json()
    assert "total_tickets" in data
    assert "open_tickets" in data
    assert "sla_breached" in data


@pytest.mark.anyio
async def test_dashboard_tickets_by_status(client: AsyncClient):
    """Test tickets by status endpoint."""
    response = await client.get("/api/dashboard/tickets-by-status")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) == 3  # Open, In Progress, Resolved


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
    """Test workload endpoint."""
    response = await client.get("/api/dashboard/workload")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_dashboard_breached(client: AsyncClient):
    """Test breached tickets endpoint."""
    response = await client.get("/api/dashboard/breached")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_reports_monthly(client: AsyncClient):
    """Test monthly report endpoint."""
    response = await client.get("/api/reports/monthly")
    assert response.status_code == 200
    data = response.json()
    assert "total_tickets" in data
    assert "resolved" in data
    assert "employee_performance" in data


@pytest.mark.anyio
async def test_worklist_my_tasks(client: AsyncClient):
    """Test my tasks endpoint."""
    response = await client.get("/api/worklist/my-tasks")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0  # Should have clients


@pytest.mark.anyio
async def test_worklist_complete_task(client: AsyncClient):
    """Test complete task endpoint."""
    response = await client.patch("/api/worklist/tasks/task-1/complete")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "completed"


@pytest.mark.anyio
async def test_worklist_complete_task_not_found(client: AsyncClient):
    """Test complete task returns 404 for invalid ID."""
    response = await client.patch("/api/worklist/tasks/invalid-id/complete")
    assert response.status_code == 404
