"""API tests for Service Request Tracker."""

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
    """Test health endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"


@pytest.mark.anyio
async def test_login_success(client: AsyncClient):
    """Test successful login."""
    response = await client.post(
        "/api/auth/login",
        json={
            "email": "admin@example.com",
            "password": "admin123",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["email"] == "admin@example.com"


@pytest.mark.anyio
async def test_login_invalid_credentials(client: AsyncClient):
    """Test login with invalid credentials returns 401."""
    response = await client.post(
        "/api/auth/login",
        json={
            "email": "admin@example.com",
            "password": "wrongpassword",
        },
    )
    assert response.status_code == 401


@pytest.mark.anyio
async def test_list_categories(client: AsyncClient):
    """Test listing categories returns 200 and list."""
    response = await client.get("/api/categories")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_list_users(client: AsyncClient):
    """Test listing users returns 200 and list."""
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_list_requests(client: AsyncClient):
    """Test listing requests returns 200 and list."""
    response = await client.get("/api/requests")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_request_not_found(client: AsyncClient):
    """Test getting non-existent request returns 404."""
    response = await client.get("/api/requests/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_request(client: AsyncClient):
    """Test creating a request returns 201."""
    # First get a valid category ID
    cat_response = await client.get("/api/categories")
    categories = cat_response.json()
    category_id = categories[0]["id"]

    # Get a valid user ID
    users_response = await client.get("/api/users")
    users = users_response.json()
    user_id = users[0]["id"]

    response = await client.post(
        f"/api/requests?userId={user_id}",
        json={
            "title": "Test Request Title",
            "description": "This is a test request description that is long enough to pass validation.",
            "category_id": category_id,
            "priority": "medium",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test Request Title"
    assert "ticket_id" in data


@pytest.mark.anyio
async def test_update_request(client: AsyncClient):
    """Test updating a request returns 200."""
    # Get an existing request
    requests_response = await client.get("/api/requests")
    requests = requests_response.json()
    request_id = requests[0]["id"]

    # Get a user ID
    users_response = await client.get("/api/users")
    users = users_response.json()
    user_id = users[0]["id"]

    response = await client.patch(
        f"/api/requests/{request_id}?userId={user_id}",
        json={"priority": "high"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["priority"] == "high"


@pytest.mark.anyio
async def test_list_sla_rules(client: AsyncClient):
    """Test listing SLA rules returns 200."""
    response = await client.get("/api/sla-rules")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_dashboard(client: AsyncClient):
    """Test dashboard endpoint returns 200."""
    response = await client.get("/api/dashboard")
    assert response.status_code == 200
    data = response.json()
    assert "kpis" in data
    assert "status_distribution" in data
    assert "trends" in data
    assert "recent_requests" in data


@pytest.mark.anyio
async def test_get_report_summary(client: AsyncClient):
    """Test report summary endpoint returns 200."""
    response = await client.get("/api/reports/summary")
    assert response.status_code == 200
    data = response.json()
    assert "total_requests" in data
    assert "resolution_rate" in data


@pytest.mark.anyio
async def test_get_general_settings(client: AsyncClient):
    """Test getting general settings returns 200."""
    response = await client.get("/api/settings/general")
    assert response.status_code == 200
    data = response.json()
    assert "organization_name" in data


@pytest.mark.anyio
async def test_create_comment(client: AsyncClient):
    """Test creating a comment returns 201."""
    # Get an existing request
    requests_response = await client.get("/api/requests")
    requests = requests_response.json()
    request_id = requests[0]["id"]

    # Get a user ID
    users_response = await client.get("/api/users")
    users = users_response.json()
    user_id = users[0]["id"]

    response = await client.post(
        f"/api/requests/{request_id}/comments?userId={user_id}",
        json={
            "content": "This is a test comment",
            "comment_type": "public",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["content"] == "This is a test comment"


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    """Test getting non-existent user returns 404."""
    response = await client.get("/api/users/non-existent-id")
    assert response.status_code == 404
