"""API tests for AIRE Worklist."""

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.mark.anyio
async def test_health_check():
    """Test health check endpoint returns 200."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as client:
        response = await client.get("/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert data["service"] == "aire-worklist"


@pytest.mark.anyio
async def test_get_worklist():
    """Test GET /api/v1/worklist returns paginated list."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as client:
        response = await client.get("/api/v1/worklist")
        assert response.status_code == 200
        data = response.json()
        assert "data" in data
        assert "pagination" in data
        assert isinstance(data["data"], list)
        assert len(data["data"]) <= 10  # default limit
        assert data["pagination"]["currentPage"] == 1
        assert data["pagination"]["totalResults"] >= 1


@pytest.mark.anyio
async def test_get_worklist_with_pagination():
    """Test worklist pagination parameters."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as client:
        response = await client.get("/api/v1/worklist?page=1&limit=5")
        assert response.status_code == 200
        data = response.json()
        assert len(data["data"]) <= 5
        assert data["pagination"]["resultsPerPage"] == 5


@pytest.mark.anyio
async def test_get_worklist_with_search():
    """Test worklist search functionality."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as client:
        response = await client.get("/api/v1/worklist?search=Blue%20Wave")
        assert response.status_code == 200
        data = response.json()
        # Should only return tasks for Blue Wave client
        for item in data["data"]:
            assert item["client"]["name"] == "Blue Wave"


@pytest.mark.anyio
async def test_get_worklist_filters():
    """Test GET /api/v1/worklist/filters returns filter options."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as client:
        response = await client.get("/api/v1/worklist/filters")
        assert response.status_code == 200
        data = response.json()
        assert "clients" in data
        assert "statuses" in data
        assert "projects" in data
        assert len(data["clients"]) >= 1
        assert len(data["statuses"]) == 4
        assert "Approval" in data["statuses"]
        assert "Completed" in data["statuses"]
        assert "Input Required" in data["statuses"]
        assert "Review" in data["statuses"]


@pytest.mark.anyio
async def test_update_task_status():
    """Test PATCH /api/v1/worklist/{taskId}/status updates status."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as client:
        # First get a task ID
        list_response = await client.get("/api/v1/worklist")
        assert list_response.status_code == 200
        tasks = list_response.json()["data"]
        assert len(tasks) > 0
        task_id = tasks[0]["id"]

        # Update status
        response = await client.patch(
            f"/api/v1/worklist/{task_id}/status",
            json={"status": "Completed"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == task_id
        assert data["status"] == "Completed"
        assert "updatedAt" in data


@pytest.mark.anyio
async def test_update_task_status_not_found():
    """Test PATCH /api/v1/worklist/{taskId}/status returns 404 for unknown task."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as client:
        response = await client.patch(
            "/api/v1/worklist/nonexistent-task-id/status",
            json={"status": "Completed"}
        )
        assert response.status_code == 404
