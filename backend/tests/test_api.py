"""
API tests for Planify.
"""
import pytest
from httpx import AsyncClient, ASGITransport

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
    """Test health check endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "planify"


@pytest.mark.anyio
async def test_get_dashboard_stats(client: AsyncClient):
    """Test dashboard stats endpoint returns 200."""
    response = await client.get("/api/v1/dashboard/stats")
    assert response.status_code == 200
    data = response.json()
    assert "total_projects" in data
    assert "total_users" in data
    assert "total_tasks" in data


@pytest.mark.anyio
async def test_list_projects(client: AsyncClient):
    """Test list projects endpoint returns 200 with list."""
    response = await client.get("/api/v1/projects")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert isinstance(data["items"], list)


@pytest.mark.anyio
async def test_create_project(client: AsyncClient):
    """Test create project returns 201."""
    response = await client.post("/api/v1/projects", json={
        "name": "Test Project",
        "description": "A test project",
        "status": "planning",
        "member_ids": []
    })
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Project"
    assert data["status"] == "planning"
    assert "id" in data


@pytest.mark.anyio
async def test_get_project_not_found(client: AsyncClient):
    """Test get non-existent project returns 404."""
    response = await client.get("/api/v1/projects/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_users(client: AsyncClient):
    """Test list users endpoint returns 200 with list."""
    response = await client.get("/api/v1/users")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert isinstance(data["items"], list)


@pytest.mark.anyio
async def test_create_user(client: AsyncClient):
    """Test create user returns 201."""
    response = await client.post("/api/v1/users", json={
        "full_name": "Test User",
        "email": "testuser123@acme.com",
        "role": "member",
        "status": "pending",
        "avatar_color": "#6366F1"
    })
    assert response.status_code == 201
    data = response.json()
    assert data["full_name"] == "Test User"
    assert data["email"] == "testuser123@acme.com"
    assert "id" in data


@pytest.mark.anyio
async def test_create_user_duplicate_email(client: AsyncClient):
    """Test create user with duplicate email returns 400."""
    # First create a user
    await client.post("/api/v1/users", json={
        "full_name": "First User",
        "email": "duplicate@acme.com",
        "role": "member",
        "status": "pending",
        "avatar_color": "#6366F1"
    })
    
    # Try to create another with same email
    response = await client.post("/api/v1/users", json={
        "full_name": "Second User",
        "email": "duplicate@acme.com",
        "role": "member",
        "status": "pending",
        "avatar_color": "#6366F1"
    })
    assert response.status_code == 400


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    """Test get non-existent user returns 404."""
    response = await client.get("/api/v1/users/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_project(client: AsyncClient):
    """Test update project returns 200."""
    # First create a project
    create_response = await client.post("/api/v1/projects", json={
        "name": "Project to Update",
        "status": "planning",
        "member_ids": []
    })
    project_id = create_response.json()["id"]
    
    # Update it
    response = await client.put(f"/api/v1/projects/{project_id}", json={
        "name": "Updated Project Name",
        "status": "on_track"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Updated Project Name"
    assert data["status"] == "on_track"


@pytest.mark.anyio
async def test_delete_project(client: AsyncClient):
    """Test delete project returns success."""
    # First create a project
    create_response = await client.post("/api/v1/projects", json={
        "name": "Project to Delete",
        "status": "planning",
        "member_ids": []
    })
    project_id = create_response.json()["id"]
    
    # Delete it
    response = await client.delete(f"/api/v1/projects/{project_id}")
    assert response.status_code == 200
    
    # Verify it's gone
    get_response = await client.get(f"/api/v1/projects/{project_id}")
    assert get_response.status_code == 404


@pytest.mark.anyio
async def test_list_tasks(client: AsyncClient):
    """Test list tasks endpoint returns 200."""
    response = await client.get("/api/v1/tasks")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_project_search(client: AsyncClient):
    """Test project search filters results."""
    response = await client.get("/api/v1/projects?search=Mobile")
    assert response.status_code == 200
    data = response.json()
    # Should return results containing "Mobile" in name
    for item in data["items"]:
        assert "mobile" in item["name"].lower()


@pytest.mark.anyio
async def test_user_search(client: AsyncClient):
    """Test user search filters results."""
    response = await client.get("/api/v1/users?search=sarah")
    assert response.status_code == 200
    data = response.json()
    # Should return results containing "sarah" in name or email
    for item in data["items"]:
        assert "sarah" in item["full_name"].lower() or "sarah" in item["email"].lower()
