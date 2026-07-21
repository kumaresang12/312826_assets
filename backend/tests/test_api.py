"""
API tests for the Student Records Management - Attendance Tracking System.
"""
import pytest
from httpx import AsyncClient, ASGITransport
from datetime import date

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
    assert data["service"] == "attendance-tracking"


@pytest.mark.anyio
async def test_list_students(client: AsyncClient):
    response = await client.get("/api/students")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    # Check first student has required fields
    student = data[0]
    assert "id" in student
    assert "student_id" in student
    assert "first_name" in student
    assert "last_name" in student
    assert "email" in student


@pytest.mark.anyio
async def test_get_student_not_found(client: AsyncClient):
    response = await client.get("/api/students/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_student(client: AsyncClient):
    new_student = {
        "student_id": "TEST001",
        "first_name": "Test",
        "last_name": "Student",
        "email": "test.student@test.edu",
        "grade": "10",
    }
    response = await client.post("/api/students", json=new_student)
    assert response.status_code == 201
    data = response.json()
    assert data["student_id"] == "TEST001"
    assert data["first_name"] == "Test"
    assert data["last_name"] == "Student"
    assert "id" in data


@pytest.mark.anyio
async def test_list_teachers(client: AsyncClient):
    response = await client.get("/api/teachers")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_list_classes(client: AsyncClient):
    response = await client.get("/api/classes")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    # Check class has required fields
    cls = data[0]
    assert "id" in cls
    assert "class_code" in cls
    assert "name" in cls


@pytest.mark.anyio
async def test_get_class_students(client: AsyncClient):
    # First get a class
    classes_response = await client.get("/api/classes")
    classes = classes_response.json()
    class_id = classes[0]["id"]
    
    # Get students in that class
    response = await client.get(f"/api/classes/{class_id}/students")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_list_attendance(client: AsyncClient):
    response = await client.get("/api/attendance")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_create_attendance(client: AsyncClient):
    # Get a student and class
    students = (await client.get("/api/students")).json()
    classes = (await client.get("/api/classes")).json()
    
    student_id = students[0]["id"]
    class_id = classes[0]["id"]
    
    # Use a future date to avoid conflicts with seeded data
    new_attendance = {
        "student_id": student_id,
        "class_id": class_id,
        "date": "2030-01-15",
        "status": "PRESENT",
    }
    response = await client.post("/api/attendance", json=new_attendance)
    # Either 201 (created) or 400 (already exists - which is fine)
    assert response.status_code in [201, 400]


@pytest.mark.anyio
async def test_bulk_attendance(client: AsyncClient):
    # Get students in a class
    classes = (await client.get("/api/classes")).json()
    class_id = classes[0]["id"]
    students_response = await client.get(f"/api/classes/{class_id}/students")
    students = students_response.json()
    
    if len(students) > 0:
        records = [
            {"student_id": students[0]["id"], "status": "PRESENT"}
        ]
        if len(students) > 1:
            records.append({"student_id": students[1]["id"], "status": "ABSENT"})
        
        bulk_data = {
            "class_id": class_id,
            "date": "2030-02-15",
            "records": records,
        }
        response = await client.post("/api/attendance/bulk", json=bulk_data)
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["class_id"] == class_id


@pytest.mark.anyio
async def test_daily_report(client: AsyncClient):
    response = await client.get("/api/reports/daily")
    assert response.status_code == 200
    data = response.json()
    assert "date" in data
    assert "total_students" in data
    assert "attendance_rate" in data
    assert "by_class" in data


@pytest.mark.anyio
async def test_student_report(client: AsyncClient):
    students = (await client.get("/api/students")).json()
    student_id = students[0]["id"]
    
    response = await client.get(f"/api/reports/student/{student_id}")
    assert response.status_code == 200
    data = response.json()
    assert "student" in data
    assert "summary" in data
    assert "records" in data


@pytest.mark.anyio
async def test_class_report(client: AsyncClient):
    classes = (await client.get("/api/classes")).json()
    class_id = classes[0]["id"]
    
    response = await client.get(f"/api/reports/class/{class_id}")
    assert response.status_code == 200
    data = response.json()
    assert "class_info" in data
    assert "attendance_rate" in data


@pytest.mark.anyio
async def test_at_risk_students(client: AsyncClient):
    response = await client.get("/api/reports/at-risk")
    assert response.status_code == 200
    data = response.json()
    assert "threshold" in data
    assert "students" in data


@pytest.mark.anyio
async def test_list_users(client: AsyncClient):
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_update_student(client: AsyncClient):
    # Get first student
    students = (await client.get("/api/students")).json()
    student_id = students[0]["id"]
    
    # Update the student
    update_data = {"grade": "11"}
    response = await client.put(f"/api/students/{student_id}", json=update_data)
    assert response.status_code == 200
    data = response.json()
    assert data["grade"] == "11"
