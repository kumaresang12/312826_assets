"""API tests for the Student Attendance Tracking System."""

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as ac:
        yield ac


@pytest.mark.anyio
async def test_health_check(client):
    """Test the health check endpoint."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["version"] == "1.0.0"


@pytest.mark.anyio
async def test_list_students(client):
    """Test listing students."""
    response = await client.get("/api/students")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    # Check first student has required fields
    assert "id" in data[0]
    assert "student_id" in data[0]
    assert "first_name" in data[0]
    assert "last_name" in data[0]


@pytest.mark.anyio
async def test_get_student_not_found(client):
    """Test getting a non-existent student."""
    response = await client.get("/api/students/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_student(client):
    """Test creating a new student."""
    student_data = {
        "student_id": "STU999",
        "first_name": "Test",
        "last_name": "Student",
        "email": "test.student@school.edu",
        "grade": "9",
        "enrollment_date": "2024-01-15",
        "status": "ACTIVE"
    }
    response = await client.post("/api/students", json=student_data)
    assert response.status_code == 201
    data = response.json()
    assert data["student_id"] == "STU999"
    assert data["first_name"] == "Test"
    assert "id" in data


@pytest.mark.anyio
async def test_list_classes(client):
    """Test listing classes."""
    response = await client.get("/api/classes")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    # Check first class has required fields
    assert "id" in data[0]
    assert "class_code" in data[0]
    assert "name" in data[0]


@pytest.mark.anyio
async def test_get_class_not_found(client):
    """Test getting a non-existent class."""
    response = await client.get("/api/classes/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_class(client):
    """Test creating a new class."""
    class_data = {
        "class_code": "TEST101",
        "name": "Test Class",
        "subject": "Testing",
        "room": "Room 999"
    }
    response = await client.post("/api/classes", json=class_data)
    assert response.status_code == 201
    data = response.json()
    assert data["class_code"] == "TEST101"
    assert data["name"] == "Test Class"
    assert "id" in data


@pytest.mark.anyio
async def test_list_users(client):
    """Test listing users."""
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_list_attendance(client):
    """Test listing attendance records."""
    response = await client.get("/api/attendance")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_attendance_not_found(client):
    """Test getting a non-existent attendance record."""
    response = await client.get("/api/attendance/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_dashboard_metrics(client):
    """Test dashboard metrics endpoint."""
    response = await client.get("/api/dashboard/metrics")
    assert response.status_code == 200
    data = response.json()
    assert "total_students" in data
    assert "total_classes" in data
    assert "total_teachers" in data
    assert "todays_attendance_rate" in data


@pytest.mark.anyio
async def test_bulk_attendance(client):
    """Test bulk attendance marking."""
    # First get a class and its students
    classes_response = await client.get("/api/classes")
    classes = classes_response.json()
    assert len(classes) > 0
    class_id = classes[0]["id"]
    
    students_response = await client.get(f"/api/classes/{class_id}/students")
    students = students_response.json()
    
    if len(students) > 0:
        bulk_data = {
            "class_id": class_id,
            "date": "2024-01-20",
            "records": [
                {
                    "student_id": students[0]["id"],
                    "status": "PRESENT"
                }
            ]
        }
        response = await client.post("/api/attendance/bulk", json=bulk_data)
        assert response.status_code == 200
        data = response.json()
        assert data["class_id"] == class_id
        assert data["total_students"] == 1


@pytest.mark.anyio
async def test_daily_report(client):
    """Test daily attendance report."""
    response = await client.get("/api/reports/daily")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_student_report(client):
    """Test student attendance report."""
    # Get a student first
    students_response = await client.get("/api/students")
    students = students_response.json()
    assert len(students) > 0
    student_id = students[0]["id"]
    
    response = await client.get(f"/api/reports/student/{student_id}")
    assert response.status_code == 200
    data = response.json()
    assert "student" in data
    assert "summary" in data


@pytest.mark.anyio
async def test_class_report(client):
    """Test class attendance report."""
    # Get a class first
    classes_response = await client.get("/api/classes")
    classes = classes_response.json()
    assert len(classes) > 0
    class_id = classes[0]["id"]
    
    response = await client.get(f"/api/reports/class/{class_id}")
    assert response.status_code == 200
    data = response.json()
    assert "class_info" in data
    assert "summary" in data


@pytest.mark.anyio
async def test_update_student(client):
    """Test updating a student."""
    # Get a student first
    students_response = await client.get("/api/students")
    students = students_response.json()
    assert len(students) > 0
    student_id = students[0]["id"]
    
    update_data = {"first_name": "Updated"}
    response = await client.put(f"/api/students/{student_id}", json=update_data)
    assert response.status_code == 200
    data = response.json()
    assert data["first_name"] == "Updated"


@pytest.mark.anyio
async def test_update_class(client):
    """Test updating a class."""
    # Get a class first
    classes_response = await client.get("/api/classes")
    classes = classes_response.json()
    assert len(classes) > 0
    class_id = classes[0]["id"]
    
    update_data = {"name": "Updated Class Name"}
    response = await client.put(f"/api/classes/{class_id}", json=update_data)
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Updated Class Name"
