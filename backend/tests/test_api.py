"""Tests for AIRE Worklist API."""

import pytest
from httpx import AsyncClient, ASGITransport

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
    """Test health check endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"


@pytest.mark.anyio
async def test_get_worklist(client: AsyncClient):
    """Test GET /api/v1/worklist returns hierarchical data."""
    response = await client.get("/api/v1/worklist")
    assert response.status_code == 200
    data = response.json()
    
    # Check structure
    assert "data" in data
    assert "pagination" in data
    assert "totalTasks" in data["data"]
    assert "totalClients" in data["data"]
    assert "clients" in data["data"]
    
    # Should have 5 clients with 15 total tasks
    assert data["data"]["totalClients"] == 5
    assert data["data"]["totalTasks"] == 15
    
    # Check first client structure
    clients = data["data"]["clients"]
    assert len(clients) > 0
    first_client = clients[0]
    assert "id" in first_client
    assert "name" in first_client
    assert "projectCount" in first_client
    assert "taskCount" in first_client
    assert "projects" in first_client


@pytest.mark.anyio
async def test_get_worklist_with_pagination(client: AsyncClient):
    """Test worklist pagination."""
    response = await client.get("/api/v1/worklist?page=1&pageSize=2")
    assert response.status_code == 200
    data = response.json()
    
    # Should have at most 2 clients per page
    assert len(data["data"]["clients"]) <= 2
    assert data["pagination"]["page"] == 1
    assert data["pagination"]["pageSize"] == 2
    assert data["pagination"]["totalPages"] >= 1


@pytest.mark.anyio
async def test_get_worklist_with_search(client: AsyncClient):
    """Test worklist search."""
    response = await client.get("/api/v1/worklist?search=Blue")
    assert response.status_code == 200
    data = response.json()
    
    # Should only return Blue Wave
    assert data["data"]["totalClients"] == 1
    assert data["data"]["clients"][0]["name"] == "Blue Wave"


@pytest.mark.anyio
async def test_get_flat_worklist(client: AsyncClient):
    """Test GET /api/v1/worklist/flat returns flat table data."""
    response = await client.get("/api/v1/worklist/flat")
    assert response.status_code == 200
    data = response.json()
    
    # Check structure
    assert "data" in data
    assert "pagination" in data
    assert "totalTasks" in data["data"]
    assert "tasks" in data["data"]
    
    # Check task structure
    tasks = data["data"]["tasks"]
    assert len(tasks) > 0
    first_task = tasks[0]
    assert "id" in first_task
    assert "clientName" in first_task
    assert "projectName" in first_task
    assert "stepName" in first_task
    assert "taskName" in first_task
    assert "status" in first_task


@pytest.mark.anyio
async def test_get_clients_for_filter(client: AsyncClient):
    """Test GET /api/v1/worklist/clients returns client list."""
    response = await client.get("/api/v1/worklist/clients")
    assert response.status_code == 200
    data = response.json()
    
    assert "clients" in data
    clients = data["clients"]
    assert len(clients) == 5
    
    # Check structure
    first_client = clients[0]
    assert "id" in first_client
    assert "name" in first_client


@pytest.mark.anyio
async def test_get_projects_for_filter(client: AsyncClient):
    """Test GET /api/v1/worklist/projects returns project list."""
    response = await client.get("/api/v1/worklist/projects")
    assert response.status_code == 200
    data = response.json()
    
    assert "projects" in data
    projects = data["projects"]
    assert len(projects) > 0
    
    # Check structure
    first_project = projects[0]
    assert "id" in first_project
    assert "name" in first_project
    assert "clientId" in first_project


@pytest.mark.anyio
async def test_update_task_status(client: AsyncClient):
    """Test PATCH /api/v1/tasks/{id}/status updates task."""
    # First get a task ID
    worklist_response = await client.get("/api/v1/worklist/flat")
    tasks = worklist_response.json()["data"]["tasks"]
    
    # Find a task that's not completed
    task_to_update = None
    for task in tasks:
        if task["status"] != "COMPLETED":
            task_to_update = task
            break
    
    assert task_to_update is not None, "No non-completed task found"
    
    # Update the task status
    response = await client.patch(
        f"/api/v1/tasks/{task_to_update['id']}/status",
        json={"status": "COMPLETED"}
    )
    assert response.status_code == 200
    data = response.json()
    
    assert data["id"] == task_to_update["id"]
    assert data["status"] == "COMPLETED"
    assert "updatedAt" in data


@pytest.mark.anyio
async def test_update_task_status_not_found(client: AsyncClient):
    """Test PATCH /api/v1/tasks/{id}/status returns 404 for invalid ID."""
    response = await client.patch(
        "/api/v1/tasks/invalid-id/status",
        json={"status": "COMPLETED"}
    )
    assert response.status_code == 404
