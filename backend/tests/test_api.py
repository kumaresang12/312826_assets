"""API endpoint tests."""

import pytest
from httpx import AsyncClient, ASGITransport
from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    """Create async test client."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.fixture
async def auth_headers(client: AsyncClient):
    """Get authentication headers for admin user."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@school.edu",
        "password": "admin123"
    })
    assert response.status_code == 200
    token = response.json()["token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
async def teacher_headers(client: AsyncClient):
    """Get authentication headers for teacher user."""
    response = await client.post("/api/auth/login", json={
        "email": "john.smith@school.edu",
        "password": "teacher123"
    })
    assert response.status_code == 200
    token = response.json()["token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health endpoint."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


@pytest.mark.anyio
async def test_login_success(client: AsyncClient):
    """Test successful login."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@school.edu",
        "password": "admin123"
    })
    assert response.status_code == 200
    data = response.json()
    assert "token" in data
    assert data["role"] == "admin"


@pytest.mark.anyio
async def test_login_invalid_credentials(client: AsyncClient):
    """Test login with invalid credentials."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@school.edu",
        "password": "wrongpassword"
    })
    assert response.status_code == 401


@pytest.mark.anyio
async def test_get_current_user(client: AsyncClient, auth_headers: dict):
    """Test get current user."""
    response = await client.get("/api/auth/me", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "admin@school.edu"
    assert data["role"] == "admin"


@pytest.mark.anyio
async def test_list_students(client: AsyncClient, auth_headers: dict):
    """Test list students."""
    response = await client.get("/api/students", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert len(data["items"]) > 0


@pytest.mark.anyio
async def test_get_student(client: AsyncClient, auth_headers: dict):
    """Test get specific student."""
    response = await client.get("/api/students/stu_001", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == "stu_001"
    assert data["name"] == "Alice Johnson"


@pytest.mark.anyio
async def test_get_student_not_found(client: AsyncClient, auth_headers: dict):
    """Test get non-existent student."""
    response = await client.get("/api/students/invalid_id", headers=auth_headers)
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_teachers(client: AsyncClient, auth_headers: dict):
    """Test list teachers."""
    response = await client.get("/api/teachers", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert len(data["items"]) > 0


@pytest.mark.anyio
async def test_list_classes(client: AsyncClient, auth_headers: dict):
    """Test list classes."""
    response = await client.get("/api/classes", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert len(data["items"]) > 0


@pytest.mark.anyio
async def test_get_class(client: AsyncClient, auth_headers: dict):
    """Test get specific class."""
    response = await client.get("/api/classes/cls_001", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == "cls_001"
    assert data["name"] == "Class 10"
    assert "sections" in data


@pytest.mark.anyio
async def test_list_subjects(client: AsyncClient, auth_headers: dict):
    """Test list subjects."""
    response = await client.get("/api/subjects", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert len(data["items"]) > 0


@pytest.mark.anyio
async def test_list_holidays(client: AsyncClient, auth_headers: dict):
    """Test list holidays."""
    response = await client.get("/api/holidays", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data


@pytest.mark.anyio
async def test_get_timetable(client: AsyncClient, auth_headers: dict):
    """Test get timetable."""
    response = await client.get("/api/timetable", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data


@pytest.mark.anyio
async def test_get_period_config(client: AsyncClient, auth_headers: dict):
    """Test get period configuration."""
    response = await client.get("/api/timetable/periods", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert len(data) > 0


@pytest.mark.anyio
async def test_admin_dashboard(client: AsyncClient, auth_headers: dict):
    """Test admin dashboard."""
    response = await client.get("/api/dashboard/admin", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "total_students" in data
    assert "total_teachers" in data
    assert "daily_trend" in data


@pytest.mark.anyio
async def test_teacher_dashboard(client: AsyncClient, teacher_headers: dict):
    """Test teacher dashboard."""
    response = await client.get("/api/dashboard/teacher", headers=teacher_headers)
    assert response.status_code == 200
    data = response.json()
    assert "assigned_classes_count" in data
    assert "today_classes" in data


@pytest.mark.anyio
async def test_list_attendance(client: AsyncClient, auth_headers: dict):
    """Test list attendance."""
    response = await client.get("/api/attendance", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data


@pytest.mark.anyio
async def test_student_attendance(client: AsyncClient, auth_headers: dict):
    """Test get student attendance."""
    response = await client.get("/api/attendance/student/stu_001", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "student_id" in data
    assert "attendance_percentage" in data


@pytest.mark.anyio
async def test_list_leave_requests(client: AsyncClient, auth_headers: dict):
    """Test list leave requests."""
    response = await client.get("/api/leave", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data


@pytest.mark.anyio
async def test_pending_leave_requests(client: AsyncClient, auth_headers: dict):
    """Test pending leave requests."""
    response = await client.get("/api/leave/pending", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data


@pytest.mark.anyio
async def test_class_timetable(client: AsyncClient, auth_headers: dict):
    """Test get class timetable."""
    response = await client.get("/api/timetable/class/cls_001", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_teacher_timetable(client: AsyncClient, auth_headers: dict):
    """Test get teacher timetable."""
    response = await client.get("/api/timetable/teacher/tch_001", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_consecutive_absence_report(client: AsyncClient, auth_headers: dict):
    """Test consecutive absence report."""
    response = await client.get("/api/reports/consecutive-absence?threshold_days=2", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "threshold_days" in data
    assert "students" in data


@pytest.mark.anyio
async def test_unauthorized_access(client: AsyncClient):
    """Test unauthorized access."""
    response = await client.get("/api/students")
    assert response.status_code == 401


@pytest.mark.anyio
async def test_logout(client: AsyncClient, auth_headers: dict):
    """Test logout."""
    response = await client.post("/api/auth/logout", headers=auth_headers)
    assert response.status_code == 200
