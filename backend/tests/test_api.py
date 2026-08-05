"""API tests for the Student Attendance application."""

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
        json={"email": "admin@school.edu", "password": "admin123"}
    )
    assert response.status_code == 200
    data = response.json()
    return data["token"]


@pytest.fixture
async def teacher_token(client: AsyncClient):
    """Get auth token for teacher user."""
    response = await client.post(
        "/api/auth/login",
        json={"email": "smith@school.edu", "password": "teacher123"}
    )
    assert response.status_code == 200
    data = response.json()
    return data["token"]


# ===== HEALTH CHECK TESTS =====

@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"


# ===== AUTH TESTS =====

@pytest.mark.anyio
async def test_login_success(client: AsyncClient):
    """Test successful login."""
    response = await client.post(
        "/api/auth/login",
        json={"email": "admin@school.edu", "password": "admin123"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "token" in data
    assert data["user"]["email"] == "admin@school.edu"


@pytest.mark.anyio
async def test_login_invalid_credentials(client: AsyncClient):
    """Test login with invalid credentials."""
    response = await client.post(
        "/api/auth/login",
        json={"email": "admin@school.edu", "password": "wrongpassword"}
    )
    assert response.status_code == 401


@pytest.mark.anyio
async def test_get_current_user(client: AsyncClient, auth_token: str):
    """Test get current user."""
    response = await client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {auth_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["data"]["email"] == "admin@school.edu"


@pytest.mark.anyio
async def test_logout(client: AsyncClient, auth_token: str):
    """Test logout."""
    response = await client.post(
        "/api/auth/logout",
        headers={"Authorization": f"Bearer {auth_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True


# ===== DASHBOARD TESTS =====

@pytest.mark.anyio
async def test_teacher_dashboard(client: AsyncClient, teacher_token: str):
    """Test teacher dashboard."""
    response = await client.get(
        "/api/dashboard/teacher",
        headers={"Authorization": f"Bearer {teacher_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "total_students" in data["data"]
    assert "attendance_rate" in data["data"]


@pytest.mark.anyio
async def test_admin_dashboard(client: AsyncClient, auth_token: str):
    """Test admin dashboard."""
    response = await client.get(
        "/api/dashboard/admin",
        headers={"Authorization": f"Bearer {auth_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "total_students" in data["data"]
    assert "total_teachers" in data["data"]


@pytest.mark.anyio
async def test_dashboard_trends(client: AsyncClient, auth_token: str):
    """Test attendance trends."""
    response = await client.get(
        "/api/dashboard/trends?days=7",
        headers={"Authorization": f"Bearer {auth_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert isinstance(data["data"], list)


# ===== CLASSES TESTS =====

@pytest.mark.anyio
async def test_list_classes(client: AsyncClient, auth_token: str):
    """Test list classes."""
    response = await client.get(
        "/api/classes",
        headers={"Authorization": f"Bearer {auth_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert isinstance(data["data"], list)
    assert len(data["data"]) > 0


@pytest.mark.anyio
async def test_get_class(client: AsyncClient, auth_token: str):
    """Test get single class."""
    response = await client.get(
        "/api/classes/c1",
        headers={"Authorization": f"Bearer {auth_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["data"]["id"] == "c1"


@pytest.mark.anyio
async def test_get_class_not_found(client: AsyncClient, auth_token: str):
    """Test get non-existent class."""
    response = await client.get(
        "/api/classes/nonexistent",
        headers={"Authorization": f"Bearer {auth_token}"}
    )
    assert response.status_code == 404


@pytest.mark.anyio
async def test_get_class_students(client: AsyncClient, auth_token: str):
    """Test get class students."""
    response = await client.get(
        "/api/classes/c1/students",
        headers={"Authorization": f"Bearer {auth_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "students" in data["data"]
    assert len(data["data"]["students"]) == 30


# ===== STUDENTS TESTS =====

@pytest.mark.anyio
async def test_list_students(client: AsyncClient, auth_token: str):
    """Test list students."""
    response = await client.get(
        "/api/students",
        headers={"Authorization": f"Bearer {auth_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert isinstance(data["data"], list)
    assert "pagination" in data


@pytest.mark.anyio
async def test_search_students(client: AsyncClient, auth_token: str):
    """Test search students."""
    response = await client.get(
        "/api/students?search=Alice",
        headers={"Authorization": f"Bearer {auth_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    # All results should contain "Alice" in name
    for student in data["data"]:
        assert "alice" in student["first_name"].lower() or "alice" in student["last_name"].lower()


@pytest.mark.anyio
async def test_create_student_admin(client: AsyncClient, auth_token: str):
    """Test create student as admin."""
    response = await client.post(
        "/api/students",
        headers={"Authorization": f"Bearer {auth_token}"},
        json={
            "student_id": "STU999",
            "first_name": "Test",
            "last_name": "Student",
            "class_id": "c1",
            "email": "test.student@school.edu"
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["data"]["student_id"] == "STU999"


@pytest.mark.anyio
async def test_create_student_teacher_forbidden(client: AsyncClient, teacher_token: str):
    """Test teacher cannot create students."""
    response = await client.post(
        "/api/students",
        headers={"Authorization": f"Bearer {teacher_token}"},
        json={
            "student_id": "STU998",
            "first_name": "Test",
            "last_name": "Student",
            "class_id": "c1"
        }
    )
    assert response.status_code == 403


# ===== ATTENDANCE TESTS =====

@pytest.mark.anyio
async def test_list_attendance(client: AsyncClient, auth_token: str):
    """Test list attendance records."""
    response = await client.get(
        "/api/attendance",
        headers={"Authorization": f"Bearer {auth_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert isinstance(data["data"], list)


@pytest.mark.anyio
async def test_get_class_attendance(client: AsyncClient, auth_token: str):
    """Test get attendance for class on date."""
    from datetime import date, timedelta
    yesterday = (date.today() - timedelta(days=1)).isoformat()
    
    response = await client.get(
        f"/api/attendance/c1/{yesterday}",
        headers={"Authorization": f"Bearer {auth_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "roster" in data["data"]


# ===== REPORTS TESTS =====

@pytest.mark.anyio
async def test_report_summary(client: AsyncClient, auth_token: str):
    """Test report summary."""
    response = await client.get(
        "/api/reports/summary",
        headers={"Authorization": f"Bearer {auth_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "total_records" in data["data"]
    assert "attendance_rate" in data["data"]


@pytest.mark.anyio
async def test_report_export(client: AsyncClient, auth_token: str):
    """Test report export CSV."""
    response = await client.get(
        "/api/reports/export",
        headers={"Authorization": f"Bearer {auth_token}"}
    )
    assert response.status_code == 200
    assert "text/csv" in response.headers["content-type"]


# ===== SETTINGS TESTS =====

@pytest.mark.anyio
async def test_get_settings(client: AsyncClient, auth_token: str):
    """Test get settings."""
    response = await client.get(
        "/api/settings",
        headers={"Authorization": f"Bearer {auth_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert isinstance(data["data"], list)


# ===== USERS TESTS =====

@pytest.mark.anyio
async def test_list_users_admin(client: AsyncClient, auth_token: str):
    """Test list users as admin."""
    response = await client.get(
        "/api/users",
        headers={"Authorization": f"Bearer {auth_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert isinstance(data["data"], list)


@pytest.mark.anyio
async def test_list_users_teacher_forbidden(client: AsyncClient, teacher_token: str):
    """Test teacher cannot list users."""
    response = await client.get(
        "/api/users",
        headers={"Authorization": f"Bearer {teacher_token}"}
    )
    assert response.status_code == 403
