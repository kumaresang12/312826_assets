"""API tests for AIRE Worklist backend."""

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as ac:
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
    """Test worklist endpoint returns paginated data."""
    response = await client.get("/api/worklist")
    assert response.status_code == 200
    data = response.json()
    assert "clients" in data
    assert "pagination" in data
    assert "summary" in data
    assert isinstance(data["clients"], list)
    assert data["pagination"]["page"] == 1


@pytest.mark.anyio
async def test_get_worklist_with_pagination(client: AsyncClient):
    """Test worklist pagination parameters."""
    response = await client.get("/api/worklist?page=1&pageSize=2")
    assert response.status_code == 200
    data = response.json()
    assert len(data["clients"]) <= 2


@pytest.mark.anyio
async def test_get_worklist_with_search(client: AsyncClient):
    """Test worklist search filter."""
    response = await client.get("/api/worklist?search=Blue")
    assert response.status_code == 200
    data = response.json()
    # Should find Blue Wave client
    assert len(data["clients"]) >= 1


@pytest.mark.anyio
async def test_get_worklist_summary(client: AsyncClient):
    """Test worklist summary endpoint."""
    response = await client.get("/api/worklist/summary")
    assert response.status_code == 200
    data = response.json()
    assert "total_tasks" in data
    assert "total_clients" in data
    assert "total_projects" in data
    assert "status_counts" in data


@pytest.mark.anyio
async def test_get_clients(client: AsyncClient):
    """Test clients endpoint returns list."""
    response = await client.get("/api/clients")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 1
    assert "id" in data[0]
    assert "name" in data[0]


@pytest.mark.anyio
async def test_get_projects(client: AsyncClient):
    """Test projects endpoint returns list."""
    response = await client.get("/api/projects")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 1


@pytest.mark.anyio
async def test_get_steps(client: AsyncClient):
    """Test steps endpoint returns list."""
    response = await client.get("/api/steps")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 1


@pytest.mark.anyio
async def test_get_statuses(client: AsyncClient):
    """Test statuses endpoint returns available statuses."""
    response = await client.get("/api/statuses")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) == 4  # Review, Completed, Input Required, Approval
    status_values = [s["value"] for s in data]
    assert "Review" in status_values
    assert "Completed" in status_values


@pytest.mark.anyio
async def test_get_current_user(client: AsyncClient):
    """Test current user endpoint."""
    response = await client.get("/api/users/me")
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Matthew Hogger"
    assert data["role"] == "Solution Architect"


@pytest.mark.anyio
async def test_get_recent_chats(client: AsyncClient):
    """Test recent chats endpoint."""
    response = await client.get("/api/users/me/recent-chats")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_patch_task_status(client: AsyncClient):
    """Test updating task status."""
    # First get a task ID from worklist
    worklist = await client.get("/api/worklist")
    data = worklist.json()
    
    # Get first task ID
    task_id = data["clients"][0]["projects"][0]["steps"][0]["tasks"][0]["id"]
    
    # Update status
    response = await client.patch(
        f"/api/tasks/{task_id}/status",
        json={"status": "Completed"}
    )
    assert response.status_code == 200
    updated = response.json()
    assert updated["status"] == "Completed"


@pytest.mark.anyio
async def test_patch_task_status_not_found(client: AsyncClient):
    """Test updating non-existent task returns 404."""
    response = await client.patch(
        "/api/tasks/non-existent-id/status",
        json={"status": "Completed"}
    )
    assert response.status_code == 404
