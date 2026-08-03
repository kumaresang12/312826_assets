"""API tests for AIRE Worklist."""

import pytest
from httpx import ASGITransport, AsyncClient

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
    """Test health check endpoint."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "aire-worklist"


@pytest.mark.anyio
async def test_get_worklist(client: AsyncClient):
    """Test get worklist endpoint returns paginated list."""
    response = await client.get("/api/v1/worklist")
    assert response.status_code == 200
    data = response.json()
    assert "data" in data
    assert "pagination" in data
    assert "filters" in data
    assert isinstance(data["data"], list)
    assert data["pagination"]["page"] == 1
    assert data["pagination"]["limit"] == 10


@pytest.mark.anyio
async def test_get_worklist_with_search(client: AsyncClient):
    """Test worklist search functionality."""
    response = await client.get("/api/v1/worklist?search=SAP")
    assert response.status_code == 200
    data = response.json()
    # Results should contain SAP-related tasks
    for task in data["data"]:
        search_fields = [
            task["client"]["name"].lower(),
            task["project"]["name"].lower(),
            task["step"]["phase"].lower(),
            task["step"]["stage"].lower(),
            task["task_type"].lower(),
        ]
        assert any("sap" in field for field in search_fields)


@pytest.mark.anyio
async def test_get_worklist_with_pagination(client: AsyncClient):
    """Test worklist pagination."""
    response = await client.get("/api/v1/worklist?page=1&limit=5")
    assert response.status_code == 200
    data = response.json()
    assert data["pagination"]["limit"] == 5
    assert len(data["data"]) <= 5


@pytest.mark.anyio
async def test_get_worklist_filters(client: AsyncClient):
    """Test get worklist filters endpoint."""
    response = await client.get("/api/v1/worklist/filters")
    assert response.status_code == 200
    data = response.json()
    assert "categories" in data
    assert len(data["categories"]) > 0
    # Should have Client, Project, Status categories
    category_names = [c["category"] for c in data["categories"]]
    assert "Client" in category_names


@pytest.mark.anyio
async def test_get_clients(client: AsyncClient):
    """Test get clients endpoint."""
    response = await client.get("/api/v1/clients")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    # Check client structure
    assert "id" in data[0]
    assert "name" in data[0]
    assert "code" in data[0]


@pytest.mark.anyio
async def test_get_projects(client: AsyncClient):
    """Test get projects endpoint."""
    response = await client.get("/api/v1/projects")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    # Check project structure
    assert "id" in data[0]
    assert "name" in data[0]
    assert "client_id" in data[0]


@pytest.mark.anyio
async def test_get_projects_by_client(client: AsyncClient):
    """Test get projects filtered by client."""
    # First get a client
    clients_response = await client.get("/api/v1/clients")
    clients = clients_response.json()
    client_id = clients[0]["id"]
    
    # Get projects for that client
    response = await client.get(f"/api/v1/projects?client_id={client_id}")
    assert response.status_code == 200
    data = response.json()
    # All projects should belong to the specified client
    for project in data:
        assert project["client_id"] == client_id


@pytest.mark.anyio
async def test_get_user_profile(client: AsyncClient):
    """Test get user profile endpoint."""
    response = await client.get("/api/v1/user/profile")
    assert response.status_code == 200
    data = response.json()
    assert "id" in data
    assert "name" in data
    assert "role" in data
    assert "email" in data


@pytest.mark.anyio
async def test_get_recent_chats(client: AsyncClient):
    """Test get recent chats endpoint."""
    response = await client.get("/api/v1/chats/recent")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) <= 5  # Default limit


@pytest.mark.anyio
async def test_get_recent_chats_with_limit(client: AsyncClient):
    """Test get recent chats with custom limit."""
    response = await client.get("/api/v1/chats/recent?limit=3")
    assert response.status_code == 200
    data = response.json()
    assert len(data) <= 3


@pytest.mark.anyio
async def test_get_task_not_found(client: AsyncClient):
    """Test get task with invalid ID returns 404."""
    response = await client.get("/api/v1/tasks/invalid-id-12345")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_task_status(client: AsyncClient):
    """Test update task status endpoint."""
    # First get the worklist to find a task ID
    worklist_response = await client.get("/api/v1/worklist")
    worklist = worklist_response.json()
    
    if worklist["data"]:
        task_id = worklist["data"][0]["id"]
        
        # Update the task status
        response = await client.patch(
            f"/api/v1/tasks/{task_id}/status",
            json={"status": "completed"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "completed"


@pytest.mark.anyio
async def test_update_task_status_not_found(client: AsyncClient):
    """Test update task status with invalid ID returns 404."""
    response = await client.patch(
        "/api/v1/tasks/invalid-id-12345/status",
        json={"status": "completed"}
    )
    assert response.status_code == 404
