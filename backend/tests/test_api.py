"""Tests for the Service Request Tracker API."""
import pytest
from httpx import ASGITransport, AsyncClient

from src.main import BASE_PATH, app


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


def api_url(path: str) -> str:
    """Build the correct API URL with BASE_PATH."""
    return f"{BASE_PATH}{path}"


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    response = await client.get(api_url("/api/health"))
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "timestamp" in data


@pytest.mark.anyio
async def test_login_success(client: AsyncClient):
    response = await client.post(
        api_url("/api/auth/login"),
        json={
            "email": "admin@company.com",
            "password": "admin123",
            "role": "admin",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["email"] == "admin@company.com"
    assert data["user"]["role"] == "admin"


@pytest.mark.anyio
async def test_login_invalid_credentials(client: AsyncClient):
    response = await client.post(
        api_url("/api/auth/login"),
        json={
            "email": "admin@company.com",
            "password": "wrongpassword",
            "role": "admin",
        },
    )
    assert response.status_code == 401


@pytest.mark.anyio
async def test_login_wrong_role(client: AsyncClient):
    response = await client.post(
        api_url("/api/auth/login"),
        json={
            "email": "admin@company.com",
            "password": "admin123",
            "role": "employee",  # Admin user trying to login as employee
        },
    )
    assert response.status_code == 401


@pytest.mark.anyio
async def test_get_users(client: AsyncClient):
    response = await client.get(api_url("/api/users"))
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    # Check that seeded users exist
    emails = [u["email"] for u in data]
    assert "admin@company.com" in emails


@pytest.mark.anyio
async def test_get_users_filter_by_role(client: AsyncClient):
    response = await client.get(api_url("/api/users?role=agent"))
    assert response.status_code == 200
    data = response.json()
    assert all(u["role"] == "agent" for u in data)


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    response = await client.get(api_url("/api/users/nonexistent-id"))
    assert response.status_code == 404


@pytest.mark.anyio
async def test_get_agents(client: AsyncClient):
    response = await client.get(api_url("/api/agents"))
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    # Agents should include agent and admin roles
    for agent in data:
        assert agent["role"] in ["agent", "admin"]


@pytest.mark.anyio
async def test_get_categories(client: AsyncClient):
    response = await client.get(api_url("/api/categories"))
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    # Check structure
    for cat in data:
        assert "id" in cat
        assert "name" in cat
        assert "sub_categories" in cat


@pytest.mark.anyio
async def test_get_category_not_found(client: AsyncClient):
    response = await client.get(api_url("/api/categories/nonexistent-id"))
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_category(client: AsyncClient):
    response = await client.post(
        api_url("/api/categories"),
        json={
            "name": "Test Category",
            "description": "A test category",
            "icon": "test-icon",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Category"
    assert data["description"] == "A test category"


@pytest.mark.anyio
async def test_get_sla_rules(client: AsyncClient):
    response = await client.get(api_url("/api/sla-rules"))
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) == 4  # Critical, High, Medium, Low
    priorities = [r["priority"] for r in data]
    assert "critical" in priorities
    assert "high" in priorities
    assert "medium" in priorities
    assert "low" in priorities


@pytest.mark.anyio
async def test_get_requests(client: AsyncClient):
    response = await client.get(api_url("/api/requests"))
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "page" in data
    assert "page_size" in data
    assert isinstance(data["items"], list)


@pytest.mark.anyio
async def test_get_requests_with_pagination(client: AsyncClient):
    response = await client.get(api_url("/api/requests?page=1&page_size=5"))
    assert response.status_code == 200
    data = response.json()
    assert len(data["items"]) <= 5
    assert data["page"] == 1
    assert data["page_size"] == 5


@pytest.mark.anyio
async def test_get_requests_with_status_filter(client: AsyncClient):
    response = await client.get(api_url("/api/requests?status=in_progress"))
    assert response.status_code == 200
    data = response.json()
    for item in data["items"]:
        assert item["status"] == "in_progress"


@pytest.mark.anyio
async def test_create_request(client: AsyncClient):
    # First get a category
    cat_response = await client.get(api_url("/api/categories"))
    categories = cat_response.json()
    category_id = categories[0]["id"]
    
    # Get a user to create the request
    users_response = await client.get(api_url("/api/users"))
    users = users_response.json()
    user_id = users[0]["id"]
    
    response = await client.post(
        api_url(f"/api/requests?user_id={user_id}"),
        json={
            "title": "Test Request",
            "category_id": category_id,
            "priority": "medium",
            "description": "This is a test request description.",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test Request"
    assert data["status"] == "new"
    assert "ticket_id" in data
    assert data["ticket_id"].startswith("REQ-")


@pytest.mark.anyio
async def test_get_request_detail(client: AsyncClient):
    # Get existing requests
    response = await client.get(api_url("/api/requests"))
    items = response.json()["items"]
    if items:
        request_id = items[0]["id"]
        detail_response = await client.get(api_url(f"/api/requests/{request_id}"))
        assert detail_response.status_code == 200
        data = detail_response.json()
        assert "comments" in data
        assert "attachments" in data
        assert "activity_log" in data


@pytest.mark.anyio
async def test_get_request_not_found(client: AsyncClient):
    response = await client.get(api_url("/api/requests/nonexistent-id"))
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_request_status(client: AsyncClient):
    # Get existing requests
    response = await client.get(api_url("/api/requests"))
    items = response.json()["items"]
    
    # Get an admin user
    users_response = await client.get(api_url("/api/users?role=admin"))
    admin = users_response.json()[0]
    
    if items:
        request_id = items[0]["id"]
        update_response = await client.patch(
            api_url(f"/api/requests/{request_id}?user_id={admin['id']}"),
            json={"status": "open"},
        )
        assert update_response.status_code == 200
        data = update_response.json()
        assert data["status"] == "open"


@pytest.mark.anyio
async def test_add_comment(client: AsyncClient):
    # Get existing requests
    response = await client.get(api_url("/api/requests"))
    items = response.json()["items"]
    
    # Get a user
    users_response = await client.get(api_url("/api/users"))
    user = users_response.json()[0]
    
    if items:
        request_id = items[0]["id"]
        comment_response = await client.post(
            api_url(f"/api/requests/{request_id}/comments?user_id={user['id']}"),
            json={
                "content": "This is a test comment",
                "comment_type": "public",
            },
        )
        assert comment_response.status_code == 201
        data = comment_response.json()
        assert data["content"] == "This is a test comment"
        assert data["author_id"] == user["id"]


@pytest.mark.anyio
async def test_get_dashboard_metrics(client: AsyncClient):
    response = await client.get(api_url("/api/dashboard/metrics"))
    assert response.status_code == 200
    data = response.json()
    assert "total_requests" in data
    assert "open_count" in data
    assert "resolved_count" in data
    assert "avg_resolution_hours" in data
    assert "sla_compliance_rate" in data


@pytest.mark.anyio
async def test_get_status_distribution(client: AsyncClient):
    response = await client.get(api_url("/api/dashboard/status-distribution"))
    assert response.status_code == 200
    data = response.json()
    # Should have distribution for all statuses
    assert "new" in data or "open" in data  # At least some status should exist


@pytest.mark.anyio
async def test_get_recent_requests(client: AsyncClient):
    response = await client.get(api_url("/api/dashboard/recent-requests?limit=5"))
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) <= 5


@pytest.mark.anyio
async def test_get_organization_settings(client: AsyncClient):
    response = await client.get(api_url("/api/settings/organization"))
    assert response.status_code == 200
    data = response.json()
    assert "name" in data
    assert "timezone" in data
    assert "default_priority" in data


@pytest.mark.anyio
async def test_bulk_status_update(client: AsyncClient):
    # Get existing requests
    response = await client.get(api_url("/api/requests"))
    items = response.json()["items"]
    
    # Get an admin user
    users_response = await client.get(api_url("/api/users?role=admin"))
    admin = users_response.json()[0]
    
    if len(items) >= 2:
        request_ids = [items[0]["id"], items[1]["id"]]
        bulk_response = await client.post(
            api_url(f"/api/requests/bulk/status?user_id={admin['id']}"),
            json={
                "request_ids": request_ids,
                "status": "pending",
            },
        )
        assert bulk_response.status_code == 200
        data = bulk_response.json()
        assert "success_count" in data
        assert "failure_count" in data
