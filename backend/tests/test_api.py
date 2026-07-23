"""Tests for Service Request Tracker API."""

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "Service Request Tracker"


@pytest.mark.anyio
async def test_get_users(client: AsyncClient):
    """Test getting all users returns a list."""
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_get_agents(client: AsyncClient):
    """Test getting agents returns agents only."""
    response = await client.get("/api/agents")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    for agent in data:
        assert agent["role"] in ["Agent", "Admin"]


@pytest.mark.anyio
async def test_get_categories(client: AsyncClient):
    """Test getting categories returns a list with subcategories."""
    response = await client.get("/api/categories")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    # Check first category has subcategories
    assert "sub_categories" in data[0]


@pytest.mark.anyio
async def test_get_sla_rules(client: AsyncClient):
    """Test getting SLA rules returns a list."""
    response = await client.get("/api/sla-rules")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_get_requests(client: AsyncClient):
    """Test getting requests returns paginated response."""
    response = await client.get("/api/requests")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "page" in data
    assert "page_size" in data
    assert isinstance(data["items"], list)


@pytest.mark.anyio
async def test_get_requests_with_filters(client: AsyncClient):
    """Test getting requests with filters."""
    response = await client.get("/api/requests?status=Open,In Progress&page_size=10")
    assert response.status_code == 200
    data = response.json()
    assert data["page_size"] == 10
    for item in data["items"]:
        assert item["status"] in ["Open", "In Progress"]


@pytest.mark.anyio
async def test_get_request_detail(client: AsyncClient):
    """Test getting request detail."""
    # First get a request ID
    response = await client.get("/api/requests?page_size=1")
    assert response.status_code == 200
    items = response.json()["items"]
    if items:
        request_id = items[0]["id"]
        detail_response = await client.get(f"/api/requests/{request_id}")
        assert detail_response.status_code == 200
        detail = detail_response.json()
        assert "comments" in detail
        assert "activity_log" in detail


@pytest.mark.anyio
async def test_get_request_not_found(client: AsyncClient):
    """Test getting non-existent request returns 404."""
    response = await client.get("/api/requests/nonexistent-id-12345")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_request(client: AsyncClient):
    """Test creating a new request."""
    # Get a user ID and category info
    users_response = await client.get("/api/users")
    users = users_response.json()
    employee = next((u for u in users if u["role"] == "Employee"), users[0])
    
    categories_response = await client.get("/api/categories")
    categories = categories_response.json()
    category = categories[0]
    sub_category = category["sub_categories"][0]
    
    request_data = {
        "title": "Test request - need help with printer",
        "description": "This is a test request to verify the API works correctly. The printer on floor 3 is not working properly and needs attention from IT support team.",
        "category_id": category["id"],
        "sub_category_id": sub_category["id"],
        "priority": "Medium"
    }
    
    response = await client.post(
        f"/api/requests?requester_id={employee['id']}",
        json=request_data
    )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == request_data["title"]
    assert data["status"] == "Open"
    assert "ticket_id" in data
    assert data["ticket_id"].startswith("SR-")


@pytest.mark.anyio
async def test_update_request_status(client: AsyncClient):
    """Test updating request status."""
    # Get an agent user
    users_response = await client.get("/api/users")
    users = users_response.json()
    agent = next((u for u in users if u["role"] == "Agent"), None)
    
    if agent:
        # Get an open request
        response = await client.get("/api/requests?status=Open&page_size=1")
        items = response.json()["items"]
        
        if items:
            request_id = items[0]["id"]
            update_data = {"status": "In Progress"}
            
            update_response = await client.patch(
                f"/api/requests/{request_id}?updated_by_id={agent['id']}",
                json=update_data
            )
            assert update_response.status_code == 200
            updated = update_response.json()
            assert updated["status"] == "In Progress"


@pytest.mark.anyio
async def test_create_comment(client: AsyncClient):
    """Test adding a comment to a request."""
    # Get users
    users_response = await client.get("/api/users")
    users = users_response.json()
    user = users[0]
    
    # Get a request
    response = await client.get("/api/requests?page_size=1")
    items = response.json()["items"]
    
    if items:
        request_id = items[0]["id"]
        comment_data = {
            "content": "This is a test comment for the request.",
            "comment_type": "public",
            "request_id": request_id
        }
        
        comment_response = await client.post(
            f"/api/requests/{request_id}/comments?author_id={user['id']}",
            json=comment_data
        )
        assert comment_response.status_code == 201
        comment = comment_response.json()
        assert comment["content"] == comment_data["content"]


@pytest.mark.anyio
async def test_get_notifications(client: AsyncClient):
    """Test getting notifications for a user."""
    users_response = await client.get("/api/users")
    users = users_response.json()
    user = users[0]
    
    response = await client.get(f"/api/notifications?user_id={user['id']}")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_reports(client: AsyncClient):
    """Test getting report data."""
    response = await client.get("/api/reports")
    assert response.status_code == 200
    data = response.json()
    assert "kpi_summary" in data
    assert "status_distribution" in data
    assert "volume_by_week" in data
    assert "category_distribution" in data


@pytest.mark.anyio
async def test_get_general_settings(client: AsyncClient):
    """Test getting general settings."""
    response = await client.get("/api/settings/general")
    assert response.status_code == 200
    data = response.json()
    assert "organization_name" in data
    assert "timezone" in data


@pytest.mark.anyio
async def test_login(client: AsyncClient):
    """Test user login."""
    login_data = {
        "email": "admin@acme.com",
        "password": "password",
        "role": "Admin"
    }
    
    response = await client.post("/api/auth/login", json=login_data)
    assert response.status_code == 200
    data = response.json()
    assert "user" in data
    assert "token" in data
    assert data["user"]["email"] == "admin@acme.com"


@pytest.mark.anyio
async def test_login_invalid_credentials(client: AsyncClient):
    """Test login with invalid email."""
    login_data = {
        "email": "nonexistent@acme.com",
        "password": "password",
        "role": "Employee"
    }
    
    response = await client.post("/api/auth/login", json=login_data)
    assert response.status_code == 401


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    """Test getting non-existent user returns 404."""
    response = await client.get("/api/users/nonexistent-user-id")
    assert response.status_code == 404
