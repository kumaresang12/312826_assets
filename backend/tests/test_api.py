"""API tests for HelpDesk Portal."""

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
        base_url="http://test",
    ) as ac:
        yield ac


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health check endpoint."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "helpdesk-portal"


@pytest.mark.anyio
async def test_list_users(client: AsyncClient):
    """Test listing users."""
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    # Check user structure
    user = data[0]
    assert "id" in user
    assert "email" in user
    assert "first_name" in user
    assert "last_name" in user
    assert "role" in user


@pytest.mark.anyio
async def test_list_agents(client: AsyncClient):
    """Test listing agents."""
    response = await client.get("/api/users/agents")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    # All should be agents
    for user in data:
        assert user["role"] == "agent"


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    """Test getting a non-existent user."""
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
    # Check category structure
    category = data[0]
    assert "id" in category
    assert "name" in category
    assert "subcategories" in category


@pytest.mark.anyio
async def test_list_requests(client: AsyncClient):
    """Test listing requests."""
    response = await client.get("/api/requests")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "data" in data
    assert "meta" in data
    assert isinstance(data["data"], list)


@pytest.mark.anyio
async def test_create_request(client: AsyncClient):
    """Test creating a new request."""
    # First get a category and user
    categories_response = await client.get("/api/categories")
    categories = categories_response.json()
    category_id = categories[0]["id"]
    
    users_response = await client.get("/api/users")
    users = users_response.json()
    requester_id = users[0]["id"]
    
    # Create request
    request_data = {
        "title": "Test request from pytest",
        "description": "This is a test request created during automated testing to verify the API works correctly.",
        "category_id": category_id,
        "priority": "medium",
    }
    
    response = await client.post(
        f"/api/requests?requester_id={requester_id}",
        json=request_data,
    )
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == request_data["title"]
    assert data["ticket_id"].startswith("HD-")
    assert data["status"] == "new"


@pytest.mark.anyio
async def test_get_request_not_found(client: AsyncClient):
    """Test getting a non-existent request."""
    response = await client.get("/api/requests/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_request_status(client: AsyncClient):
    """Test updating request status."""
    # Get a request first
    requests_response = await client.get("/api/requests")
    requests = requests_response.json()["data"]
    request_id = requests[0]["id"]
    
    # Get a user ID
    users_response = await client.get("/api/users")
    users = users_response.json()
    user_id = users[0]["id"]
    
    # Update status
    response = await client.patch(
        f"/api/requests/{request_id}/status?changed_by_id={user_id}",
        json={"status": "in_progress"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "in_progress"


@pytest.mark.anyio
async def test_login_success(client: AsyncClient):
    """Test successful login."""
    response = await client.post(
        "/api/auth/login",
        json={
            "email": "admin@helpdesk.com",
            "password": "password123",
            "role": "admin",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["user"] is not None
    assert data["token"] is not None


@pytest.mark.anyio
async def test_login_invalid_credentials(client: AsyncClient):
    """Test login with invalid credentials."""
    response = await client.post(
        "/api/auth/login",
        json={
            "email": "admin@helpdesk.com",
            "password": "wrongpassword",
            "role": "admin",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is False
    assert "Invalid email or password" in data["message"]


@pytest.mark.anyio
async def test_login_wrong_role(client: AsyncClient):
    """Test login with wrong role."""
    response = await client.post(
        "/api/auth/login",
        json={
            "email": "admin@helpdesk.com",
            "password": "password123",
            "role": "employee",  # Admin trying to login as employee
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is False
    assert "permission" in data["message"].lower()


@pytest.mark.anyio
async def test_dashboard_kpis(client: AsyncClient):
    """Test getting dashboard KPIs."""
    response = await client.get("/api/dashboard/kpis")
    assert response.status_code == 200
    data = response.json()
    assert "total_requests" in data
    assert "open_requests" in data
    assert "resolved_requests" in data


@pytest.mark.anyio
async def test_dashboard_status_chart(client: AsyncClient):
    """Test getting status breakdown."""
    response = await client.get("/api/dashboard/status-chart")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_dashboard_trend(client: AsyncClient):
    """Test getting request trend."""
    response = await client.get("/api/dashboard/trend?days=7")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_dashboard_recent(client: AsyncClient):
    """Test getting recent requests."""
    response = await client.get("/api/dashboard/recent?limit=5")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) <= 5


@pytest.mark.anyio
async def test_get_settings(client: AsyncClient):
    """Test getting settings."""
    response = await client.get("/api/settings")
    assert response.status_code == 200
    data = response.json()
    assert "general" in data
    assert "notifications" in data


@pytest.mark.anyio
async def test_list_sla_rules(client: AsyncClient):
    """Test listing SLA rules."""
    response = await client.get("/api/settings/sla-rules")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_create_comment(client: AsyncClient):
    """Test creating a comment."""
    # Get a request first
    requests_response = await client.get("/api/requests")
    requests = requests_response.json()["data"]
    request_id = requests[0]["id"]
    
    # Get a user ID
    users_response = await client.get("/api/users")
    users = users_response.json()
    user_id = users[0]["id"]
    
    # Create comment
    response = await client.post(
        f"/api/requests/{request_id}/comments?author_id={user_id}",
        json={
            "content": "This is a test comment from pytest.",
            "comment_type": "public",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["content"] == "This is a test comment from pytest."


@pytest.mark.anyio
async def test_report_summary(client: AsyncClient):
    """Test getting report summary."""
    response = await client.get("/api/reports/summary")
    assert response.status_code == 200
    data = response.json()
    assert "total_requests" in data
    assert "resolved_requests" in data
    assert "sla_compliance_rate" in data


@pytest.mark.anyio
async def test_report_agent_performance(client: AsyncClient):
    """Test getting agent performance report."""
    response = await client.get("/api/reports/agent-performance")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_category_not_found(client: AsyncClient):
    """Test getting a non-existent category."""
    response = await client.get("/api/categories/non-existent-id")
    assert response.status_code == 404
