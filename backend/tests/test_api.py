"""API tests for Worklist UI backend."""

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.fixture
async def client():
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
    ) as ac:
        yield ac


@pytest.mark.anyio
async def test_health_check(client: AsyncClient) -> None:
    """Test health check endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "timestamp" in data


@pytest.mark.anyio
async def test_list_tickets(client: AsyncClient) -> None:
    """Test listing tickets returns 200 and a list."""
    response = await client.get("/api/tickets")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_get_ticket(client: AsyncClient) -> None:
    """Test getting a single ticket."""
    response = await client.get("/api/tickets/INC-1042")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == "INC-1042"
    assert data["title"] == "Production server down — all services affected"


@pytest.mark.anyio
async def test_get_ticket_not_found(client: AsyncClient) -> None:
    """Test getting a non-existent ticket returns 404."""
    response = await client.get("/api/tickets/INVALID-ID")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_employees(client: AsyncClient) -> None:
    """Test listing employees returns 200 and a list."""
    response = await client.get("/api/employees")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_search_employees(client: AsyncClient) -> None:
    """Test searching employees."""
    response = await client.get("/api/employees?q=James")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert any("James" in emp["name"] for emp in data)


@pytest.mark.anyio
async def test_get_employee(client: AsyncClient) -> None:
    """Test getting a single employee."""
    response = await client.get("/api/employees/emp-1")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == "emp-1"
    assert data["name"] == "James Dornan"


@pytest.mark.anyio
async def test_get_employee_not_found(client: AsyncClient) -> None:
    """Test getting a non-existent employee returns 404."""
    response = await client.get("/api/employees/invalid-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_get_dashboard_metrics(client: AsyncClient) -> None:
    """Test getting dashboard metrics."""
    response = await client.get("/api/dashboard/metrics")
    assert response.status_code == 200
    data = response.json()
    assert "metrics" in data
    assert "tickets_by_priority" in data
    assert "categories" in data
    assert "sla_health" in data


@pytest.mark.anyio
async def test_get_monthly_report(client: AsyncClient) -> None:
    """Test getting monthly report."""
    response = await client.get("/api/reports/monthly?month=2026-07")
    assert response.status_code == 200
    data = response.json()
    assert data["month"] == "2026-07"
    assert "total_tickets" in data
    assert "employee_performance" in data


@pytest.mark.anyio
async def test_get_worklist(client: AsyncClient) -> None:
    """Test getting user worklist."""
    response = await client.get("/api/worklist?userId=user-1")
    assert response.status_code == 200
    data = response.json()
    assert "tasks" in data
    assert "total" in data
    assert "page" in data


@pytest.mark.anyio
async def test_list_categories(client: AsyncClient) -> None:
    """Test listing categories."""
    response = await client.get("/api/categories")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_list_clients(client: AsyncClient) -> None:
    """Test listing clients."""
    response = await client.get("/api/clients")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_list_projects(client: AsyncClient) -> None:
    """Test listing projects."""
    response = await client.get("/api/projects")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_assign_ticket(client: AsyncClient) -> None:
    """Test assigning a ticket to an employee."""
    response = await client.post(
        "/api/tickets/INC-1038/assign",
        json={"employee_id": "emp-3"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["assignee_id"] == "emp-3"
    assert data["assignee_name"] == "Sara Patel"


@pytest.mark.anyio
async def test_update_ticket_status(client: AsyncClient) -> None:
    """Test updating ticket status."""
    response = await client.patch(
        "/api/tickets/INC-1046",
        json={"status": "In Progress"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "In Progress"


@pytest.mark.anyio
async def test_breached_tickets(client: AsyncClient) -> None:
    """Test getting SLA breached tickets."""
    response = await client.get("/api/tickets/sla-breached")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
