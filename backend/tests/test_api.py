"""API tests for AIRE Worklist."""
import pytest
from httpx import ASGITransport, AsyncClient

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


@pytest.mark.anyio
async def test_get_user_profile(client: AsyncClient):
    """Test get user profile."""
    response = await client.get("/api/user/profile")
    assert response.status_code == 200
    data = response.json()
    assert "id" in data
    assert data["name"] == "Matthew Hogger"
    assert data["role"] == "Solution Architect"


@pytest.mark.anyio
async def test_get_clients(client: AsyncClient):
    """Test get clients list."""
    response = await client.get("/api/clients")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) == 5  # 5 clients in seed data
    names = [c["name"] for c in data]
    assert "Blue Wave" in names
    assert "Apex Global" in names


@pytest.mark.anyio
async def test_get_filter_options(client: AsyncClient):
    """Test get filter options."""
    response = await client.get("/api/filters")
    assert response.status_code == 200
    data = response.json()
    assert "clients" in data
    assert "projects" in data
    assert "statuses" in data
    assert len(data["clients"]) == 5
    assert "REVIEW" in data["statuses"]


@pytest.mark.anyio
async def test_get_worklist(client: AsyncClient):
    """Test get hierarchical worklist."""
    response = await client.get("/api/worklist")
    assert response.status_code == 200
    data = response.json()
    assert "totalTasks" in data
    assert "totalClients" in data
    assert "clients" in data
    assert "pagination" in data
    assert data["totalTasks"] == 15  # Total tasks in seed data
    assert data["totalClients"] == 5


@pytest.mark.anyio
async def test_get_worklist_with_pagination(client: AsyncClient):
    """Test worklist pagination."""
    response = await client.get("/api/worklist?page=1&pageSize=2")
    assert response.status_code == 200
    data = response.json()
    assert len(data["clients"]) <= 2
    assert data["pagination"]["currentPage"] == 1
    assert data["pagination"]["pageSize"] == 2


@pytest.mark.anyio
async def test_get_flat_worklist(client: AsyncClient):
    """Test get flat worklist."""
    response = await client.get("/api/worklist/flat")
    assert response.status_code == 200
    data = response.json()
    assert "totalTasks" in data
    assert "tasks" in data
    assert "pagination" in data


@pytest.mark.anyio
async def test_get_flat_worklist_with_pagination(client: AsyncClient):
    """Test flat worklist pagination."""
    response = await client.get("/api/worklist/flat?page=1&pageSize=5")
    assert response.status_code == 200
    data = response.json()
    assert len(data["tasks"]) <= 5
    assert data["pagination"]["pageSize"] == 5


@pytest.mark.anyio
async def test_get_worklist_with_search(client: AsyncClient):
    """Test worklist search."""
    response = await client.get("/api/worklist?search=Blue")
    assert response.status_code == 200
    data = response.json()
    # Should find Blue Wave client
    assert len(data["clients"]) > 0
    assert data["clients"][0]["name"] == "Blue Wave"


@pytest.mark.anyio
async def test_get_task_not_found(client: AsyncClient):
    """Test get task with invalid ID."""
    response = await client.get("/api/tasks/invalid-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_task_status(client: AsyncClient):
    """Test update task status."""
    # First get a task from the worklist
    worklist_response = await client.get("/api/worklist/flat")
    data = worklist_response.json()
    assert len(data["tasks"]) > 0

    # Find a non-completed task
    task = None
    for t in data["tasks"]:
        if t["status"] != "COMPLETED":
            task = t
            break

    if task:
        task_id = task["id"]
        response = await client.patch(
            f"/api/tasks/{task_id}/status",
            json={"status": "COMPLETED"}
        )
        assert response.status_code == 200
        updated = response.json()
        assert updated["status"] == "COMPLETED"
        assert updated["actions"] == []


@pytest.mark.anyio
async def test_update_task_status_not_found(client: AsyncClient):
    """Test update task status with invalid ID."""
    response = await client.patch(
        "/api/tasks/invalid-id/status",
        json={"status": "COMPLETED"}
    )
    assert response.status_code == 404
