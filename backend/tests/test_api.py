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
        base_url="http://test",
    ) as ac:
        yield ac


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health check endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "aire-worklist"


@pytest.mark.anyio
async def test_get_worklist(client: AsyncClient):
    """Test worklist endpoint returns paginated tasks."""
    response = await client.get("/api/v1/worklist")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "page" in data
    assert "limit" in data
    assert data["page"] == 1
    assert data["limit"] == 10
    assert isinstance(data["items"], list)
    assert data["total"] >= 10  # We seeded at least 10 tasks


@pytest.mark.anyio
async def test_get_worklist_pagination(client: AsyncClient):
    """Test worklist pagination works correctly."""
    response = await client.get("/api/v1/worklist?page=1&limit=5")
    assert response.status_code == 200
    data = response.json()
    assert len(data["items"]) == 5
    assert data["limit"] == 5


@pytest.mark.anyio
async def test_get_worklist_search(client: AsyncClient):
    """Test worklist search filters results."""
    response = await client.get("/api/v1/worklist?search=Blue%20Wave")
    assert response.status_code == 200
    data = response.json()
    # All returned items should be for Blue Wave client
    for item in data["items"]:
        assert "Blue Wave" in item["client_name"]


@pytest.mark.anyio
async def test_update_task_status(client: AsyncClient):
    """Test updating task status."""
    # First get a task
    response = await client.get("/api/v1/worklist")
    assert response.status_code == 200
    data = response.json()
    assert len(data["items"]) > 0
    
    task_id = data["items"][0]["id"]
    
    # Update status
    response = await client.patch(
        f"/api/v1/worklist/{task_id}/status",
        json={"status": "Completed"},
    )
    assert response.status_code == 200
    updated = response.json()
    assert updated["status"] == "Completed"


@pytest.mark.anyio
async def test_update_task_status_not_found(client: AsyncClient):
    """Test updating non-existent task returns 404."""
    response = await client.patch(
        "/api/v1/worklist/nonexistent-id/status",
        json={"status": "Completed"},
    )
    assert response.status_code == 404


@pytest.mark.anyio
async def test_get_current_user(client: AsyncClient):
    """Test getting current user profile."""
    response = await client.get("/api/v1/users/me")
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Matthew Hogger"
    assert data["role"] == "Solution Architect"


@pytest.mark.anyio
async def test_get_recent_chats(client: AsyncClient):
    """Test getting recent chats."""
    response = await client.get("/api/v1/chats/recent")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert isinstance(data["items"], list)


@pytest.mark.anyio
async def test_create_chat(client: AsyncClient):
    """Test creating a new chat."""
    response = await client.post(
        "/api/v1/chats",
        json={"title": "Test Chat"},
    )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test Chat"
    assert "id" in data


@pytest.mark.anyio
async def test_get_projects(client: AsyncClient):
    """Test getting projects list."""
    response = await client.get("/api/v1/projects")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert data["total"] >= 5  # We seeded at least 5 projects
