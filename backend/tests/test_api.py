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
    """Test health check endpoint."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "timestamp" in data


@pytest.mark.anyio
async def test_list_users(client: AsyncClient):
    """Test listing users."""
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0  # Seed data should exist


@pytest.mark.anyio
async def test_get_user(client: AsyncClient):
    """Test getting a user by ID."""
    # First get list to find a valid ID
    list_response = await client.get("/api/users")
    users = list_response.json()
    assert len(users) > 0
    
    user_id = users[0]["id"]
    response = await client.get(f"/api/users/{user_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == user_id


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    """Test getting a non-existent user returns 404."""
    response = await client.get("/api/users/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_login_success(client: AsyncClient):
    """Test successful login."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@company.com",
        "password": "Admin123!"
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
async def test_list_categories(client: AsyncClient):
    """Test listing categories."""
    response = await client.get("/api/categories")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0  # Seed data should exist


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
async def test_get_category(client: AsyncClient):
    """Test getting a category by ID."""
    list_response = await client.get("/api/categories")
    categories = list_response.json()
    assert len(categories) > 0
    
    category_id = categories[0]["id"]
    response = await client.get(f"/api/categories/{category_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == category_id


@pytest.mark.anyio
async def test_get_category_not_found(client: AsyncClient):
    """Test getting non-existent category returns 404."""
    response = await client.get("/api/categories/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_subcategories(client: AsyncClient):
    """Test listing subcategories."""
    response = await client.get("/api/subcategories")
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
    assert isinstance(data["items"], list)


@pytest.mark.anyio
async def test_create_request(client: AsyncClient):
    """Test creating a service request."""
    # Get a valid category ID
    cat_response = await client.get("/api/categories")
    categories = cat_response.json()
    category_id = categories[0]["id"]
    
    # Get a valid user ID
    user_response = await client.get("/api/users")
    users = user_response.json()
    employee = [u for u in users if u["role"] == "employee"][0]
    
    response = await client.post(
        f"/api/requests?requester_id={employee['id']}",
        json={
            "category_id": category_id,
            "subject": "Test Request Subject",
            "description": "This is a test request with sufficient description length.",
            "priority": "medium"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["subject"] == "Test Request Subject"
    assert "ticket_id" in data
    assert data["ticket_id"].startswith("HR-")


@pytest.mark.anyio
async def test_get_request(client: AsyncClient):
    """Test getting a request by ID."""
    list_response = await client.get("/api/requests")
    requests = list_response.json()["items"]
    assert len(requests) > 0
    
    request_id = requests[0]["id"]
    response = await client.get(f"/api/requests/{request_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == request_id


@pytest.mark.anyio
async def test_get_request_not_found(client: AsyncClient):
    """Test getting non-existent request returns 404."""
    response = await client.get("/api/requests/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_request(client: AsyncClient):
    """Test updating a request."""
    list_response = await client.get("/api/requests")
    requests = list_response.json()["items"]
    request_id = requests[0]["id"]
    
    response = await client.put(f"/api/requests/{request_id}", json={
        "priority": "high"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["priority"] == "high"


@pytest.mark.anyio
async def test_assign_request(client: AsyncClient):
    """Test assigning a request to an agent."""
    # Get an unassigned request or first request
    list_response = await client.get("/api/requests")
    requests = list_response.json()["items"]
    request_id = requests[0]["id"]
    
    # Get an agent
    users_response = await client.get("/api/users")
    users = users_response.json()
    agent = [u for u in users if u["role"] == "agent"][0]
    
    response = await client.post(f"/api/requests/{request_id}/assign", json={
        "agent_id": agent["id"]
    })
    assert response.status_code == 200
    data = response.json()
    assert data["assigned_to_id"] == agent["id"]


@pytest.mark.anyio
async def test_get_comments(client: AsyncClient):
    """Test getting comments for a request."""
    list_response = await client.get("/api/requests")
    requests = list_response.json()["items"]
    request_id = requests[0]["id"]
    
    response = await client.get(f"/api/requests/{request_id}/comments")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


@pytest.mark.anyio
async def test_add_comment(client: AsyncClient):
    """Test adding a comment to a request."""
    list_response = await client.get("/api/requests")
    requests = list_response.json()["items"]
    request_id = requests[0]["id"]
    
    users_response = await client.get("/api/users")
    users = users_response.json()
    user_id = users[0]["id"]
    
    response = await client.post(
        f"/api/requests/{request_id}/comments?user_id={user_id}",
        json={
            "content": "This is a test comment",
            "is_internal": False
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["content"] == "This is a test comment"


@pytest.mark.anyio
async def test_list_sla_policies(client: AsyncClient):
    """Test listing SLA policies."""
    response = await client.get("/api/sla-policies")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_get_settings(client: AsyncClient):
    """Test getting system settings."""
    response = await client.get("/api/settings")
    assert response.status_code == 200
    data = response.json()
    assert "email_notifications_enabled" in data
    assert "ticket_prefix" in data


@pytest.mark.anyio
async def test_update_settings(client: AsyncClient):
    """Test updating system settings."""
    response = await client.put("/api/settings", json={
        "ticket_prefix": "TEST"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["ticket_prefix"] == "TEST"


@pytest.mark.anyio
async def test_admin_dashboard(client: AsyncClient):
    """Test admin dashboard endpoint."""
    response = await client.get("/api/reports/dashboard")
    assert response.status_code == 200
    data = response.json()
    assert "total_open" in data
    assert "total_in_progress" in data
    assert "sla_compliance_today" in data


@pytest.mark.anyio
async def test_agent_dashboard(client: AsyncClient):
    """Test agent dashboard endpoint."""
    users_response = await client.get("/api/users")
    users = users_response.json()
    agent = [u for u in users if u["role"] == "agent"][0]
    
    response = await client.get(f"/api/reports/dashboard/agent?agent_id={agent['id']}")
    assert response.status_code == 200
    data = response.json()
    assert "unassigned_count" in data
    assert "assigned_to_me" in data


@pytest.mark.anyio
async def test_employee_dashboard(client: AsyncClient):
    """Test employee dashboard endpoint."""
    users_response = await client.get("/api/users")
    users = users_response.json()
    employee = [u for u in users if u["role"] == "employee"][0]
    
    response = await client.get(f"/api/reports/dashboard/employee?employee_id={employee['id']}")
    assert response.status_code == 200
    data = response.json()
    assert "open_count" in data
    assert "in_progress_count" in data


@pytest.mark.anyio
async def test_volume_report(client: AsyncClient):
    """Test volume report endpoint."""
    response = await client.get("/api/reports/volume")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


@pytest.mark.anyio
async def test_sla_report(client: AsyncClient):
    """Test SLA report endpoint."""
    response = await client.get("/api/reports/sla")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


@pytest.mark.anyio
async def test_agent_performance_report(client: AsyncClient):
    """Test agent performance report endpoint."""
    response = await client.get("/api/reports/agents")
    assert response.status_code == 200
    assert isinstance(response.json(), list)
