"""API tests for IT Service Desk."""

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
    """Test health check endpoint."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "IT Service Desk API"


@pytest.mark.anyio
async def test_login_success(client: AsyncClient):
    """Test successful login."""
    response = await client.post("/api/v1/auth/login", json={
        "email": "admin@company.com",
        "password": "admin123",
        "role": "admin"
    })
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["email"] == "admin@company.com"
    assert data["user"]["role"] == "admin"


@pytest.mark.anyio
async def test_login_invalid_credentials(client: AsyncClient):
    """Test login with invalid credentials."""
    response = await client.post("/api/v1/auth/login", json={
        "email": "admin@company.com",
        "password": "wrongpassword",
        "role": "admin"
    })
    assert response.status_code == 401


@pytest.mark.anyio
async def test_login_role_mismatch(client: AsyncClient):
    """Test login with role mismatch."""
    response = await client.post("/api/v1/auth/login", json={
        "email": "admin@company.com",
        "password": "admin123",
        "role": "employee"
    })
    assert response.status_code == 401


@pytest.mark.anyio
async def test_get_users(client: AsyncClient):
    """Test get users list."""
    response = await client.get("/api/v1/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_get_users_by_role(client: AsyncClient):
    """Test get users filtered by role."""
    response = await client.get("/api/v1/users", params={"role": "agent"})
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    for user in data:
        assert user["role"] == "agent"


@pytest.mark.anyio
async def test_get_agents(client: AsyncClient):
    """Test get agents list."""
    response = await client.get("/api/v1/users/agents")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    for user in data:
        assert user["role"] in ["agent", "admin"]


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    """Test get non-existent user."""
    response = await client.get("/api/v1/users/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_get_categories(client: AsyncClient):
    """Test get categories list."""
    response = await client.get("/api/v1/categories")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_create_category(client: AsyncClient):
    """Test create category."""
    response = await client.post("/api/v1/categories", json={
        "name": "Test Category",
        "description": "Test description",
        "icon": "test-icon",
        "display_order": 99
    })
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Category"
    assert data["description"] == "Test description"
    assert "id" in data


@pytest.mark.anyio
async def test_get_sla_rules(client: AsyncClient):
    """Test get SLA rules list."""
    response = await client.get("/api/v1/sla-rules")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_create_sla_rule(client: AsyncClient):
    """Test create SLA rule."""
    response = await client.post("/api/v1/sla-rules", json={
        "name": "Test SLA Rule",
        "priority": "low",
        "first_response_hours": 48,
        "resolution_hours": 96
    })
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test SLA Rule"
    assert data["priority"] == "low"


@pytest.mark.anyio
async def test_get_requests(client: AsyncClient):
    """Test get requests list."""
    response = await client.get("/api/v1/requests")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "page" in data
    assert "page_size" in data
    assert isinstance(data["items"], list)


@pytest.mark.anyio
async def test_get_requests_with_filters(client: AsyncClient):
    """Test get requests with status filter."""
    response = await client.get("/api/v1/requests", params={"status": "new"})
    assert response.status_code == 200
    data = response.json()
    for item in data["items"]:
        assert item["status"] == "new"


@pytest.mark.anyio
async def test_create_request(client: AsyncClient):
    """Test create request."""
    # First get a user and category
    users_response = await client.get("/api/v1/users", params={"role": "employee"})
    users = users_response.json()
    user_id = users[0]["id"]
    
    cats_response = await client.get("/api/v1/categories")
    cats = cats_response.json()
    category_id = cats[0]["id"]
    
    response = await client.post("/api/v1/requests", params={"requester_id": user_id}, json={
        "title": "Test request title with enough characters",
        "description": "This is a test description that needs to be at least 50 characters long to pass validation.",
        "category_id": category_id,
        "priority": "medium"
    })
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test request title with enough characters"
    assert data["status"] == "new"
    assert "ticket_id" in data


@pytest.mark.anyio
async def test_get_request_not_found(client: AsyncClient):
    """Test get non-existent request."""
    response = await client.get("/api/v1/requests/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_get_dashboard_kpis(client: AsyncClient):
    """Test get dashboard KPIs."""
    response = await client.get("/api/v1/reports/dashboard")
    assert response.status_code == 200
    data = response.json()
    assert "total_requests" in data
    assert "open_requests" in data
    assert "resolved_requests" in data
    assert "avg_resolution_hours" in data


@pytest.mark.anyio
async def test_get_status_distribution(client: AsyncClient):
    """Test get status distribution."""
    response = await client.get("/api/v1/reports/status-distribution")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_request_trend(client: AsyncClient):
    """Test get request trend."""
    response = await client.get("/api/v1/reports/request-trend", params={"days": 7})
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) == 7


@pytest.mark.anyio
async def test_get_agent_performance(client: AsyncClient):
    """Test get agent performance."""
    response = await client.get("/api/v1/reports/agent-performance")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_general_settings(client: AsyncClient):
    """Test get general settings."""
    response = await client.get("/api/v1/settings/general")
    assert response.status_code == 200
    data = response.json()
    assert "company_name" in data
    assert "support_email" in data
    assert "timezone" in data


@pytest.mark.anyio
async def test_get_notifications(client: AsyncClient):
    """Test get notifications."""
    # Get a user first
    users_response = await client.get("/api/v1/users", params={"role": "employee"})
    users = users_response.json()
    user_id = users[0]["id"]
    
    response = await client.get("/api/v1/notifications", params={"user_id": user_id})
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
