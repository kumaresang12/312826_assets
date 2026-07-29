"""API tests for Student Attendance Tracker."""

import pytest
from datetime import date, timedelta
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


@pytest.mark.anyio
async def test_list_students(client: AsyncClient):
    """Test listing all students."""
    response = await client.get("/api/v1/students")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert isinstance(data["data"], list)
    # Should have seeded students
    assert len(data["data"]) >= 5


@pytest.mark.anyio
async def test_create_student(client: AsyncClient):
    """Test creating a new student."""
    new_student = {
        "firstName": "Test",
        "lastName": "Student",
        "email": "test@school.edu",
        "studentId": "TEST001"
    }
    # Use snake_case as per Pydantic model
    new_student_snake = {
        "first_name": "Test",
        "last_name": "Student",
        "email": "test@school.edu",
        "student_id": "TEST001"
    }
    response = await client.post("/api/v1/students", json=new_student_snake)
    assert response.status_code == 201
    data = response.json()
    assert data["success"] is True
    assert data["data"]["first_name"] == "Test"
    assert data["data"]["last_name"] == "Student"
    assert data["data"]["student_id"] == "TEST001"


@pytest.mark.anyio
async def test_create_student_duplicate_id(client: AsyncClient):
    """Test creating a student with duplicate ID returns 409."""
    # STU001 is seeded
    duplicate = {
        "first_name": "Another",
        "last_name": "Student",
        "student_id": "STU001"
    }
    response = await client.post("/api/v1/students", json=duplicate)
    assert response.status_code == 409
    data = response.json()
    assert data["success"] is False
    assert data["error"]["code"] == "CONFLICT"


@pytest.mark.anyio
async def test_get_student_not_found(client: AsyncClient):
    """Test getting a non-existent student returns 404."""
    response = await client.get("/api/v1/students/non-existent-uuid")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_update_student(client: AsyncClient):
    """Test updating a student."""
    # First get students to get a valid ID
    list_response = await client.get("/api/v1/students")
    students = list_response.json()["data"]
    student_id = students[0]["id"]
    
    update_data = {
        "first_name": "UpdatedFirst",
        "last_name": "UpdatedLast"
    }
    response = await client.put(f"/api/v1/students/{student_id}", json=update_data)
    assert response.status_code == 200
    data = response.json()
    assert data["data"]["first_name"] == "UpdatedFirst"
    assert data["data"]["last_name"] == "UpdatedLast"


@pytest.mark.anyio
async def test_delete_student(client: AsyncClient):
    """Test soft deleting a student."""
    # Create a student to delete
    new_student = {
        "first_name": "ToDelete",
        "last_name": "Student",
        "student_id": "DELETE001"
    }
    create_response = await client.post("/api/v1/students", json=new_student)
    student_id = create_response.json()["data"]["id"]
    
    # Delete the student
    response = await client.delete(f"/api/v1/students/{student_id}")
    assert response.status_code == 204


@pytest.mark.anyio
async def test_get_attendance_by_date(client: AsyncClient):
    """Test getting attendance for a specific date."""
    today = date.today().isoformat()
    response = await client.get(f"/api/v1/attendance?date={today}")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert isinstance(data["data"], list)


@pytest.mark.anyio
async def test_create_attendance(client: AsyncClient):
    """Test creating an attendance record."""
    # Get a student ID
    list_response = await client.get("/api/v1/students")
    students = list_response.json()["data"]
    student_uuid = students[0]["id"]
    
    attendance_data = {
        "student_id": student_uuid,
        "date": date.today().isoformat(),
        "status": "PRESENT"
    }
    response = await client.post("/api/v1/attendance", json=attendance_data)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["data"]["status"] == "PRESENT"


@pytest.mark.anyio
async def test_bulk_attendance(client: AsyncClient):
    """Test bulk updating attendance."""
    # Get student IDs
    list_response = await client.get("/api/v1/students")
    students = list_response.json()["data"]
    
    bulk_data = {
        "date": date.today().isoformat(),
        "records": [
            {"student_id": students[0]["id"], "status": "PRESENT"},
            {"student_id": students[1]["id"], "status": "ABSENT"}
        ]
    }
    response = await client.post("/api/v1/attendance/bulk", json=bulk_data)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert len(data["data"]) == 2


@pytest.mark.anyio
async def test_cannot_mark_future_attendance(client: AsyncClient):
    """Test that future dates cannot be marked."""
    list_response = await client.get("/api/v1/students")
    students = list_response.json()["data"]
    student_uuid = students[0]["id"]
    
    future_date = (date.today() + timedelta(days=1)).isoformat()
    attendance_data = {
        "student_id": student_uuid,
        "date": future_date,
        "status": "PRESENT"
    }
    response = await client.post("/api/v1/attendance", json=attendance_data)
    assert response.status_code == 400
    data = response.json()
    assert data["success"] is False


@pytest.mark.anyio
async def test_get_student_attendance_history(client: AsyncClient):
    """Test getting attendance history for a student."""
    # Get a student ID
    list_response = await client.get("/api/v1/students")
    students = list_response.json()["data"]
    student_uuid = students[0]["id"]
    
    response = await client.get(f"/api/v1/attendance/student/{student_uuid}")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert isinstance(data["data"], list)
