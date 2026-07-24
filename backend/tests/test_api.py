"""API tests for the SRT backend."""
import pytest
from httpx import AsyncClient, ASGITransport

from src.main import app


@pytest.fixture
async def client():
    """Create an async test client."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.fixture
async def auth_headers(client: AsyncClient):
    """Get auth headers for admin user."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@srt.dev",
        "password": "Admin123!",
        "role": "Admin"
    })
    assert response.status_code == 200
    token = response.json()["token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
async def agent_headers(client: AsyncClient):
    """Get auth headers for agent user."""
    response = await client.post("/api/auth/login", json={
        "email": "agent1@srt.dev",
        "password": "Password123!",
        "role": "Agent"
    })
    assert response.status_code == 200
    token = response.json()["token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
async def employee_headers(client: AsyncClient):
    """Get auth headers for employee user."""
    response = await client.post("/api/auth/login", json={
        "email": "employee1@srt.dev",
        "password": "Password123!",
        "role": "Employee"
    })
    assert response.status_code == 200
    token = response.json()["token"]
    return {"Authorization": f"Bearer {token}"}


# Health check tests
@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health check endpoint."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


# Auth tests
@pytest.mark.anyio
async def test_login_success(client: AsyncClient):
    """Test successful login."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@srt.dev",
        "password": "Admin123!",
        "role": "Admin"
    })
    assert response.status_code == 200
    data = response.json()
    assert "token" in data
    assert data["user"]["email"] == "admin@srt.dev"
    assert data["user"]["role"] == "Admin"


@pytest.mark.anyio
async def test_login_invalid_credentials(client: AsyncClient):
    """Test login with invalid credentials."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@srt.dev",
        "password": "WrongPassword",
        "role": "Admin"
    })
    assert response.status_code == 401


@pytest.mark.anyio
async def test_login_role_mismatch(client: AsyncClient):
    """Test login with wrong role."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@srt.dev",
        "password": "Admin123!",
        "role": "Employee"
    })
    assert response.status_code == 401


@pytest.mark.anyio
async def test_get_me(client: AsyncClient, auth_headers: dict):
    """Test get current user."""
    response = await client.get("/api/auth/me", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["email"] == "admin@srt.dev"


# Requests tests
@pytest.mark.anyio
async def test_list_requests(client: AsyncClient, auth_headers: dict):
    """Test list requests."""
    response = await client.get("/api/requests", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert len(data["items"]) > 0


@pytest.mark.anyio
async def test_create_request(client: AsyncClient, employee_headers: dict):
    """Test create request."""
    # First get categories
    response = await client.get("/api/categories", headers=employee_headers)
    categories = response.json()
    category = categories[0]
    sub_category = category["subCategories"][0]
    
    response = await client.post("/api/requests", headers=employee_headers, json={
        "title": "Test Request",
        "description": "This is a test request",
        "categoryId": category["id"],
        "subCategoryId": sub_category["id"],
        "priority": "Medium"
    })
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test Request"
    assert data["status"] == "Open"
    assert "SRT-" in data["ticketNumber"]


@pytest.mark.anyio
async def test_get_request(client: AsyncClient, auth_headers: dict):
    """Test get single request."""
    # First get a list
    response = await client.get("/api/requests", headers=auth_headers)
    request_id = response.json()["items"][0]["id"]
    
    response = await client.get(f"/api/requests/{request_id}", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["id"] == request_id


@pytest.mark.anyio
async def test_get_request_not_found(client: AsyncClient, auth_headers: dict):
    """Test get non-existent request."""
    response = await client.get("/api/requests/non-existent-id", headers=auth_headers)
    assert response.status_code == 404


@pytest.mark.anyio
async def test_patch_request(client: AsyncClient, agent_headers: dict):
    """Test update request status."""
    # First get a list
    response = await client.get("/api/requests", headers=agent_headers)
    request_id = response.json()["items"][0]["id"]
    
    response = await client.patch(f"/api/requests/{request_id}", headers=agent_headers, json={
        "status": "In Progress"
    })
    assert response.status_code == 200
    assert response.json()["status"] == "In Progress"


# Categories tests
@pytest.mark.anyio
async def test_list_categories(client: AsyncClient, auth_headers: dict):
    """Test list categories."""
    response = await client.get("/api/categories", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert len(data) > 0
    assert "subCategories" in data[0]


@pytest.mark.anyio
async def test_create_category(client: AsyncClient, auth_headers: dict):
    """Test create category."""
    import uuid
    unique_name = f"Test Category {uuid.uuid4().hex[:8]}"
    response = await client.post("/api/categories", headers=auth_headers, json={
        "name": unique_name,
        "description": "A test category"
    })
    assert response.status_code == 201
    assert response.json()["name"] == unique_name


# Users tests
@pytest.mark.anyio
async def test_list_users(client: AsyncClient, auth_headers: dict):
    """Test list users."""
    response = await client.get("/api/users", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert len(data) > 0


@pytest.mark.anyio
async def test_list_agents(client: AsyncClient, agent_headers: dict):
    """Test list agents."""
    response = await client.get("/api/users/agents", headers=agent_headers)
    assert response.status_code == 200
    data = response.json()
    assert all(u["role"] in ("Agent", "Admin") for u in data)


# SLA rules tests
@pytest.mark.anyio
async def test_list_sla_rules(client: AsyncClient, auth_headers: dict):
    """Test list SLA rules."""
    response = await client.get("/api/sla-rules", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert len(data) > 0


# Reports tests
@pytest.mark.anyio
async def test_reports_summary(client: AsyncClient, auth_headers: dict):
    """Test reports summary."""
    response = await client.get("/api/reports/summary", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "totalRequests" in data
    assert "resolvedRequests" in data


# Settings tests
@pytest.mark.anyio
async def test_get_general_settings(client: AsyncClient, auth_headers: dict):
    """Test get general settings."""
    response = await client.get("/api/settings/general", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "organizationName" in data


@pytest.mark.anyio
async def test_update_general_settings(client: AsyncClient, auth_headers: dict):
    """Test update general settings."""
    response = await client.patch("/api/settings/general", headers=auth_headers, json={
        "organizationName": "Updated Org Name"
    })
    assert response.status_code == 200
    assert response.json()["organizationName"] == "Updated Org Name"
