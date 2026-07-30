"""API tests for the Service Request Tracker."""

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
    """Test health endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "service-request-tracker"


@pytest.mark.anyio
async def test_login(client: AsyncClient):
    """Test login endpoint."""
    response = await client.post("/api/auth/login", json={
        "email": "test@example.com",
        "password": "password123",
        "role": "employee"
    })
    assert response.status_code == 200
    data = response.json()
    assert "user" in data
    assert "token" in data
    assert data["user"]["email"] == "test@example.com"


@pytest.mark.anyio
async def test_list_users(client: AsyncClient):
    """Test users list endpoint returns a list."""
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_list_users_by_role(client: AsyncClient):
    """Test users list filtered by role."""
    response = await client.get("/api/users?role=agent")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    for user in data:
        assert user["role"] == "agent"


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    """Test 404 for non-existent user."""
    response = await client.get("/api/users/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_categories(client: AsyncClient):
    """Test categories list endpoint."""
    response = await client.get("/api/categories")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    # Check first category has sub_categories
    assert "sub_categories" in data[0]


@pytest.mark.anyio
async def test_list_requests(client: AsyncClient):
    """Test requests list endpoint."""
    response = await client.get("/api/requests")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "page" in data
    assert "per_page" in data
    assert isinstance(data["items"], list)


@pytest.mark.anyio
async def test_list_requests_with_filters(client: AsyncClient):
    """Test requests list with status filter."""
    response = await client.get("/api/requests?status=new&page=1&per_page=5")
    assert response.status_code == 200
    data = response.json()
    for item in data["items"]:
        assert item["status"] == "new"


@pytest.mark.anyio
async def test_create_request(client: AsyncClient):
    """Test creating a new service request."""
    response = await client.post("/api/requests", json={
        "title": "Test request from pytest",
        "description": "This is a test request created by pytest to verify the API works correctly.",
        "category": "IT Support",
        "sub_category": "Hardware Issue",
        "priority": "medium"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "Test request from pytest"
    assert data["status"] == "new"
    assert "id" in data
    assert data["id"].startswith("REQ-")


@pytest.mark.anyio
async def test_get_request(client: AsyncClient):
    """Test getting a specific request."""
    # First create a request
    create_resp = await client.post("/api/requests", json={
        "title": "Request to retrieve",
        "description": "This request will be retrieved by ID to test the get endpoint.",
        "category": "IT Support",
        "sub_category": "Software Installation",
        "priority": "low"
    })
    req_id = create_resp.json()["id"]
    
    # Now retrieve it
    response = await client.get(f"/api/requests/{req_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == req_id
    assert data["title"] == "Request to retrieve"


@pytest.mark.anyio
async def test_get_request_not_found(client: AsyncClient):
    """Test 404 for non-existent request."""
    response = await client.get("/api/requests/REQ-9999-9999")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_request(client: AsyncClient):
    """Test updating a service request."""
    # First create a request
    create_resp = await client.post("/api/requests", json={
        "title": "Request to update",
        "description": "This request will be updated to test the patch endpoint functionality.",
        "category": "HR Services",
        "sub_category": "Payroll Inquiry",
        "priority": "high"
    })
    req_id = create_resp.json()["id"]
    
    # Now update it
    response = await client.patch(f"/api/requests/{req_id}", json={
        "status": "in_progress",
        "priority": "critical"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "in_progress"
    assert data["priority"] == "critical"


@pytest.mark.anyio
async def test_add_comment(client: AsyncClient):
    """Test adding a comment to a request."""
    # First create a request
    create_resp = await client.post("/api/requests", json={
        "title": "Request for comment",
        "description": "This request will have a comment added to test the comments endpoint.",
        "category": "Facilities",
        "sub_category": "Maintenance Request",
        "priority": "medium"
    })
    req_id = create_resp.json()["id"]
    
    # Add a comment
    response = await client.post(f"/api/requests/{req_id}/comments", json={
        "content": "This is a test comment from pytest.",
        "is_internal": False
    })
    assert response.status_code == 200
    data = response.json()
    assert data["content"] == "This is a test comment from pytest."
    assert data["request_id"] == req_id


@pytest.mark.anyio
async def test_list_comments(client: AsyncClient):
    """Test listing comments for a request."""
    # First create a request
    create_resp = await client.post("/api/requests", json={
        "title": "Request with comments",
        "description": "This request will have comments listed to test the list comments endpoint.",
        "category": "General",
        "sub_category": "General Inquiry",
        "priority": "low"
    })
    req_id = create_resp.json()["id"]
    
    # Add a comment
    await client.post(f"/api/requests/{req_id}/comments", json={
        "content": "First comment",
        "is_internal": False
    })
    
    # List comments
    response = await client.get(f"/api/requests/{req_id}/comments")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_activity_log(client: AsyncClient):
    """Test getting activity log for a request."""
    # First create a request
    create_resp = await client.post("/api/requests", json={
        "title": "Request with activity",
        "description": "This request will have activity logged to test the activity log endpoint.",
        "category": "IT Support",
        "sub_category": "Network/Connectivity",
        "priority": "high"
    })
    req_id = create_resp.json()["id"]
    
    # Get activity log
    response = await client.get(f"/api/requests/{req_id}/activity")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    # Should have at least the creation event
    assert len(data) >= 1


@pytest.mark.anyio
async def test_dashboard_stats(client: AsyncClient):
    """Test dashboard stats endpoint."""
    response = await client.get("/api/dashboard/stats")
    assert response.status_code == 200
    data = response.json()
    assert "total_requests" in data
    assert "open_requests" in data
    assert "resolved_requests" in data
    assert "avg_resolution_time" in data
    assert "status_distribution" in data
    assert "priority_distribution" in data
    assert "requests_by_day" in data


@pytest.mark.anyio
async def test_reports(client: AsyncClient):
    """Test reports endpoint."""
    response = await client.get("/api/reports")
    assert response.status_code == 200
    data = response.json()
    assert "total_requests" in data
    assert "avg_resolution_time" in data
    assert "volume_by_week" in data
    assert "requests_by_category" in data
    assert "agent_performance" in data


@pytest.mark.anyio
async def test_settings(client: AsyncClient):
    """Test settings endpoint."""
    response = await client.get("/api/settings")
    assert response.status_code == 200
    data = response.json()
    assert "general" in data
    assert "sla_rules" in data
    assert "notifications" in data


@pytest.mark.anyio
async def test_update_general_settings(client: AsyncClient):
    """Test updating general settings."""
    response = await client.patch("/api/settings/general", json={
        "company_name": "Test Company"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["company_name"] == "Test Company"
