"""Tests for AIRE Worklist API."""

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app
from src.schemas import TaskStatus


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    """Create async test client."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
    ) as ac:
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
async def test_get_worklist(client: AsyncClient):
    """Test worklist endpoint returns paginated data."""
    response = await client.get("/api/v1/worklist")
    assert response.status_code == 200
    data = response.json()
    assert "data" in data
    assert "pagination" in data
    assert isinstance(data["data"], list)
    assert data["pagination"]["current_page"] == 1
    assert data["pagination"]["page_size"] == 10


@pytest.mark.anyio
async def test_get_worklist_with_pagination(client: AsyncClient):
    """Test worklist pagination parameters."""
    response = await client.get("/api/v1/worklist?page=1&pageSize=5")
    assert response.status_code == 200
    data = response.json()
    assert data["pagination"]["page_size"] == 5
    assert len(data["data"]) <= 5


@pytest.mark.anyio
async def test_get_worklist_with_search(client: AsyncClient):
    """Test worklist search functionality."""
    response = await client.get("/api/v1/worklist?search=Blue")
    assert response.status_code == 200
    data = response.json()
    # All results should contain "Blue" in client name
    for task in data["data"]:
        assert "blue" in task["client"]["name"].lower()


@pytest.mark.anyio
async def test_get_filter_options(client: AsyncClient):
    """Test filter options endpoint."""
    response = await client.get("/api/v1/worklist/filters")
    assert response.status_code == 200
    data = response.json()
    assert "clients" in data
    assert "statuses" in data
    assert isinstance(data["clients"], list)
    assert len(data["clients"]) > 0


@pytest.mark.anyio
async def test_get_user_profile(client: AsyncClient):
    """Test user profile endpoint."""
    response = await client.get("/api/v1/user/profile")
    assert response.status_code == 200
    data = response.json()
    assert "user" in data
    assert data["user"]["name"] == "Matthew Hogger"
    assert data["user"]["role"] == "Solution Architect"


@pytest.mark.anyio
async def test_get_task_not_found(client: AsyncClient):
    """Test getting non-existent task returns 404."""
    response = await client.get("/api/v1/tasks/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_task_status(client: AsyncClient):
    """Test updating task status."""
    # First get a task from the worklist
    worklist_response = await client.get("/api/v1/worklist")
    tasks = worklist_response.json()["data"]
    assert len(tasks) > 0
    
    task_id = tasks[0]["id"]
    
    # Update the status
    response = await client.patch(
        f"/api/v1/tasks/{task_id}/status",
        json={"status": "completed"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "completed"


@pytest.mark.anyio
async def test_update_task_status_not_found(client: AsyncClient):
    """Test updating non-existent task returns 404."""
    response = await client.patch(
        "/api/v1/tasks/non-existent-id/status",
        json={"status": "completed"},
    )
    assert response.status_code == 404
