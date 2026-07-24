"""API tests for Student Records Management System."""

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


@pytest.fixture
async def auth_token(client: AsyncClient):
    """Get auth token for admin user."""
    response = await client.post(
        "/api/auth/login",
        json={"email": "admin@school.com", "password": "Admin123!"}
    )
    assert response.status_code == 200
    return response.json()["access_token"]


@pytest.fixture
async def auth_headers(auth_token: str):
    """Get headers with auth token."""
    return {"Authorization": f"Bearer {auth_token}"}


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health check endpoint."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


@pytest.mark.anyio
async def test_login_success(client: AsyncClient):
    """Test successful login."""
    response = await client.post(
        "/api/auth/login",
        json={"email": "admin@school.com", "password": "Admin123!"}
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["email"] == "admin@school.com"
    assert data["user"]["role"] == "admin"


@pytest.mark.anyio
async def test_login_invalid_credentials(client: AsyncClient):
    """Test login with invalid credentials."""
    response = await client.post(
        "/api/auth/login",
        json={"email": "admin@school.com", "password": "wrongpassword"}
    )
    assert response.status_code == 401


@pytest.mark.anyio
async def test_get_me(client: AsyncClient, auth_headers: dict):
    """Test get current user profile."""
    response = await client.get("/api/auth/me", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "admin@school.com"


@pytest.mark.anyio
async def test_list_students(client: AsyncClient, auth_headers: dict):
    """Test listing students."""
    response = await client.get("/api/students", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert len(data["items"]) > 0


@pytest.mark.anyio
async def test_list_teachers(client: AsyncClient, auth_headers: dict):
    """Test listing teachers."""
    response = await client.get("/api/teachers", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert len(data["items"]) > 0


@pytest.mark.anyio
async def test_list_parents(client: AsyncClient, auth_headers: dict):
    """Test listing parents."""
    response = await client.get("/api/parents", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data


@pytest.mark.anyio
async def test_list_classes(client: AsyncClient, auth_headers: dict):
    """Test listing classes."""
    response = await client.get("/api/classes", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert len(data["items"]) > 0


@pytest.mark.anyio
async def test_list_subjects(client: AsyncClient, auth_headers: dict):
    """Test listing subjects."""
    response = await client.get("/api/subjects", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert len(data["items"]) > 0


@pytest.mark.anyio
async def test_get_calendar(client: AsyncClient, auth_headers: dict):
    """Test getting calendar."""
    response = await client.get("/api/calendar", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "academic_year" in data
    assert "holidays" in data


@pytest.mark.anyio
async def test_list_notifications(client: AsyncClient, auth_headers: dict):
    """Test listing notifications."""
    response = await client.get("/api/notifications", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "unread_count" in data


@pytest.mark.anyio
async def test_list_announcements(client: AsyncClient, auth_headers: dict):
    """Test listing announcements."""
    response = await client.get("/api/announcements", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data


@pytest.mark.anyio
async def test_get_school_settings(client: AsyncClient, auth_headers: dict):
    """Test getting school settings."""
    response = await client.get("/api/settings/school", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "school_name" in data


@pytest.mark.anyio
async def test_get_attendance_rules(client: AsyncClient, auth_headers: dict):
    """Test getting attendance rules."""
    response = await client.get("/api/settings/attendance-rules", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "late_threshold_minutes" in data
    assert "attendance_threshold_percentage" in data


@pytest.mark.anyio
async def test_admin_dashboard(client: AsyncClient, auth_headers: dict):
    """Test admin dashboard."""
    response = await client.get("/api/dashboard/admin", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "total_students" in data
    assert "total_teachers" in data


@pytest.mark.anyio
async def test_search(client: AsyncClient, auth_headers: dict):
    """Test global search."""
    response = await client.get("/api/search?q=Alice", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "results" in data
    assert "total" in data


@pytest.mark.anyio
async def test_list_leave_applications(client: AsyncClient, auth_headers: dict):
    """Test listing leave applications."""
    response = await client.get("/api/leave/applications", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data


@pytest.mark.anyio
async def test_unauthorized_access(client: AsyncClient):
    """Test unauthorized access to protected endpoint."""
    response = await client.get("/api/students")
    assert response.status_code == 403


@pytest.mark.anyio
async def test_invalid_student_id(client: AsyncClient, auth_headers: dict):
    """Test getting non-existent student."""
    response = await client.get("/api/students/invalid-id", headers=auth_headers)
    assert response.status_code == 404
