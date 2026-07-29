"""API tests for the Student Attendance Tracking Application."""

from datetime import date

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app
from src.services.core import (
    _store,
    create_session,
    get_user_by_username,
)


@pytest.fixture
def admin_token():
    """Get admin auth token."""
    user = get_user_by_username("admin")
    return create_session(user["id"])


@pytest.fixture
def teacher_token():
    """Get teacher auth token."""
    user = get_user_by_username("jsmith")
    return create_session(user["id"])


@pytest.mark.anyio
async def test_health_check():
    """Test health check endpoint."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"


@pytest.mark.anyio
async def test_login_success():
    """Test successful login."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/api/auth/login",
            json={"username": "admin", "password": "admin123"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["data"]["username"] == "admin"
        assert data["token"] is not None


@pytest.mark.anyio
async def test_login_failure():
    """Test failed login with wrong password."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/api/auth/login",
            json={"username": "admin", "password": "wrongpassword"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is False


@pytest.mark.anyio
async def test_get_me_authenticated(admin_token):
    """Test get current user when authenticated."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["data"]["username"] == "admin"


@pytest.mark.anyio
async def test_get_me_unauthenticated():
    """Test get current user when not authenticated."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/auth/me")
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is False


@pytest.mark.anyio
async def test_get_students_admin(admin_token):
    """Test list students as admin."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/api/students",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert isinstance(data["data"], list)
        assert len(data["data"]) > 0


@pytest.mark.anyio
async def test_get_students_unauthorized(teacher_token):
    """Test list students as teacher (should fail)."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/api/students",
            headers={"Authorization": f"Bearer {teacher_token}"},
        )
        assert response.status_code == 403


@pytest.mark.anyio
async def test_create_student(admin_token):
    """Test create student."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/api/students",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "student_id": "S999",
                "first_name": "Test",
                "last_name": "Student",
                "email": "test.student@school.edu",
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["data"]["student_id"] == "S999"


@pytest.mark.anyio
async def test_get_classes_admin(admin_token):
    """Test list classes as admin."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/api/classes",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert isinstance(data["data"], list)
        assert len(data["data"]) > 0


@pytest.mark.anyio
async def test_create_class(admin_token):
    """Test create class."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/api/classes",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "name": "Test Class",
                "grade": "12th Grade",
                "section": "C",
                "academic_year": "2024-25",
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["data"]["name"] == "Test Class"


@pytest.mark.anyio
async def test_get_teacher_classes(teacher_token):
    """Test teacher gets their assigned classes."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/api/attendance/classes",
            headers={"Authorization": f"Bearer {teacher_token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert isinstance(data["data"], list)
        # Teacher jsmith has 2 classes assigned
        assert len(data["data"]) >= 1


@pytest.mark.anyio
async def test_get_class_students(teacher_token):
    """Test get students in a class."""
    # First get a class
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        classes_response = await client.get(
            "/api/attendance/classes",
            headers={"Authorization": f"Bearer {teacher_token}"},
        )
        class_id = classes_response.json()["data"][0]["id"]
        
        response = await client.get(
            f"/api/attendance/students/{class_id}",
            headers={"Authorization": f"Bearer {teacher_token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert isinstance(data["data"], list)


@pytest.mark.anyio
async def test_get_attendance_for_class(teacher_token):
    """Test get attendance for a class on a date."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        classes_response = await client.get(
            "/api/attendance/classes",
            headers={"Authorization": f"Bearer {teacher_token}"},
        )
        class_id = classes_response.json()["data"][0]["id"]
        today = date.today().isoformat()
        
        response = await client.get(
            f"/api/attendance/{class_id}/{today}",
            headers={"Authorization": f"Bearer {teacher_token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["class_id"] == class_id


@pytest.mark.anyio
async def test_analytics_summary(admin_token):
    """Test get analytics summary."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/api/analytics/summary",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert "total_students" in data
        assert "todays_attendance_pct" in data


@pytest.mark.anyio
async def test_analytics_trends(admin_token):
    """Test get attendance trends."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        today = date.today()
        start = (today.replace(day=1)).isoformat()
        end = today.isoformat()
        
        response = await client.get(
            f"/api/analytics/trends?start_date={start}&end_date={end}",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert isinstance(data["data"], list)


@pytest.mark.anyio
async def test_analytics_by_class(admin_token):
    """Test get class comparison."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/api/analytics/by-class",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert isinstance(data["data"], list)


@pytest.mark.anyio
async def test_analytics_low_attendance(admin_token):
    """Test get low attendance students."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/api/analytics/low-attendance",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert isinstance(data["data"], list)


@pytest.mark.anyio
async def test_export_csv(admin_token):
    """Test export to CSV."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/api/analytics/export/csv",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        assert "text/csv" in response.headers["content-type"]


@pytest.mark.anyio
async def test_student_not_found(admin_token):
    """Test 404 for non-existent student."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/api/students/non-existent-id",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        # This endpoint is list only, so test update endpoint
        response = await client.put(
            "/api/students/non-existent-id",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"first_name": "Test"},
        )
        assert response.status_code == 404
