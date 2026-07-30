"""API tests for Service Request Tracker."""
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
    assert data["service"] == "service-request-tracker"


@pytest.mark.anyio
async def test_list_users(client: AsyncClient):
    """Test listing users."""
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    """Test getting non-existent user."""
    response = await client.get("/api/users/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_categories(client: AsyncClient):
    """Test listing categories."""
    response = await client.get("/api/categories")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_list_sla_rules(client: AsyncClient):
    """Test listing SLA rules."""
    response = await client.get("/api/sla-rules")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_list_requests(client: AsyncClient):
    """Test listing requests."""
    response = await client.get("/api/requests")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "page" in data
    assert "page_size" in data
    assert isinstance(data["items"], list)


@pytest.mark.anyio
async def test_get_request_not_found(client: AsyncClient):
    """Test getting non-existent request."""
    response = await client.get("/api/requests/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_login_success(client: AsyncClient):
    """Test successful login."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@company.com",
        "password": "admin123"
    })
    assert response.status_code == 200
    data = response.json()
    assert "user" in data
    assert "token" in data
    assert data["user"]["email"] == "admin@company.com"


@pytest.mark.anyio
async def test_login_invalid_credentials(client: AsyncClient):
    """Test login with invalid credentials."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@company.com",
        "password": "wrongpassword"
    })
    assert response.status_code == 401


@pytest.mark.anyio
async def test_auth_status(client: AsyncClient):
    """Test authentication status after login."""
    # Login first
    await client.post("/api/auth/login", json={
        "email": "admin@company.com",
        "password": "admin123"
    })
    
    response = await client.get("/api/auth/status")
    assert response.status_code == 200
    data = response.json()
    assert data["authenticated"] is True


@pytest.mark.anyio
async def test_dashboard_stats(client: AsyncClient):
    """Test dashboard stats endpoint."""
    response = await client.get("/api/dashboard/stats")
    assert response.status_code == 200
    data = response.json()
    assert "total_requests" in data
    assert "open_requests" in data
    assert "sla_compliance_rate" in data


@pytest.mark.anyio
async def test_notification_config(client: AsyncClient):
    """Test notification configuration endpoint."""
    response = await client.get("/api/notification-rules")
    assert response.status_code == 200
    data = response.json()
    assert "email_notifications" in data
    assert "in_app_notifications" in data


@pytest.mark.anyio
async def test_create_user(client: AsyncClient):
    """Test creating a new user."""
    response = await client.post("/api/users", json={
        "email": "test.user@company.com",
        "first_name": "Test",
        "last_name": "User",
        "role": "employee",
        "password": "test123"
    })
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "test.user@company.com"
    assert "id" in data


@pytest.mark.anyio
async def test_create_category(client: AsyncClient):
    """Test creating a new category."""
    response = await client.post("/api/categories", json={
        "name": "Test Category",
        "description": "A test category",
        "is_active": True
    })
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Category"
    assert "id" in data
