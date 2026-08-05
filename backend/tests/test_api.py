"""API tests for AIRE Worklist."""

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
    """Test health check endpoint."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["version"] == "1.0.0"


@pytest.mark.anyio
async def test_get_worklist(client: AsyncClient):
    """Test getting worklist."""
    response = await client.get("/api/worklist")
    assert response.status_code == 200
    data = response.json()
    assert "data" in data
    assert "pagination" in data
    assert isinstance(data["data"], list)
    assert len(data["data"]) > 0
    # Check structure of first item
    item = data["data"][0]
    assert "id" in item
    assert "client" in item
    assert "project" in item
    assert "step" in item
    assert "task" in item
    assert "status" in item
    assert "actions" in item


@pytest.mark.anyio
async def test_get_worklist_with_pagination(client: AsyncClient):
    """Test worklist pagination."""
    response = await client.get("/api/worklist?page=1&pageSize=5")
    assert response.status_code == 200
    data = response.json()
    assert data["pagination"]["page_size"] == 5
    assert data["pagination"]["current_page"] == 1
    assert len(data["data"]) <= 5


@pytest.mark.anyio
async def test_get_worklist_with_search(client: AsyncClient):
    """Test worklist search."""
    response = await client.get("/api/worklist?search=Blue+Wave")
    assert response.status_code == 200
    data = response.json()
    # All results should be from Blue Wave
    for item in data["data"]:
        assert item["client"]["name"] == "Blue Wave"


@pytest.mark.anyio
async def test_get_filters(client: AsyncClient):
    """Test getting filter options."""
    response = await client.get("/api/worklist/filters")
    assert response.status_code == 200
    data = response.json()
    assert "clients" in data
    assert "statuses" in data
    assert "task_types" in data
    assert len(data["clients"]) > 0
    assert len(data["statuses"]) > 0
    assert len(data["task_types"]) > 0


@pytest.mark.anyio
async def test_get_user_profile(client: AsyncClient):
    """Test getting current user profile."""
    response = await client.get("/api/users/me")
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Matthew Hogger"
    assert data["role"] == "Solution Architect"
    assert "email" in data
    assert "preferences" in data


@pytest.mark.anyio
async def test_execute_task_action(client: AsyncClient):
    """Test executing a task action."""
    # Get a pending review task first
    response = await client.get("/api/worklist?statuses=PENDING")
    assert response.status_code == 200
    data = response.json()

    # Find a task with MARK_COMPLETE action
    task_id = None
    for item in data["data"]:
        if "MARK_COMPLETE" in item["actions"]:
            task_id = item["id"]
            break

    if task_id:
        # Execute the action
        response = await client.post(
            f"/api/worklist/{task_id}/actions",
            json={"action": "MARK_COMPLETE", "comment": "Test completion"},
        )
        assert response.status_code == 200
        result = response.json()
        assert result["success"] is True
        assert result["task"]["status"] == "COMPLETED"


@pytest.mark.anyio
async def test_execute_action_invalid_task(client: AsyncClient):
    """Test executing action on non-existent task."""
    response = await client.post(
        "/api/worklist/invalid-task-id/actions",
        json={"action": "MARK_COMPLETE"},
    )
    assert response.status_code == 404
