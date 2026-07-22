"""API tests for Service Request Tracker."""

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    """Create async test client."""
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
    assert data["service"] == "Service Request Tracker"


@pytest.mark.anyio
async def test_list_users(client: AsyncClient):
    """Test listing all users."""
    response = await client.get("/api/users")
    assert response.status_code == 200
    users = response.json()
    assert isinstance(users, list)
    assert len(users) > 0
    # Check user structure
    user = users[0]
    assert "id" in user
    assert "email" in user
    assert "name" in user
    assert "role" in user


@pytest.mark.anyio
async def test_list_agents(client: AsyncClient):
    """Test listing agents."""
    response = await client.get("/api/users/agents")
    assert response.status_code == 200
    agents = response.json()
    assert isinstance(agents, list)
    # All should be agents or admins
    for agent in agents:
        assert agent["role"] in ["agent", "admin"]


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    """Test getting non-existent user."""
    response = await client.get("/api/users/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_login_success(client: AsyncClient):
    """Test successful login."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@servicedesk.com",
        "password": "password123",
        "role": "admin"
    })
    assert response.status_code == 200
    data = response.json()
    assert "token" in data
    assert "user" in data
    assert data["user"]["email"] == "admin@servicedesk.com"


@pytest.mark.anyio
async def test_login_invalid_password(client: AsyncClient):
    """Test login with wrong password."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@servicedesk.com",
        "password": "wrongpassword",
        "role": "admin"
    })
    assert response.status_code == 401


@pytest.mark.anyio
async def test_login_role_mismatch(client: AsyncClient):
    """Test login with wrong role."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@servicedesk.com",
        "password": "password123",
        "role": "employee"  # Wrong role
    })
    assert response.status_code == 401


@pytest.mark.anyio
async def test_list_categories(client: AsyncClient):
    """Test listing categories."""
    response = await client.get("/api/categories")
    assert response.status_code == 200
    categories = response.json()
    assert isinstance(categories, list)
    assert len(categories) > 0
    # Check category structure
    cat = categories[0]
    assert "id" in cat
    assert "name" in cat
    assert "sub_categories" in cat


@pytest.mark.anyio
async def test_create_category(client: AsyncClient):
    """Test creating a category."""
    response = await client.post("/api/categories", json={
        "name": "Test Category",
        "description": "A test category"
    })
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Category"
    assert "id" in data


@pytest.mark.anyio
async def test_get_category_not_found(client: AsyncClient):
    """Test getting non-existent category."""
    response = await client.get("/api/categories/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_requests(client: AsyncClient):
    """Test listing requests."""
    response = await client.get("/api/requests")
    assert response.status_code == 200
    requests = response.json()
    assert isinstance(requests, list)
    assert len(requests) > 0
    # Check request structure
    req = requests[0]
    assert "id" in req
    assert "ticket_id" in req
    assert "title" in req
    assert "status" in req
    assert "priority" in req


@pytest.mark.anyio
async def test_list_requests_with_filters(client: AsyncClient):
    """Test listing requests with status filter."""
    response = await client.get("/api/requests", params={"status": "open"})
    assert response.status_code == 200
    requests = response.json()
    for req in requests:
        assert req["status"] == "open"


@pytest.mark.anyio
async def test_create_request(client: AsyncClient):
    """Test creating a request."""
    # First get a user and category
    users_response = await client.get("/api/users")
    users = users_response.json()
    user_id = users[0]["id"]
    
    cats_response = await client.get("/api/categories")
    categories = cats_response.json()
    cat_id = categories[0]["id"]
    
    response = await client.post(
        "/api/requests",
        params={"requester_id": user_id},
        json={
            "title": "Test request for unit testing purposes",
            "description": "This is a test request created by the test suite.",
            "category_id": cat_id,
            "priority": "medium"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test request for unit testing purposes"
    assert data["status"] == "open"
    assert "ticket_id" in data
    assert data["ticket_id"].startswith("REQ-")


@pytest.mark.anyio
async def test_get_request_detail(client: AsyncClient):
    """Test getting request details."""
    # Get a request first
    list_response = await client.get("/api/requests")
    requests = list_response.json()
    request_id = requests[0]["id"]
    
    response = await client.get(f"/api/requests/{request_id}")
    assert response.status_code == 200
    data = response.json()
    assert "id" in data
    assert "comments" in data
    assert "activity_log" in data


@pytest.mark.anyio
async def test_get_request_not_found(client: AsyncClient):
    """Test getting non-existent request."""
    response = await client.get("/api/requests/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_request(client: AsyncClient):
    """Test updating a request."""
    # Get a user and request
    users_response = await client.get("/api/users")
    users = users_response.json()
    user_id = users[0]["id"]
    
    list_response = await client.get("/api/requests")
    requests = list_response.json()
    request_id = requests[0]["id"]
    
    response = await client.patch(
        f"/api/requests/{request_id}",
        params={"user_id": user_id},
        json={"priority": "high"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["priority"] == "high"


@pytest.mark.anyio
async def test_add_comment(client: AsyncClient):
    """Test adding a comment to a request."""
    # Get a user and request
    users_response = await client.get("/api/users")
    users = users_response.json()
    user_id = users[0]["id"]
    
    list_response = await client.get("/api/requests")
    requests = list_response.json()
    request_id = requests[0]["id"]
    
    response = await client.post(
        f"/api/requests/{request_id}/comments",
        params={"author_id": user_id},
        json={
            "content": "This is a test comment",
            "comment_type": "public"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["content"] == "This is a test comment"
    assert "id" in data


@pytest.mark.anyio
async def test_get_kpi_metrics(client: AsyncClient):
    """Test getting KPI metrics."""
    response = await client.get("/api/reports/kpi")
    assert response.status_code == 200
    data = response.json()
    assert "total_requests" in data
    assert "open_requests" in data
    assert "resolved_today" in data
    assert "avg_resolution_hours" in data


@pytest.mark.anyio
async def test_get_status_distribution(client: AsyncClient):
    """Test getting status distribution."""
    response = await client.get("/api/reports/status-distribution")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    for item in data:
        assert "status" in item
        assert "count" in item
        assert "percentage" in item


@pytest.mark.anyio
async def test_get_trends(client: AsyncClient):
    """Test getting trend data."""
    response = await client.get("/api/reports/trends")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) == 30  # Default 30 days


@pytest.mark.anyio
async def test_get_sla_rules(client: AsyncClient):
    """Test getting SLA rules."""
    response = await client.get("/api/sla-rules")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    for rule in data:
        assert "priority" in rule
        assert "first_response_hours" in rule
        assert "resolution_hours" in rule


@pytest.mark.anyio
async def test_get_general_settings(client: AsyncClient):
    """Test getting general settings."""
    response = await client.get("/api/settings/general")
    assert response.status_code == 200
    data = response.json()
    assert "organization_name" in data
    assert "support_email" in data


@pytest.mark.anyio
async def test_get_agent_performance(client: AsyncClient):
    """Test getting agent performance."""
    response = await client.get("/api/reports/agent-performance")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    for agent in data:
        assert "agent_id" in agent
        assert "agent_name" in agent
        assert "assigned" in agent
        assert "resolved" in agent
