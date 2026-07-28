"""API tests for ServiceDesk backend."""

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    """Create async test client."""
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
    assert data["service"] == "ServiceDesk API"


@pytest.mark.anyio
async def test_list_requests(client: AsyncClient):
    """Test listing all requests."""
    response = await client.get("/api/requests")
    assert response.status_code == 200
    data = response.json()
    # Response is a RequestListResponse with items array
    assert "items" in data
    assert isinstance(data["items"], list)
    assert len(data["items"]) > 0
    assert "total" in data
    # Check first request has expected fields
    req = data["items"][0]
    assert "id" in req
    assert "ticket_id" in req
    assert "title" in req
    assert "status" in req
    assert "priority" in req


@pytest.mark.anyio
async def test_list_requests_with_status_filter(client: AsyncClient):
    """Test listing requests with status filter."""
    response = await client.get("/api/requests?status=open")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    for req in data["items"]:
        assert req["status"] == "open"


@pytest.mark.anyio
async def test_create_request(client: AsyncClient):
    """Test creating a new request."""
    # First get an employee to use as reporter
    employees_response = await client.get("/api/employees")
    employees = employees_response.json()
    reporter_id = employees[0]["id"]

    new_request = {
        "title": "Test ticket - network issue",
        "description": "Test description for network issue",
        "category": "Network",
        "priority": "high",
        "reporter_id": reporter_id,
        "affected_service": "VPN",
        "location": "Remote",
        "contact_email": "test@company.com",
    }
    response = await client.post("/api/requests", json=new_request)
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == new_request["title"]
    assert data["status"] == "open"
    assert data["ticket_id"].startswith("#INC-")
    assert data["priority"] == "high"


@pytest.mark.anyio
async def test_get_request_detail(client: AsyncClient):
    """Test getting request details."""
    # First get list to find a valid ID
    list_response = await client.get("/api/requests")
    data = list_response.json()
    request_id = data["items"][0]["id"]

    response = await client.get(f"/api/requests/{request_id}")
    assert response.status_code == 200
    detail = response.json()
    assert detail["id"] == request_id


@pytest.mark.anyio
async def test_get_request_not_found(client: AsyncClient):
    """Test getting non-existent request."""
    response = await client.get("/api/requests/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_request_status(client: AsyncClient):
    """Test updating request status."""
    # First get list to find a valid ID
    list_response = await client.get("/api/requests")
    data = list_response.json()
    requests = data["items"]
    # Find an open request
    open_request = next((r for r in requests if r["status"] == "open"), requests[0])
    request_id = open_request["id"]

    # Get an employee for actor_id
    employees_response = await client.get("/api/employees")
    employees = employees_response.json()
    actor_id = employees[0]["id"]

    response = await client.patch(
        f"/api/requests/{request_id}/status?actor_id={actor_id}",
        json={"status": "in_progress"},
    )
    assert response.status_code == 200
    result = response.json()
    assert result["status"] == "in_progress"


@pytest.mark.anyio
async def test_list_employees(client: AsyncClient):
    """Test listing employees."""
    response = await client.get("/api/employees")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    emp = data[0]
    assert "id" in emp
    assert "name" in emp
    assert "email" in emp
    assert "skills" in emp
    # EmployeeWithMetrics has these fields
    assert "active_tickets" in emp


@pytest.mark.anyio
async def test_list_employees_with_search(client: AsyncClient):
    """Test searching employees."""
    response = await client.get("/api/employees?search=james")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    for emp in data:
        assert "james" in emp["name"].lower() or "james" in emp["email"].lower()


@pytest.mark.anyio
async def test_get_employee_detail(client: AsyncClient):
    """Test getting employee details."""
    # First get list to find a valid ID
    list_response = await client.get("/api/employees")
    employees = list_response.json()
    employee_id = employees[0]["id"]

    response = await client.get(f"/api/employees/{employee_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == employee_id
    # Basic employee fields (not WithMetrics)
    assert "name" in data
    assert "email" in data


@pytest.mark.anyio
async def test_get_employee_not_found(client: AsyncClient):
    """Test getting non-existent employee."""
    response = await client.get("/api/employees/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_get_dashboard(client: AsyncClient):
    """Test dashboard endpoint."""
    response = await client.get("/api/dashboard")
    assert response.status_code == 200
    data = response.json()
    assert "summary" in data
    assert "sla_health" in data
    assert "employee_workload" in data
    assert "breached_tickets" in data
    assert "tickets_by_category" in data
    assert "tickets_by_priority" in data

    # Check summary fields
    summary = data["summary"]
    assert "total_tickets" in summary
    assert "open_tickets" in summary
    assert "sla_breached" in summary


@pytest.mark.anyio
async def test_get_reports(client: AsyncClient):
    """Test reports endpoint."""
    response = await client.get("/api/reports?month=7&year=2026")
    assert response.status_code == 200
    data = response.json()
    assert "monthly_report" in data
    assert "employee_performance" in data
    assert "sla_compliance" in data

    # Check monthly report
    report = data["monthly_report"]
    assert report["month"] == "July"
    assert report["year"] == 2026


@pytest.mark.anyio
async def test_assign_request(client: AsyncClient):
    """Test assigning a request to an employee."""
    # Get a request
    requests_response = await client.get("/api/requests")
    data = requests_response.json()
    request_id = data["items"][0]["id"]

    # Get an employee
    employees_response = await client.get("/api/employees")
    employees = employees_response.json()
    employee_id = employees[0]["id"]
    actor_id = employee_id

    response = await client.patch(
        f"/api/requests/{request_id}/assign?actor_id={actor_id}",
        json={"assignee_id": employee_id},
    )
    assert response.status_code == 200
    result = response.json()
    assert result["assignee_id"] == employee_id


@pytest.mark.anyio
async def test_add_internal_note(client: AsyncClient):
    """Test adding internal note to request."""
    # Get a request
    requests_response = await client.get("/api/requests")
    data = requests_response.json()
    request_id = data["items"][0]["id"]

    # Get an employee for author
    employees_response = await client.get("/api/employees")
    employees = employees_response.json()
    author_id = employees[0]["id"]

    response = await client.post(
        f"/api/requests/{request_id}/notes?author_id={author_id}",
        json={"content": "Test internal note content"},
    )
    assert response.status_code == 201
    result = response.json()
    assert result["content"] == "Test internal note content"
    assert result["request_id"] == request_id
