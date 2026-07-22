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
    assert "timestamp" in data


@pytest.mark.anyio
async def test_login_success(client: AsyncClient):
    response = await client.post(
        "/api/auth/login",
        json={
            "email": "john.doe@company.com",
            "password": "password123",
            "role": "employee"
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert "user" in data
    assert "token" in data
    assert data["user"]["email"] == "john.doe@company.com"


@pytest.mark.anyio
async def test_login_invalid_email(client: AsyncClient):
    response = await client.post(
        "/api/auth/login",
        json={
            "email": "invalid@company.com",
            "password": "password123",
            "role": "employee"
        }
    )
    assert response.status_code == 401


@pytest.mark.anyio
async def test_login_wrong_role(client: AsyncClient):
    response = await client.post(
        "/api/auth/login",
        json={
            "email": "john.doe@company.com",
            "password": "password123",
            "role": "manager"
        }
    )
    assert response.status_code == 401


@pytest.mark.anyio
async def test_list_users(client: AsyncClient):
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_get_user(client: AsyncClient):
    response = await client.get("/api/users/user-001")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == "user-001"
    assert data["name"] == "John Doe"


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    response = await client.get("/api/users/nonexistent")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_leave_types(client: AsyncClient):
    response = await client.get("/api/leave-types")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 4  # At least Annual, Sick, Casual, Unpaid


@pytest.mark.anyio
async def test_list_leave_types_active_only(client: AsyncClient):
    response = await client.get("/api/leave-types?active_only=true")
    assert response.status_code == 200
    data = response.json()
    for lt in data:
        assert lt["is_active"] is True


@pytest.mark.anyio
async def test_get_leave_balances(client: AsyncClient):
    import datetime
    year = datetime.date.today().year
    response = await client.get(f"/api/users/user-001/leave-balances?year={year}")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_list_leave_requests(client: AsyncClient):
    response = await client.get("/api/leave-requests")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_list_leave_requests_by_user(client: AsyncClient):
    response = await client.get("/api/leave-requests?user_id=user-001")
    assert response.status_code == 200
    data = response.json()
    for req in data:
        assert req["user_id"] == "user-001"


@pytest.mark.anyio
async def test_list_holidays(client: AsyncClient):
    response = await client.get("/api/holidays")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_create_holiday(client: AsyncClient):
    response = await client.post(
        "/api/holidays",
        json={
            "name": "Test Holiday",
            "date": "2024-06-15",
            "description": "A test holiday",
            "is_recurring": False
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Holiday"
    assert "id" in data


@pytest.mark.anyio
async def test_dashboard_stats(client: AsyncClient):
    response = await client.get("/api/dashboard/stats?user_id=user-001&role=employee")
    assert response.status_code == 200
    data = response.json()
    assert "total_leaves_this_month" in data
    assert "pending_approvals" in data
    assert "on_leave_today" in data
    assert "upcoming_leaves" in data


@pytest.mark.anyio
async def test_on_leave_today(client: AsyncClient):
    response = await client.get("/api/dashboard/on-leave-today")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_notifications(client: AsyncClient):
    response = await client.get("/api/users/user-001/notifications")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_team_requests_for_manager(client: AsyncClient):
    response = await client.get("/api/managers/user-003/team-requests")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_team_requests_non_manager_forbidden(client: AsyncClient):
    response = await client.get("/api/managers/user-001/team-requests")
    assert response.status_code == 403
