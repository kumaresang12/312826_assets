"""API tests for the Attendance Tracking System."""

from datetime import date

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    """Create an async test client."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
    ) as ac:
        yield ac


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health check endpoint."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "attendance-tracking-system"


@pytest.mark.anyio
async def test_list_students(client: AsyncClient):
    """Test listing students."""
    response = await client.get("/api/students")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0  # Seed data should exist


@pytest.mark.anyio
async def test_create_student(client: AsyncClient):
    """Test creating a new student."""
    new_student = {
        "student_id": "TEST001",
        "first_name": "Test",
        "last_name": "Student",
        "email": "test@student.edu",
        "grade": "10",
        "status": "ACTIVE",
    }
    response = await client.post("/api/students", json=new_student)
    assert response.status_code == 201
    data = response.json()
    assert data["student_id"] == "TEST001"
    assert data["first_name"] == "Test"
    assert data["last_name"] == "Student"
    assert "id" in data


@pytest.mark.anyio
async def test_get_student(client: AsyncClient):
    """Test getting a student by ID."""
    # First get list of students
    response = await client.get("/api/students")
    students = response.json()
    assert len(students) > 0
    
    student_id = students[0]["id"]
    response = await client.get(f"/api/students/{student_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == student_id


@pytest.mark.anyio
async def test_get_student_not_found(client: AsyncClient):
    """Test getting a non-existent student."""
    response = await client.get("/api/students/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_student(client: AsyncClient):
    """Test updating a student."""
    # First get list of students
    response = await client.get("/api/students")
    students = response.json()
    student_id = students[0]["id"]
    
    update_data = {"first_name": "UpdatedName"}
    response = await client.patch(f"/api/students/{student_id}", json=update_data)
    assert response.status_code == 200
    data = response.json()
    assert data["first_name"] == "UpdatedName"


@pytest.mark.anyio
async def test_list_classes(client: AsyncClient):
    """Test listing classes."""
    response = await client.get("/api/classes")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0  # Seed data should exist


@pytest.mark.anyio
async def test_create_class(client: AsyncClient):
    """Test creating a new class."""
    new_class = {
        "class_code": "TEST101",
        "name": "Test Class",
        "subject": "Testing",
        "room": "Room 999",
        "max_students": 25,
    }
    response = await client.post("/api/classes", json=new_class)
    assert response.status_code == 201
    data = response.json()
    assert data["class_code"] == "TEST101"
    assert data["name"] == "Test Class"
    assert "id" in data


@pytest.mark.anyio
async def test_get_class(client: AsyncClient):
    """Test getting a class by ID."""
    response = await client.get("/api/classes")
    classes = response.json()
    assert len(classes) > 0
    
    class_id = classes[0]["id"]
    response = await client.get(f"/api/classes/{class_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == class_id


@pytest.mark.anyio
async def test_get_class_not_found(client: AsyncClient):
    """Test getting a non-existent class."""
    response = await client.get("/api/classes/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_get_class_students(client: AsyncClient):
    """Test getting students enrolled in a class."""
    response = await client.get("/api/classes")
    classes = response.json()
    class_id = classes[0]["id"]
    
    response = await client.get(f"/api/classes/{class_id}/students")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_list_attendance(client: AsyncClient):
    """Test listing attendance records."""
    response = await client.get("/api/attendance")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_bulk_attendance(client: AsyncClient):
    """Test bulk attendance marking."""
    # Get a class with students
    response = await client.get("/api/classes")
    classes = response.json()
    class_id = classes[0]["id"]
    
    response = await client.get(f"/api/classes/{class_id}/students")
    students = response.json()
    
    if len(students) > 0:
        bulk_data = {
            "class_id": class_id,
            "date": str(date.today()),
            "records": [
                {
                    "student_id": students[0]["id"],
                    "status": "PRESENT",
                }
            ],
        }
        response = await client.post("/api/attendance/bulk", json=bulk_data)
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["class_id"] == class_id


@pytest.mark.anyio
async def test_dashboard(client: AsyncClient):
    """Test dashboard endpoint."""
    response = await client.get("/api/dashboard")
    assert response.status_code == 200
    data = response.json()
    assert "total_students" in data
    assert "total_classes" in data
    assert "today_attendance_rate" in data


@pytest.mark.anyio
async def test_daily_report(client: AsyncClient):
    """Test daily report endpoint."""
    response = await client.get("/api/reports/daily")
    assert response.status_code == 200
    data = response.json()
    assert "date" in data
    assert "attendance_rate" in data


@pytest.mark.anyio
async def test_list_users(client: AsyncClient):
    """Test listing users."""
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_list_teachers(client: AsyncClient):
    """Test listing teachers."""
    response = await client.get("/api/teachers")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    # All returned users should be teachers
    for teacher in data:
        assert teacher["role"] == "TEACHER"
