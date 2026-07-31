"""API tests for Planify backend."""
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
    """Test health check endpoint."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "planify"


@pytest.mark.anyio
async def test_list_users(client: AsyncClient):
    """Test listing users."""
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert "users" in data
    assert "stats" in data
    assert isinstance(data["users"], list)
    assert len(data["users"]) > 0


@pytest.mark.anyio
async def test_list_users_search(client: AsyncClient):
    """Test searching users."""
    response = await client.get("/api/users?search=sarah")
    assert response.status_code == 200
    data = response.json()
    assert all("sarah" in u["email"].lower() or "sarah" in u["full_name"].lower() for u in data["users"])


@pytest.mark.anyio
async def test_create_user(client: AsyncClient):
    """Test creating a user."""
    user_data = {
        "full_name": "Test User",
        "email": "testuser@example.com",
        "role": "member",
        "status": "active",
        "avatar_color": "#FF5733",
    }
    response = await client.post("/api/users", json=user_data)
    assert response.status_code == 201
    data = response.json()
    assert data["full_name"] == "Test User"
    assert data["email"] == "testuser@example.com"
    assert "id" in data


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    """Test getting a non-existent user."""
    response = await client.get("/api/users/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_projects(client: AsyncClient):
    """Test listing projects."""
    response = await client.get("/api/projects")
    assert response.status_code == 200
    data = response.json()
    assert "projects" in data
    assert "stats" in data
    assert isinstance(data["projects"], list)
    assert len(data["projects"]) > 0


@pytest.mark.anyio
async def test_list_projects_search(client: AsyncClient):
    """Test searching projects."""
    response = await client.get("/api/projects?search=website")
    assert response.status_code == 200
    data = response.json()
    assert all("website" in p["name"].lower() for p in data["projects"])


@pytest.mark.anyio
async def test_create_project(client: AsyncClient):
    """Test creating a project."""
    project_data = {
        "name": "Test Project",
        "description": "A test project",
        "status": "planning",
        "due_date": "2026-12-31",
    }
    response = await client.post("/api/projects", json=project_data)
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Project"
    assert "id" in data


@pytest.mark.anyio
async def test_get_project_not_found(client: AsyncClient):
    """Test getting a non-existent project."""
    response = await client.get("/api/projects/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_tasks(client: AsyncClient):
    """Test listing tasks."""
    response = await client.get("/api/tasks")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_task_not_found(client: AsyncClient):
    """Test getting a non-existent task."""
    response = await client.get("/api/tasks/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_user(client: AsyncClient):
    """Test updating a user."""
    # First create a user
    user_data = {
        "full_name": "Update Test",
        "email": "update@example.com",
        "role": "member",
        "status": "active",
        "avatar_color": "#123456",
    }
    create_response = await client.post("/api/users", json=user_data)
    user_id = create_response.json()["id"]
    
    # Update the user
    update_data = {"full_name": "Updated Name"}
    response = await client.patch(f"/api/users/{user_id}", json=update_data)
    assert response.status_code == 200
    data = response.json()
    assert data["full_name"] == "Updated Name"


@pytest.mark.anyio
async def test_update_project(client: AsyncClient):
    """Test updating a project."""
    # First create a project
    project_data = {
        "name": "Update Test Project",
        "status": "planning",
    }
    create_response = await client.post("/api/projects", json=project_data)
    project_id = create_response.json()["id"]
    
    # Update the project
    update_data = {"name": "Updated Project Name", "status": "on_track"}
    response = await client.patch(f"/api/projects/{project_id}", json=update_data)
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Updated Project Name"
    assert data["status"] == "on_track"


@pytest.mark.anyio
async def test_project_stats(client: AsyncClient):
    """Test project statistics in list response."""
    response = await client.get("/api/projects")
    assert response.status_code == 200
    data = response.json()
    stats = data["stats"]
    assert "total" in stats
    assert "on_track" in stats
    assert "at_risk" in stats
    assert "overdue" in stats
    assert "planning" in stats
    assert "total_tasks" in stats


@pytest.mark.anyio
async def test_user_stats(client: AsyncClient):
    """Test user statistics in list response."""
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    stats = data["stats"]
    assert "total" in stats
    assert "admins" in stats
    assert "members" in stats
    assert "active" in stats
    assert "pending" in stats
    assert "total_tasks" in stats
