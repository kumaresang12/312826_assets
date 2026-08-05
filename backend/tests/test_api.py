"""API tests for AIRE Worklist."""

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
    assert data["service"] == "aire-worklist"


@pytest.mark.anyio
async def test_get_worklist(client: AsyncClient):
    """Test worklist endpoint returns hierarchical data."""
    response = await client.get("/api/v1/worklist")
    assert response.status_code == 200
    data = response.json()
    assert "clients" in data
    assert "total_tasks" in data
    assert "total_clients" in data
    assert isinstance(data["clients"], list)


@pytest.mark.anyio
async def test_get_worklist_filters(client: AsyncClient):
    """Test worklist filters endpoint."""
    response = await client.get("/api/v1/worklist/filters")
    assert response.status_code == 200
    data = response.json()
    assert "clients" in data
    assert "projects" in data
    assert "steps" in data
    assert "statuses" in data


@pytest.mark.anyio
async def test_list_tasks(client: AsyncClient):
    """Test list tasks endpoint."""
    response = await client.get("/api/v1/tasks")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    if data:
        assert "id" in data[0]
        assert "name" in data[0]
        assert "status" in data[0]


@pytest.mark.anyio
async def test_get_task_not_found(client: AsyncClient):
    """Test get task with invalid ID returns 404."""
    response = await client.get("/api/v1/tasks/invalid-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_requests(client: AsyncClient):
    """Test list requests endpoint."""
    response = await client.get("/api/v1/requests")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "page" in data
    assert "stats" in data


@pytest.mark.anyio
async def test_list_requests_with_filters(client: AsyncClient):
    """Test list requests with status filter."""
    response = await client.get("/api/v1/requests?status=Open")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data["items"], list)


@pytest.mark.anyio
async def test_get_request_not_found(client: AsyncClient):
    """Test get request with invalid ID returns 404."""
    response = await client.get("/api/v1/requests/invalid-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_request(client: AsyncClient):
    """Test create request endpoint."""
    # First get an employee ID for reported_by_id
    emp_response = await client.get("/api/v1/employees")
    employees = emp_response.json()["items"]
    assert len(employees) > 0
    reporter_id = employees[0]["id"]
    
    request_data = {
        "title": "Test Request",
        "description": "This is a test request",
        "category": "Software",
        "priority": "Medium",
        "reported_by_id": reporter_id,
    }
    
    response = await client.post("/api/v1/requests", json=request_data)
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test Request"
    assert data["status"] == "Open"
    assert "ticket_id" in data
    assert data["ticket_id"].startswith("INC-")


@pytest.mark.anyio
async def test_list_employees(client: AsyncClient):
    """Test list employees endpoint."""
    response = await client.get("/api/v1/employees")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "stats" in data
    assert isinstance(data["items"], list)
    if data["items"]:
        emp = data["items"][0]
        assert "id" in emp
        assert "name" in emp
        assert "email" in emp
        assert "skills" in emp


@pytest.mark.anyio
async def test_search_employees(client: AsyncClient):
    """Test employee search."""
    response = await client.get("/api/v1/employees?q=Sarah")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data["items"], list)


@pytest.mark.anyio
async def test_get_employee_not_found(client: AsyncClient):
    """Test get employee with invalid ID returns 404."""
    response = await client.get("/api/v1/employees/invalid-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_get_available_employees(client: AsyncClient):
    """Test get available employees endpoint."""
    response = await client.get("/api/v1/employees/available")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_create_employee(client: AsyncClient):
    """Test create employee endpoint."""
    employee_data = {
        "name": "Test Employee",
        "email": "test@aire.com",
        "role": "Test Role",
        "department": "Test Dept",
        "skills": ["Python", "Testing"],
    }
    
    response = await client.post("/api/v1/employees", json=employee_data)
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Employee"
    assert data["email"] == "test@aire.com"
    assert "id" in data


@pytest.mark.anyio
async def test_dashboard_summary(client: AsyncClient):
    """Test dashboard summary endpoint."""
    response = await client.get("/api/v1/dashboard/summary")
    assert response.status_code == 200
    data = response.json()
    assert "total_tickets" in data
    assert "open_count" in data
    assert "in_progress_count" in data
    assert "sla_breached" in data
    assert "avg_resolve_time" in data


@pytest.mark.anyio
async def test_tickets_by_status(client: AsyncClient):
    """Test tickets by status endpoint."""
    response = await client.get("/api/v1/dashboard/tickets-by-status")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    if data:
        assert "status" in data[0]
        assert "count" in data[0]


@pytest.mark.anyio
async def test_tickets_by_priority(client: AsyncClient):
    """Test tickets by priority endpoint."""
    response = await client.get("/api/v1/dashboard/tickets-by-priority")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_top_categories(client: AsyncClient):
    """Test top categories endpoint."""
    response = await client.get("/api/v1/dashboard/top-categories")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_employee_workload(client: AsyncClient):
    """Test employee workload endpoint."""
    response = await client.get("/api/v1/dashboard/employee-workload")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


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
async def test_breached_tickets(client: AsyncClient):
    """Test breached tickets endpoint."""
    response = await client.get("/api/v1/dashboard/breached-tickets")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_update_task_status(client: AsyncClient):
    """Test update task status endpoint."""
    # Get a task first
    tasks_response = await client.get("/api/v1/tasks")
    tasks = tasks_response.json()
    assert len(tasks) > 0
    task_id = tasks[0]["id"]
    
    # Update status
    response = await client.patch(
        f"/api/v1/tasks/{task_id}/status",
        json={"status": "Completed"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "Completed"


@pytest.mark.anyio
async def test_request_activity(client: AsyncClient):
    """Test get request activity endpoint."""
    # Get a request first
    requests_response = await client.get("/api/v1/requests")
    requests_data = requests_response.json()["items"]
    assert len(requests_data) > 0
    request_id = requests_data[0]["id"]
    
    response = await client.get(f"/api/v1/requests/{request_id}/activity")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
