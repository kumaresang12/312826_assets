"""API tests for Planify."""

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend():
    """Configure anyio to use asyncio."""
    return "asyncio"


@pytest.fixture
async def client():
    """Create async test client."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
    ) as ac:
        yield ac


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "planify"


@pytest.mark.anyio
async def test_list_projects(client: AsyncClient):
    """Test listing projects returns 200 and a list."""
    response = await client.get("/api/v1/projects")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    # Check project structure
    project = data[0]
    assert "id" in project
    assert "name" in project
    assert "status" in project
    assert "members" in project


@pytest.mark.anyio
async def test_get_project_stats(client: AsyncClient):
    """Test project stats endpoint."""
    response = await client.get("/api/v1/projects/stats")
    assert response.status_code == 200
    data = response.json()
    assert "total_projects" in data
    assert "on_track" in data
    assert "at_risk" in data
    assert "total_tasks" in data


@pytest.mark.anyio
async def test_list_users(client: AsyncClient):
    """Test listing users returns 200 and a list."""
    response = await client.get("/api/v1/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    # Check user structure
    user = data[0]
    assert "id" in user
    assert "full_name" in user
    assert "email" in user
    assert "role" in user
    assert "assigned_projects" in user


@pytest.mark.anyio
async def test_get_user_stats(client: AsyncClient):
    """Test user stats endpoint."""
    response = await client.get("/api/v1/users/stats")
    assert response.status_code == 200
    data = response.json()
    assert "total_users" in data
    assert "admins" in data
    assert "members" in data
    assert "active" in data
    assert "pending" in data


@pytest.mark.anyio
async def test_create_project(client: AsyncClient):
    """Test creating a project."""
    new_project = {
        "name": "Test Project",
        "description": "A test project",
        "status": "planning",
        "due_date": "2026-12-31",
        "member_ids": [],
    }
    response = await client.post("/api/v1/projects", json=new_project)
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Project"
    assert data["status"] == "planning"
    assert "id" in data


@pytest.mark.anyio
async def test_create_and_update_project(client: AsyncClient):
    """Test creating and updating a project."""
    # Create
    new_project = {
        "name": "Update Test Project",
        "description": "Original description",
        "status": "planning",
        "due_date": "2026-12-31",
        "member_ids": [],
    }
    create_response = await client.post("/api/v1/projects", json=new_project)
    assert create_response.status_code == 201
    project_id = create_response.json()["id"]
    
    # Update
    update_data = {
        "name": "Updated Project Name",
        "status": "on_track",
    }
    update_response = await client.put(f"/api/v1/projects/{project_id}", json=update_data)
    assert update_response.status_code == 200
    data = update_response.json()
    assert data["name"] == "Updated Project Name"
    assert data["status"] == "on_track"


@pytest.mark.anyio
async def test_get_project_not_found(client: AsyncClient):
    """Test getting a non-existent project returns 404."""
    response = await client.get("/api/v1/projects/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_user(client: AsyncClient):
    """Test creating a user."""
    new_user = {
        "full_name": "Test User",
        "email": "testuser@example.com",
        "role": "member",
        "status": "active",
        "avatar_color": "#6366F1",
    }
    response = await client.post("/api/v1/users", json=new_user)
    assert response.status_code == 201
    data = response.json()
    assert data["full_name"] == "Test User"
    assert data["email"] == "testuser@example.com"
    assert "id" in data


@pytest.mark.anyio
async def test_create_user_duplicate_email(client: AsyncClient):
    """Test creating a user with duplicate email fails."""
    new_user = {
        "full_name": "Duplicate User",
        "email": "duplicate@example.com",
        "role": "member",
        "status": "active",
        "avatar_color": "#6366F1",
    }
    # Create first user
    response1 = await client.post("/api/v1/users", json=new_user)
    assert response1.status_code == 201
    
    # Try to create second user with same email
    response2 = await client.post("/api/v1/users", json=new_user)
    assert response2.status_code == 400
    assert "already exists" in response2.json()["detail"]


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    """Test getting a non-existent user returns 404."""
    response = await client.get("/api/v1/users/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_search_projects(client: AsyncClient):
    """Test searching projects by name."""
    response = await client.get("/api/v1/projects", params={"search": "Website"})
    assert response.status_code == 200
    data = response.json()
    # All results should contain "Website" in name
    for project in data:
        assert "website" in project["name"].lower()


@pytest.mark.anyio
async def test_search_users(client: AsyncClient):
    """Test searching users by name or email."""
    response = await client.get("/api/v1/users", params={"search": "sarah"})
    assert response.status_code == 200
    data = response.json()
    # All results should contain "sarah" in name or email
    for user in data:
        assert (
            "sarah" in user["full_name"].lower()
            or "sarah" in user["email"].lower()
        )
