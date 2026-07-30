"""API tests for AIRE Worklist."""

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.mark.anyio
async def test_health_check():
    """Test health endpoint returns 200."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"


@pytest.mark.anyio
async def test_get_worklist():
    """Test worklist endpoint returns paginated items."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/worklist")
        assert response.status_code == 200
        data = response.json()
        assert "data" in data
        assert "items" in data["data"]
        assert "pagination" in data["data"]
        assert isinstance(data["data"]["items"], list)
        assert len(data["data"]["items"]) <= 10  # Default limit


@pytest.mark.anyio
async def test_get_worklist_with_pagination():
    """Test worklist pagination parameters."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/worklist?page=1&limit=5")
        assert response.status_code == 200
        data = response.json()
        assert data["data"]["pagination"]["resultsPerPage"] == 5


@pytest.mark.anyio
async def test_get_worklist_with_search():
    """Test worklist search filter."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/worklist?search=Blue Wave")
        assert response.status_code == 200
        data = response.json()
        # All items should match the search
        for item in data["data"]["items"]:
            assert "Blue Wave" in item["client"]


@pytest.mark.anyio
async def test_get_worklist_item_not_found():
    """Test getting non-existent work item returns 404."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/worklist/non-existent-id")
        assert response.status_code == 404


@pytest.mark.anyio
async def test_update_status():
    """Test status update endpoint."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # First get an item
        list_response = await client.get("/api/v1/worklist")
        items = list_response.json()["data"]["items"]
        assert len(items) > 0
        item_id = items[0]["id"]

        # Update its status
        response = await client.patch(
            f"/api/v1/worklist/{item_id}/status",
            json={"status": "Completed", "notes": "Test completion"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["data"]["status"] == "Completed"


@pytest.mark.anyio
async def test_update_status_not_found():
    """Test status update on non-existent item returns 404."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.patch(
            "/api/v1/worklist/non-existent-id/status",
            json={"status": "Completed"},
        )
        assert response.status_code == 404


@pytest.mark.anyio
async def test_get_current_user():
    """Test current user endpoint."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/user/me")
        assert response.status_code == 200
        data = response.json()
        assert "data" in data
        assert "name" in data["data"]
        assert data["data"]["name"] == "Matthew Hogger"
