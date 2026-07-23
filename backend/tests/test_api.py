"""API tests for Service Request Tracker."""
import pytest
from httpx import ASGITransport, AsyncClient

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
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"


@pytest.mark.anyio
async def test_get_dashboard_kpis(client: AsyncClient):
    response = await client.get("/api/dashboard/kpis")
    assert response.status_code == 200
    data = response.json()
    assert "open_requests" in data
    assert "pending_requests" in data
    assert "resolved_today" in data


@pytest.mark.anyio
async def test_get_dashboard_charts(client: AsyncClient):
    response = await client.get("/api/dashboard/charts?days=7")
    assert response.status_code == 200
    data = response.json()
    assert "status_distribution" in data
    assert "priority_distribution" in data
    assert "trend_data" in data


@pytest.mark.anyio
async def test_get_recent_requests(client: AsyncClient):
    response = await client.get("/api/dashboard/recent?limit=5")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_list_requests(client: AsyncClient):
    response = await client.get("/api/requests?page=1&page_size=10")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "page" in data


@pytest.mark.anyio
async def test_create_request(client: AsyncClient):
    # First get a category
    cat_response = await client.get("/api/categories")
    assert cat_response.status_code == 200
    categories = cat_response.json()
    assert len(categories) > 0
    category_id = categories[0]["id"]

    # Create request
    response = await client.post(
        "/api/requests",
        json={
            "subject": "Test request subject for testing",
            "description": "This is a test request description that is long enough.",
            "category_id": category_id,
            "priority": "medium",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["subject"] == "Test request subject for testing"
    assert data["status"] == "open"
    assert "id" in data
    assert "request_number" in data


@pytest.mark.anyio
async def test_get_request_detail(client: AsyncClient):
    # Get list first - use page_size=10 (minimum)
    list_response = await client.get("/api/requests?page=1&page_size=10")
    assert list_response.status_code == 200
    items = list_response.json()["items"]
    assert len(items) > 0
    
    request_id = items[0]["id"]
    response = await client.get(f"/api/requests/{request_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == request_id


@pytest.mark.anyio
async def test_get_request_not_found(client: AsyncClient):
    response = await client.get("/api/requests/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_request(client: AsyncClient):
    # Get list first - use page_size=10 (minimum)
    list_response = await client.get("/api/requests?page=1&page_size=10")
    assert list_response.status_code == 200
    items = list_response.json()["items"]
    request_id = items[0]["id"]

    response = await client.put(
        f"/api/requests/{request_id}",
        json={"priority": "high"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["priority"] == "high"


@pytest.mark.anyio
async def test_list_categories(client: AsyncClient):
    response = await client.get("/api/categories")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_create_category(client: AsyncClient):
    response = await client.post(
        "/api/categories",
        json={
            "name": "Test Category",
            "description": "A test category",
            "color": "#FF5733",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Test Category"


@pytest.mark.anyio
async def test_list_users(client: AsyncClient):
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_list_sla_rules(client: AsyncClient):
    response = await client.get("/api/sla-rules")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_add_comment(client: AsyncClient):
    # Get a request first - use page_size=10 (minimum)
    list_response = await client.get("/api/requests?page=1&page_size=10")
    assert list_response.status_code == 200
    items = list_response.json()["items"]
    request_id = items[0]["id"]

    response = await client.post(
        f"/api/requests/{request_id}/comments",
        json={
            "content": "This is a test comment.",
            "is_internal": False,
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["content"] == "This is a test comment."


@pytest.mark.anyio
async def test_list_comments(client: AsyncClient):
    # Get a request first - use page_size=10 (minimum)
    list_response = await client.get("/api/requests?page=1&page_size=10")
    assert list_response.status_code == 200
    items = list_response.json()["items"]
    request_id = items[0]["id"]

    response = await client.get(f"/api/requests/{request_id}/comments")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_activity_log(client: AsyncClient):
    # Get a request first - use page_size=10 (minimum)
    list_response = await client.get("/api/requests?page=1&page_size=10")
    assert list_response.status_code == 200
    items = list_response.json()["items"]
    request_id = items[0]["id"]

    response = await client.get(f"/api/requests/{request_id}/activity")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_settings(client: AsyncClient):
    response = await client.get("/api/settings/general")
    assert response.status_code == 200
    data = response.json()
    assert "application_name" in data


@pytest.mark.anyio
async def test_get_current_user(client: AsyncClient):
    response = await client.get("/api/auth/me")
    assert response.status_code == 200
    data = response.json()
    assert "email" in data
    assert "role" in data
