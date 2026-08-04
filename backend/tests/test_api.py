"""Tests for the STU Student Attendance System API."""

from datetime import date

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app
from src.services.core import _store


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    """Create a test client."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.fixture
async def auth_token(client: AsyncClient):
    """Get an authenticated token for testing."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": "john.smith@stu.edu", "password": "Password123"},
    )
    assert response.status_code == 200
    data = response.json()
    return data["token"]


@pytest.fixture
def auth_headers(auth_token):
    """Create authorization headers."""
    return {"Authorization": f"Bearer {auth_token}"}


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health check endpoint."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"


@pytest.mark.anyio
async def test_login_success(client: AsyncClient):
    """Test successful login."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": "john.smith@stu.edu", "password": "Password123"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "token" in data
    assert data["teacher"]["email"] == "john.smith@stu.edu"


@pytest.mark.anyio
async def test_login_invalid_credentials(client: AsyncClient):
    """Test login with invalid credentials."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": "john.smith@stu.edu", "password": "wrongpassword"},
    )
    assert response.status_code == 401


@pytest.mark.anyio
async def test_get_session(client: AsyncClient, auth_headers: dict):
    """Test getting session information."""
    response = await client.get("/api/v1/auth/session", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["teacher"]["email"] == "john.smith@stu.edu"


@pytest.mark.anyio
async def test_logout(client: AsyncClient, auth_headers: dict):
    """Test logout."""
    response = await client.post("/api/v1/auth/logout", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True


@pytest.mark.anyio
async def test_get_teacher_me(client: AsyncClient, auth_headers: dict):
    """Test getting current teacher info."""
    response = await client.get("/api/v1/teachers/me", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "john.smith@stu.edu"
    assert data["firstName"] == "John"
    assert data["lastName"] == "Smith"


@pytest.mark.anyio
async def test_get_my_classrooms(client: AsyncClient, auth_headers: dict):
    """Test getting assigned classrooms."""
    response = await client.get("/api/v1/teachers/me/classrooms", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 1
    # Check first classroom has required fields
    classroom = data[0]
    assert "id" in classroom
    assert "name" in classroom
    assert "gradeLevel" in classroom
    assert "studentCount" in classroom
    assert "attendanceStatus" in classroom


@pytest.mark.anyio
async def test_get_classroom_detail(client: AsyncClient, auth_headers: dict):
    """Test getting classroom detail."""
    # First get classrooms
    response = await client.get("/api/v1/teachers/me/classrooms", headers=auth_headers)
    classrooms = response.json()
    classroom_id = classrooms[0]["id"]
    
    # Get classroom detail
    response = await client.get(f"/api/v1/classrooms/{classroom_id}", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == classroom_id
    assert "name" in data
    assert "studentCount" in data


@pytest.mark.anyio
async def test_get_classroom_students(client: AsyncClient, auth_headers: dict):
    """Test getting students in a classroom."""
    # First get classrooms
    response = await client.get("/api/v1/teachers/me/classrooms", headers=auth_headers)
    classrooms = response.json()
    classroom_id = classrooms[0]["id"]
    
    # Get students
    response = await client.get(f"/api/v1/classrooms/{classroom_id}/students", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    if len(data) > 0:
        student = data[0]
        assert "id" in student
        assert "studentCode" in student
        assert "firstName" in student
        assert "lastName" in student


@pytest.mark.anyio
async def test_get_attendance(client: AsyncClient, auth_headers: dict):
    """Test getting attendance for a classroom."""
    # First get classrooms
    response = await client.get("/api/v1/teachers/me/classrooms", headers=auth_headers)
    classrooms = response.json()
    classroom_id = classrooms[0]["id"]
    
    # Get attendance for today
    today = date.today().isoformat()
    response = await client.get(
        f"/api/v1/classrooms/{classroom_id}/attendance?date={today}",
        headers=auth_headers,
    )
    assert response.status_code == 200
    data = response.json()
    assert "classroomId" in data
    assert "entries" in data
    assert "totalStudents" in data


@pytest.mark.anyio
async def test_submit_attendance(client: AsyncClient, auth_headers: dict):
    """Test submitting attendance."""
    # First get classrooms
    response = await client.get("/api/v1/teachers/me/classrooms", headers=auth_headers)
    classrooms = response.json()
    classroom_id = classrooms[0]["id"]
    
    # Get students
    response = await client.get(f"/api/v1/classrooms/{classroom_id}/students", headers=auth_headers)
    students = response.json()
    
    # Submit attendance - mark all present
    today = date.today().isoformat()
    records = [{"studentId": s["id"], "status": "PRESENT"} for s in students]
    
    response = await client.post(
        f"/api/v1/classrooms/{classroom_id}/attendance",
        headers=auth_headers,
        json={"date": today, "records": records},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["data"]["presentCount"] == len(students)


@pytest.mark.anyio
async def test_get_attendance_history(client: AsyncClient, auth_headers: dict):
    """Test getting attendance history."""
    # First get classrooms
    response = await client.get("/api/v1/teachers/me/classrooms", headers=auth_headers)
    classrooms = response.json()
    classroom_id = classrooms[0]["id"]
    
    # Get history
    response = await client.get(
        f"/api/v1/classrooms/{classroom_id}/attendance/history",
        headers=auth_headers,
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "data" in data
    assert isinstance(data["data"], list)


@pytest.mark.anyio
async def test_unauthorized_access(client: AsyncClient):
    """Test that unauthorized access is rejected."""
    response = await client.get("/api/v1/teachers/me")
    assert response.status_code == 401


@pytest.mark.anyio
async def test_classroom_access_denied(client: AsyncClient, auth_headers: dict):
    """Test that accessing another teacher's classroom is denied."""
    # Get Jane's classroom (teacher 2)
    # First find a classroom that belongs to teacher 2
    for classroom_id, students in _store["student_classrooms"].items():
        classroom = _store["classrooms"].get(classroom_id)
        if classroom and "Grade 6" in classroom.name:
            # This classroom belongs to teacher 2
            response = await client.get(
                f"/api/v1/classrooms/{classroom_id}",
                headers=auth_headers,
            )
            assert response.status_code == 403
            break


@pytest.mark.anyio
async def test_classroom_not_found(client: AsyncClient, auth_headers: dict):
    """Test accessing non-existent classroom."""
    response = await client.get(
        "/api/v1/classrooms/non-existent-id",
        headers=auth_headers,
    )
    assert response.status_code == 403  # Returns 403 because not in teacher's list
