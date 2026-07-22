"""Tests for Service Desk API endpoints."""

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
    assert data["service"] == "Service Desk API"


@pytest.mark.anyio
async def test_get_requests(client: AsyncClient):
    """Test get all requests endpoint."""
    response = await client.get("/api/requests")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0  # Should have seed data


@pytest.mark.anyio
async def test_get_categories(client: AsyncClient):
    """Test get all categories endpoint."""
    response = await client.get("/api/categories")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0  # Should have seed data


@pytest.mark.anyio
async def test_get_agents(client: AsyncClient):
    """Test get all agents endpoint."""
    response = await client.get("/api/agents")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0  # Should have seed data


@pytest.mark.anyio
async def test_get_users(client: AsyncClient):
    """Test get all users endpoint."""
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0  # Should have seed data


@pytest.mark.anyio
async def test_login_success(client: AsyncClient):
    """Test successful login."""
    response = await client.post("/api/auth/login", json={
        "email": "john.doe@company.com",
        "password": "password123",
        "role": "employee"
    })
    assert response.status_code == 200
    data = response.json()
    assert "user" in data
    assert "token" in data
    assert data["user"]["email"] == "john.doe@company.com"


@pytest.mark.anyio
async def test_login_invalid_credentials(client: AsyncClient):
    """Test login with invalid credentials."""
    response = await client.post("/api/auth/login", json={
        "email": "invalid@company.com",
        "password": "wrong",
        "role": "employee"
    })
    assert response.status_code == 401


@pytest.mark.anyio
async def test_get_single_request(client: AsyncClient):
    """Test get single request."""
    # First get all requests to get an ID
    list_response = await client.get("/api/requests")
    requests = list_response.json()
    assert len(requests) > 0
    
    request_id = requests[0]["id"]
    response = await client.get(f"/api/requests/{request_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == request_id


@pytest.mark.anyio
async def test_get_request_not_found(client: AsyncClient):
    """Test get non-existent request."""
    response = await client.get("/api/requests/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_request(client: AsyncClient):
    """Test create new request."""
    # First get a user ID
    users_response = await client.get("/api/users")
    users = users_response.json()
    user_id = users[0]["id"]
    
    response = await client.post(
        f"/api/requests?requester_id={user_id}",
        json={
            "title": "Test Request",
            "description": "This is a test request description",
            "category": "IT Support",
            "sub_category": "Software",
            "priority": "Medium"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test Request"
    assert data["status"] == "New"


@pytest.mark.anyio
async def test_update_request(client: AsyncClient):
    """Test update request status."""
    # Get a request and a user
    list_response = await client.get("/api/requests")
    requests = list_response.json()
    request_id = requests[0]["id"]
    
    users_response = await client.get("/api/users?role=agent")
    users = users_response.json()
    user_id = users[0]["id"]
    
    response = await client.patch(
        f"/api/requests/{request_id}?user_id={user_id}",
        json={"status": "In Progress"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "In Progress"


@pytest.mark.anyio
async def test_add_comment(client: AsyncClient):
    """Test adding comment to request."""
    # Get a request and a user
    list_response = await client.get("/api/requests")
    requests = list_response.json()
    request_id = requests[0]["id"]
    
    users_response = await client.get("/api/users")
    users = users_response.json()
    user_id = users[0]["id"]
    
    response = await client.post(
        f"/api/requests/{request_id}/comments?user_id={user_id}",
        json={
            "content": "Test comment",
            "is_internal": False
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["content"] == "Test comment"


@pytest.mark.anyio
async def test_get_kpis(client: AsyncClient):
    """Test get KPI metrics."""
    response = await client.get("/api/reports/kpis")
    assert response.status_code == 200
    data = response.json()
    assert "total_requests" in data
    assert "open_requests" in data
    assert "resolved_requests" in data


@pytest.mark.anyio
async def test_get_settings(client: AsyncClient):
    """Test get settings."""
    response = await client.get("/api/settings")
    assert response.status_code == 200
    data = response.json()
    assert "company_name" in data


@pytest.mark.anyio
async def test_get_notifications(client: AsyncClient):
    """Test get notifications."""
    # Get a user ID first
    users_response = await client.get("/api/users")
    users = users_response.json()
    user_id = users[0]["id"]
    
    response = await client.get(f"/api/notifications?user_id={user_id}")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_sla_rules(client: AsyncClient):
    """Test get SLA rules."""
    response = await client.get("/api/sla-rules")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_status_distribution(client: AsyncClient):
    """Test get status distribution."""
    response = await client.get("/api/reports/status-distribution")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_category_distribution(client: AsyncClient):
    """Test get category distribution."""
    response = await client.get("/api/reports/category-distribution")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_request_trends(client: AsyncClient):
    """Test get request trends."""
    response = await client.get("/api/reports/trends")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
