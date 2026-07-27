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
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as ac:
        yield ac


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health check endpoint."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"


@pytest.mark.anyio
async def test_list_projects(client: AsyncClient):
    """Test listing projects."""
    response = await client.get("/api/projects")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_get_project_stats(client: AsyncClient):
    """Test getting project statistics."""
    response = await client.get("/api/projects/stats")
    assert response.status_code == 200
    data = response.json()
    assert "total" in data
    assert "onTrack" in data
    assert "totalTasks" in data


@pytest.mark.anyio
async def test_create_project(client: AsyncClient):
    """Test creating a project."""
    response = await client.post("/api/projects", json={
        "name": "Test Project",
        "description": "A test project",
        "status": "Planning",
        "dueDate": "2026-12-31",
        "memberIds": []
    })
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Project"
    assert "id" in data


@pytest.mark.anyio
async def test_get_project_not_found(client: AsyncClient):
    """Test getting a non-existent project."""
    response = await client.get("/api/projects/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_project(client: AsyncClient):
    """Test updating a project."""
    # First create a project
    create_response = await client.post("/api/projects", json={
        "name": "Update Test Project",
        "status": "Planning",
        "memberIds": []
    })
    project_id = create_response.json()["id"]
    
    # Update it
    update_response = await client.put(f"/api/projects/{project_id}", json={
        "name": "Updated Project Name",
        "status": "On track"
    })
    assert update_response.status_code == 200
    data = update_response.json()
    assert data["name"] == "Updated Project Name"
    assert data["status"] == "On track"


@pytest.mark.anyio
async def test_delete_project(client: AsyncClient):
    """Test deleting a project."""
    # First create a project
    create_response = await client.post("/api/projects", json={
        "name": "Delete Test Project",
        "status": "Planning",
        "memberIds": []
    })
    project_id = create_response.json()["id"]
    
    # Delete it
    delete_response = await client.delete(f"/api/projects/{project_id}")
    assert delete_response.status_code == 200
    
    # Verify it's gone
    get_response = await client.get(f"/api/projects/{project_id}")
    assert get_response.status_code == 404


@pytest.mark.anyio
async def test_list_users(client: AsyncClient):
    """Test listing users."""
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_get_user_stats(client: AsyncClient):
    """Test getting user statistics."""
    response = await client.get("/api/users/stats")
    assert response.status_code == 200
    data = response.json()
    assert "total" in data
    assert "admins" in data
    assert "members" in data


@pytest.mark.anyio
async def test_create_user(client: AsyncClient):
    """Test creating a user."""
    response = await client.post("/api/users", json={
        "fullName": "Test User",
        "email": "testuser@example.com",
        "role": "Member",
        "status": "Active",
        "avatarColor": "#6366F1"
    })
    assert response.status_code == 201
    data = response.json()
    assert data["fullName"] == "Test User"
    assert data["email"] == "testuser@example.com"
    assert "id" in data


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    """Test getting a non-existent user."""
    response = await client.get("/api/users/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_user(client: AsyncClient):
    """Test updating a user."""
    # First create a user
    create_response = await client.post("/api/users", json={
        "fullName": "Update Test User",
        "email": "updatetest@example.com",
        "role": "Member",
        "status": "Active",
        "avatarColor": "#818CF8"
    })
    user_id = create_response.json()["id"]
    
    # Update it
    update_response = await client.put(f"/api/users/{user_id}", json={
        "fullName": "Updated User Name",
        "role": "Admin"
    })
    assert update_response.status_code == 200
    data = update_response.json()
    assert data["fullName"] == "Updated User Name"
    assert data["role"] == "Admin"


@pytest.mark.anyio
async def test_search_projects(client: AsyncClient):
    """Test searching projects."""
    response = await client.get("/api/projects?search=Website")
    assert response.status_code == 200
    data = response.json()
    # Should find Website Redesign Q3
    assert any("Website" in p["name"] for p in data)


@pytest.mark.anyio
async def test_search_users(client: AsyncClient):
    """Test searching users."""
    response = await client.get("/api/users?search=sarah")
    assert response.status_code == 200
    data = response.json()
    # Should find Sarah Lin
    assert any("Sarah" in u["fullName"] or "sarah" in u["email"] for u in data)
