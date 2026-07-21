"""API tests for Student Attendance Tracking System."""

import pytest
from datetime import date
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


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["version"] == "1.0.0"


@pytest.mark.anyio
async def test_get_dashboard_stats(client: AsyncClient):
    """Test dashboard stats endpoint."""
    response = await client.get("/api/dashboard/stats")
    assert response.status_code == 200
    data = response.json()
    assert "total_students" in data
    assert "total_classes" in data
    assert "today_attendance_rate" in data


@pytest.mark.anyio
async def test_list_students(client: AsyncClient):
    """Test list students endpoint."""
    response = await client.get("/api/students")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0  # Seed data should exist


@pytest.mark.anyio
async def test_create_student(client: AsyncClient):
    """Test create student endpoint."""
    student_data = {
        "student_id": "TEST001",
        "first_name": "Test",
        "last_name": "Student",
        "email": "test.student@student.edu",
        "grade": "10",
        "enrollment_date": "2024-01-15",
        "status": "ACTIVE",
    }
    response = await client.post("/api/students", json=student_data)
    assert response.status_code == 201
    data = response.json()
    assert data["student_id"] == "TEST001"
    assert data["first_name"] == "Test"
    assert "id" in data


@pytest.mark.anyio
async def test_get_student_not_found(client: AsyncClient):
    """Test get student with invalid ID returns 404."""
    response = await client.get("/api/students/invalid-id-12345")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_classes(client: AsyncClient):
    """Test list classes endpoint."""
    response = await client.get("/api/classes")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0  # Seed data should exist


@pytest.mark.anyio
async def test_create_class(client: AsyncClient):
    """Test create class endpoint."""
    class_data = {
        "class_code": "TEST101",
        "name": "Test Class",
        "subject": "Testing",
        "room": "Room 999",
        "max_students": 25,
    }
    response = await client.post("/api/classes", json=class_data)
    assert response.status_code == 201
    data = response.json()
    assert data["class_code"] == "TEST101"
    assert data["name"] == "Test Class"
    assert "id" in data


@pytest.mark.anyio
async def test_get_class_not_found(client: AsyncClient):
    """Test get class with invalid ID returns 404."""
    response = await client.get("/api/classes/invalid-id-12345")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_attendance(client: AsyncClient):
    """Test list attendance endpoint."""
    response = await client.get("/api/attendance")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_attendance_summary(client: AsyncClient):
    """Test attendance summary endpoint."""
    response = await client.get("/api/attendance/summary")
    assert response.status_code == 200
    data = response.json()
    assert "total_classes" in data
    assert "present" in data
    assert "absent" in data
    assert "attendance_rate" in data


@pytest.mark.anyio
async def test_list_users(client: AsyncClient):
    """Test list users endpoint."""
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0  # Seed data should exist


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    """Test get user with invalid ID returns 404."""
    response = await client.get("/api/users/invalid-id-12345")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_daily_report(client: AsyncClient):
    """Test daily report endpoint."""
    today = date.today().isoformat()
    response = await client.get(f"/api/reports/daily?report_date={today}")
    assert response.status_code == 200
    data = response.json()
    assert "date" in data
    assert "total_students" in data
    assert "attendance_rate" in data


@pytest.mark.anyio
async def test_student_attendance_flow(client: AsyncClient):
    """Test getting student and their attendance."""
    # First get a student
    students_response = await client.get("/api/students")
    assert students_response.status_code == 200
    students = students_response.json()
    assert len(students) > 0
    
    student_id = students[0]["id"]
    
    # Get student attendance
    attendance_response = await client.get(f"/api/students/{student_id}/attendance")
    assert attendance_response.status_code == 200
    data = attendance_response.json()
    assert "student" in data
    assert "summary" in data
    assert "records" in data


@pytest.mark.anyio
async def test_class_students_flow(client: AsyncClient):
    """Test getting class and its students."""
    # First get a class
    classes_response = await client.get("/api/classes")
    assert classes_response.status_code == 200
    classes = classes_response.json()
    assert len(classes) > 0
    
    class_id = classes[0]["id"]
    
    # Get class students
    students_response = await client.get(f"/api/classes/{class_id}/students")
    assert students_response.status_code == 200
    data = students_response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_bulk_attendance(client: AsyncClient):
    """Test bulk attendance marking."""
    # Get a class and its students first
    classes_response = await client.get("/api/classes")
    classes = classes_response.json()
    class_id = classes[0]["id"]
    
    students_response = await client.get(f"/api/classes/{class_id}/students")
    students = students_response.json()
    
    if len(students) > 0:
        bulk_data = {
            "class_id": class_id,
            "date": date.today().isoformat(),
            "records": [
                {
                    "student_id": students[0]["id"],
                    "status": "PRESENT",
                }
            ]
        }
        response = await client.post("/api/attendance/bulk", json=bulk_data)
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["class_id"] == class_id


@pytest.mark.anyio
async def test_update_student(client: AsyncClient):
    """Test updating a student."""
    # Get a student first
    students_response = await client.get("/api/students")
    students = students_response.json()
    student_id = students[0]["id"]
    
    # Update the student
    update_data = {"grade": "12"}
    response = await client.patch(f"/api/students/{student_id}", json=update_data)
    assert response.status_code == 200
    data = response.json()
    assert data["grade"] == "12"


@pytest.mark.anyio
async def test_update_class(client: AsyncClient):
    """Test updating a class."""
    # Get a class first
    classes_response = await client.get("/api/classes")
    classes = classes_response.json()
    class_id = classes[0]["id"]
    
    # Update the class
    update_data = {"room": "Room 999"}
    response = await client.patch(f"/api/classes/{class_id}", json=update_data)
    assert response.status_code == 200
    data = response.json()
    assert data["room"] == "Room 999"
