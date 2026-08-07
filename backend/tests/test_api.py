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
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "timestamp" in data


@pytest.mark.anyio
async def test_get_worklist():
    """Test getting worklist returns 200 with client data."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/worklist")
    assert response.status_code == 200
    data = response.json()
    assert "data" in data
    assert "pagination" in data
    assert "clients" in data["data"]
    assert len(data["data"]["clients"]) > 0
    assert data["data"]["totalClients"] == 5


@pytest.mark.anyio
async def test_get_worklist_with_pagination():
    """Test worklist pagination."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/worklist?page=1&pageSize=2")
    assert response.status_code == 200
    data = response.json()
    assert len(data["data"]["clients"]) == 2
    assert data["pagination"]["page"] == 1
    assert data["pagination"]["pageSize"] == 2


@pytest.mark.anyio
async def test_get_worklist_with_search():
    """Test worklist search."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/worklist?search=Blue")
    assert response.status_code == 200
    data = response.json()
    assert len(data["data"]["clients"]) >= 1
    # Should contain Blue Wave
    client_names = [c["name"] for c in data["data"]["clients"]]
    assert "Blue Wave" in client_names


@pytest.mark.anyio
async def test_get_worklist_filters():
    """Test getting filter options returns all clients."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/worklist/filters")
    assert response.status_code == 200
    data = response.json()
    assert "clients" in data
    assert len(data["clients"]) == 5
    client_names = [c["name"] for c in data["clients"]]
    assert "Blue Wave" in client_names
    assert "Apex Global" in client_names


@pytest.mark.anyio
async def test_update_task_status():
    """Test updating a task status."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # First get the worklist to get a task ID
        worklist_response = await client.get("/api/worklist")
        worklist_data = worklist_response.json()
        
        # Get first task ID from first project of first client
        first_client = worklist_data["data"]["clients"][0]
        first_project = first_client["projects"][0]
        first_task = first_project["tasks"][0]
        task_id = first_task["id"]
        
        # Update the task status
        response = await client.patch(
            f"/api/tasks/{task_id}/status",
            json={"status": "Completed"},
        )
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == task_id
    assert data["status"] == "Completed"
    assert "updatedAt" in data


@pytest.mark.anyio
async def test_update_task_status_not_found():
    """Test updating a non-existent task returns 404."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.patch(
            "/api/tasks/non-existent-id/status",
            json={"status": "Completed"},
        )
    assert response.status_code == 404


@pytest.mark.anyio
async def test_get_user_profile():
    """Test getting user profile."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/user/profile")
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Matthew Hogger"
    assert data["role"] == "Solution Architect"


@pytest.mark.anyio
async def test_get_recent_chats():
    """Test getting recent chats."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/chats/recent")
    assert response.status_code == 200
    data = response.json()
    assert "chats" in data
    assert len(data["chats"]) >= 1
