"""API tests for Planify backend."""

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as ac:
        yield ac


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    response = await client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}


@pytest.mark.anyio
async def test_list_projects(client: AsyncClient):
    response = await client.get("/api/projects")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 10  # We seeded 10 projects


@pytest.mark.anyio
async def test_get_project_not_found(client: AsyncClient):
    response = await client.get("/api/projects/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_users(client: AsyncClient):
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 9  # We seeded 9+ users


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    response = await client.get("/api/users/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_user(client: AsyncClient):
    user_data = {
        "full_name": "Test User",
        "email": "testuser@example.com",
        "role": "member",
        "status": "active",
        "avatar_color": "#FF0000"
    }
    response = await client.post("/api/users", json=user_data)
    assert response.status_code == 201
    data = response.json()
    assert data["full_name"] == "Test User"
    assert data["email"] == "testuser@example.com"
    assert "id" in data


@pytest.mark.anyio
async def test_create_user_duplicate_email(client: AsyncClient):
    # First user
    user_data = {
        "full_name": "First User",
        "email": "duplicate@example.com",
        "role": "member",
        "status": "active",
        "avatar_color": "#FF0000"
    }
    response1 = await client.post("/api/users", json=user_data)
    assert response1.status_code == 201
    
    # Duplicate email should fail
    user_data2 = {
        "full_name": "Second User",
        "email": "duplicate@example.com",
        "role": "admin",
        "status": "active",
        "avatar_color": "#00FF00"
    }
    response2 = await client.post("/api/users", json=user_data2)
    assert response2.status_code == 400


@pytest.mark.anyio
async def test_create_project(client: AsyncClient):
    project_data = {
        "name": "Test Project",
        "description": "A test project",
        "status": "planning",
        "due_date": "2026-12-31",
        "member_ids": []
    }
    response = await client.post("/api/projects", json=project_data)
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Project"
    assert "id" in data


@pytest.mark.anyio
async def test_update_project(client: AsyncClient):
    # First, get a project
    list_response = await client.get("/api/projects")
    projects = list_response.json()
    assert len(projects) > 0
    project_id = projects[0]["id"]
    
    # Update it
    update_data = {"name": "Updated Project Name"}
    response = await client.put(f"/api/projects/{project_id}", json=update_data)
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Updated Project Name"


@pytest.mark.anyio
async def test_project_stats(client: AsyncClient):
    response = await client.get("/api/stats/projects")
    assert response.status_code == 200
    data = response.json()
    assert "total" in data
    assert "on_track" in data
    assert "at_risk" in data
    assert "overdue" in data
    assert "planning" in data
    assert "total_tasks" in data


@pytest.mark.anyio
async def test_user_stats(client: AsyncClient):
    response = await client.get("/api/stats/users")
    assert response.status_code == 200
    data = response.json()
    assert "total" in data
    assert "admins" in data
    assert "members" in data
    assert "active" in data
    assert "pending" in data


@pytest.mark.anyio
async def test_search_projects(client: AsyncClient):
    response = await client.get("/api/projects", params={"search": "Mobile"})
    assert response.status_code == 200
    data = response.json()
    # Should find projects with "Mobile" in name
    assert any("Mobile" in p["name"] for p in data)


@pytest.mark.anyio
async def test_search_users(client: AsyncClient):
    response = await client.get("/api/users", params={"search": "sarah"})
    assert response.status_code == 200
    data = response.json()
    # Should find Sarah
    assert any("sarah" in u["email"].lower() or "sarah" in u["full_name"].lower() for u in data)


@pytest.mark.anyio
async def test_invitations(client: AsyncClient):
    response = await client.get("/api/invitations")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_invite_user(client: AsyncClient):
    invite_data = {"email": "newinvite@example.com"}
    response = await client.post("/api/users/invite", json=invite_data)
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "newinvite@example.com"
    assert "token" in data


@pytest.mark.anyio
async def test_tasks_list(client: AsyncClient):
    response = await client.get("/api/tasks")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_assignable_projects(client: AsyncClient):
    response = await client.get("/api/assignments/projects")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
