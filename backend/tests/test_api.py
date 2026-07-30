"""API tests for Planify."""

import pytest
from httpx import ASGITransport, AsyncClient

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
async def test_list_projects(client: AsyncClient):
    """Test listing projects returns 200 and a list."""
    response = await client.get("/api/projects")
    assert response.status_code == 200
    data = response.json()
    assert "projects" in data
    assert "total" in data
    assert isinstance(data["projects"], list)
    assert data["total"] > 0  # Seed data should exist


@pytest.mark.anyio
async def test_get_project(client: AsyncClient):
    """Test getting a single project."""
    # First get list to find a valid ID
    list_response = await client.get("/api/projects")
    projects = list_response.json()["projects"]
    assert len(projects) > 0
    
    project_id = projects[0]["id"]
    response = await client.get(f"/api/projects/{project_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == project_id


@pytest.mark.anyio
async def test_get_project_not_found(client: AsyncClient):
    """Test getting a non-existent project returns 404."""
    response = await client.get("/api/projects/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_project(client: AsyncClient):
    """Test creating a new project."""
    response = await client.post(
        "/api/projects",
        json={
            "name": "Test Project",
            "description": "A test project",
            "status": "planning",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Project"
    assert data["status"] == "planning"
    assert "id" in data


@pytest.mark.anyio
async def test_update_project(client: AsyncClient):
    """Test updating a project."""
    # First get a project
    list_response = await client.get("/api/projects")
    projects = list_response.json()["projects"]
    project_id = projects[0]["id"]
    
    response = await client.put(
        f"/api/projects/{project_id}",
        json={"name": "Updated Project Name"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Updated Project Name"


@pytest.mark.anyio
async def test_delete_project(client: AsyncClient):
    """Test deleting a project."""
    # First create a project to delete
    create_response = await client.post(
        "/api/projects",
        json={"name": "Project to Delete", "status": "planning"},
    )
    project_id = create_response.json()["id"]
    
    response = await client.delete(f"/api/projects/{project_id}")
    assert response.status_code == 204
    
    # Verify it's gone
    get_response = await client.get(f"/api/projects/{project_id}")
    assert get_response.status_code == 404


@pytest.mark.anyio
async def test_project_task_summary(client: AsyncClient):
    """Test getting project task summary."""
    list_response = await client.get("/api/projects")
    projects = list_response.json()["projects"]
    project_id = projects[0]["id"]
    
    response = await client.get(f"/api/projects/{project_id}/tasks/summary")
    assert response.status_code == 200
    data = response.json()
    assert "completed" in data
    assert "in_progress" in data
    assert "overdue" in data
    assert "total" in data


@pytest.mark.anyio
async def test_list_users(client: AsyncClient):
    """Test listing users returns 200 and a list."""
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert "users" in data
    assert "total" in data
    assert isinstance(data["users"], list)
    assert data["total"] > 0  # Seed data should exist


@pytest.mark.anyio
async def test_get_user(client: AsyncClient):
    """Test getting a single user."""
    list_response = await client.get("/api/users")
    users = list_response.json()["users"]
    assert len(users) > 0
    
    user_id = users[0]["id"]
    response = await client.get(f"/api/users/{user_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == user_id


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    """Test getting a non-existent user returns 404."""
    response = await client.get("/api/users/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_user(client: AsyncClient):
    """Test creating a new user."""
    response = await client.post(
        "/api/users",
        json={
            "full_name": "Test User",
            "email": "testuser@acme.com",
            "role": "member",
            "status": "pending",
            "avatar_color": "#6366F1",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["full_name"] == "Test User"
    assert data["email"] == "testuser@acme.com"
    assert "id" in data


@pytest.mark.anyio
async def test_update_user(client: AsyncClient):
    """Test updating a user."""
    list_response = await client.get("/api/users")
    users = list_response.json()["users"]
    user_id = users[0]["id"]
    
    response = await client.put(
        f"/api/users/{user_id}",
        json={"full_name": "Updated User Name"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["full_name"] == "Updated User Name"


@pytest.mark.anyio
async def test_delete_user(client: AsyncClient):
    """Test deleting a user."""
    # First create a user to delete
    create_response = await client.post(
        "/api/users",
        json={
            "full_name": "User to Delete",
            "email": "deleteuser@acme.com",
            "role": "member",
        },
    )
    user_id = create_response.json()["id"]
    
    response = await client.delete(f"/api/users/{user_id}")
    assert response.status_code == 204
    
    # Verify it's gone
    get_response = await client.get(f"/api/users/{user_id}")
    assert get_response.status_code == 404


@pytest.mark.anyio
async def test_projects_summary(client: AsyncClient):
    """Test getting projects summary."""
    response = await client.get("/api/dashboard/projects-summary")
    assert response.status_code == 200
    data = response.json()
    assert "total_projects" in data
    assert "on_track" in data
    assert "at_risk" in data
    assert "overdue" in data
    assert "planning" in data
    assert "total_tasks" in data


@pytest.mark.anyio
async def test_users_summary(client: AsyncClient):
    """Test getting users summary."""
    response = await client.get("/api/dashboard/users-summary")
    assert response.status_code == 200
    data = response.json()
    assert "total_users" in data
    assert "admins" in data
    assert "members" in data
    assert "active" in data
    assert "pending" in data
    assert "total_tasks" in data


@pytest.mark.anyio
async def test_search_projects(client: AsyncClient):
    """Test searching projects by name."""
    # First create a project with a known name
    await client.post(
        "/api/projects",
        json={"name": "Searchable Test Project", "status": "planning"},
    )
    
    response = await client.get("/api/projects?search=Searchable")
    assert response.status_code == 200
    data = response.json()
    assert any("Searchable" in p["name"] for p in data["projects"])


@pytest.mark.anyio
async def test_search_users(client: AsyncClient):
    """Test searching users by name or email."""
    response = await client.get("/api/users?search=sarah")
    assert response.status_code == 200
    data = response.json()
    # Should find "Sarah Lin" from seed data
    assert any("Sarah" in u["full_name"] for u in data["users"])


@pytest.mark.anyio
async def test_update_user_assignments(client: AsyncClient):
    """Test updating user project assignments."""
    # Get a user and projects
    users_response = await client.get("/api/users")
    users = users_response.json()["users"]
    user_id = users[0]["id"]
    
    projects_response = await client.get("/api/projects")
    projects = projects_response.json()["projects"]
    project_ids = [projects[0]["id"], projects[1]["id"]]
    
    response = await client.put(
        f"/api/users/{user_id}/assignments",
        json={"project_ids": project_ids},
    )
    assert response.status_code == 200
    data = response.json()
    assigned_ids = [p["id"] for p in data["assigned_projects"]]
    assert all(pid in assigned_ids for pid in project_ids)
