"""API tests for Planify backend."""

import pytest
from httpx import AsyncClient, ASGITransport

from src.main import app


@pytest.fixture
async def client():
    """Create async test client."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "planify-api"


@pytest.mark.anyio
async def test_list_projects(client: AsyncClient):
    """Test listing projects returns 200 with list."""
    response = await client.get("/api/projects")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 1  # Seed data creates projects


@pytest.mark.anyio
async def test_get_project_stats(client: AsyncClient):
    """Test project stats endpoint."""
    response = await client.get("/api/projects/stats")
    assert response.status_code == 200
    data = response.json()
    assert "total" in data
    assert "on_track" in data
    assert "at_risk" in data
    assert "planning" in data
    assert "overdue" in data


@pytest.mark.anyio
async def test_create_project(client: AsyncClient):
    """Test creating a project."""
    response = await client.post("/api/projects", json={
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
    """Test getting non-existent project returns 404."""
    response = await client.get("/api/projects/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_users(client: AsyncClient):
    """Test listing users returns 200 with list."""
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 1  # Seed data creates users


@pytest.mark.anyio
async def test_get_user_stats(client: AsyncClient):
    """Test user stats endpoint."""
    response = await client.get("/api/users/stats")
    assert response.status_code == 200
    data = response.json()
    assert "total" in data
    assert "admins" in data
    assert "members" in data
    assert "active" in data
    assert "pending" in data


@pytest.mark.anyio
async def test_create_user(client: AsyncClient):
    """Test creating a user."""
    response = await client.post("/api/users", json={
        "full_name": "Test User",
        "email": "testuser@example.com",
        "role": "member",
        "status": "active",
        "avatar_color": "#FF5733",
        "project_ids": []
    })
    assert response.status_code == 201
    data = response.json()
    assert data["full_name"] == "Test User"
    assert data["email"] == "testuser@example.com"
    assert data["initials"] == "TU"
    assert "id" in data


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    """Test getting non-existent user returns 404."""
    response = await client.get("/api/users/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_project(client: AsyncClient):
    """Test updating a project."""
    # First create a project
    create_response = await client.post("/api/projects", json={
        "name": "Update Test",
        "status": "planning"
    })
    assert create_response.status_code == 201
    project_id = create_response.json()["id"]
    
    # Now update it
    update_response = await client.put(f"/api/projects/{project_id}", json={
        "name": "Updated Name",
        "status": "on_track"
    })
    assert update_response.status_code == 200
    data = update_response.json()
    assert data["name"] == "Updated Name"
    assert data["status"] == "on_track"


@pytest.mark.anyio
async def test_search_projects(client: AsyncClient):
    """Test searching projects by name."""
    response = await client.get("/api/projects?search=Website")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    # All results should contain "Website" in name
    for project in data:
        assert "website" in project["name"].lower()


@pytest.mark.anyio
async def test_search_users(client: AsyncClient):
    """Test searching users by name or email."""
    response = await client.get("/api/users?search=sarah")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    # All results should contain "sarah" in name or email
    for user in data:
        assert "sarah" in user["full_name"].lower() or "sarah" in user["email"].lower()


@pytest.mark.anyio
async def test_list_tasks(client: AsyncClient):
    """Test listing tasks returns 200 with list."""
    response = await client.get("/api/tasks")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
