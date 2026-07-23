"""API tests for Student Attendance Tracking System."""
from datetime import date, timedelta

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
        base_url="http://test",
    ) as ac:
        yield ac


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health check endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"


@pytest.mark.anyio
async def test_login_success(client: AsyncClient):
    """Test successful login with valid credentials."""
    response = await client.post(
        "/api/auth/login",
        json={"email": "admin@school.com", "password": "admin123"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["user"]["email"] == "admin@school.com"
    assert data["token"] is not None


@pytest.mark.anyio
async def test_login_failure(client: AsyncClient):
    """Test login failure with invalid credentials."""
    response = await client.post(
        "/api/auth/login",
        json={"email": "admin@school.com", "password": "wrongpassword"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is False


@pytest.mark.anyio
async def test_list_classes(client: AsyncClient):
    """Test listing classes returns a list."""
    response = await client.get("/api/classes")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_get_class_details(client: AsyncClient):
    """Test getting class details."""
    # First get list of classes
    response = await client.get("/api/classes")
    classes = response.json()
    class_id = classes[0]["id"]
    
    # Get class details
    response = await client.get(f"/api/classes/{class_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == class_id
    assert "students" in data
    assert "teachers" in data


@pytest.mark.anyio
async def test_get_class_not_found(client: AsyncClient):
    """Test getting non-existent class returns 404."""
    response = await client.get("/api/classes/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_class(client: AsyncClient):
    """Test creating a new class."""
    response = await client.post(
        "/api/classes",
        json={
            "name": "Test Class",
            "grade": "11",
            "section": "C",
            "academic_year": "2024-2025",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Class"
    assert data["grade"] == "11"
    assert data["id"] is not None


@pytest.mark.anyio
async def test_list_students(client: AsyncClient):
    """Test listing students with pagination."""
    response = await client.get("/api/students")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "page" in data
    assert isinstance(data["items"], list)


@pytest.mark.anyio
async def test_create_student(client: AsyncClient):
    """Test creating a new student."""
    # Get a class first
    response = await client.get("/api/classes")
    classes = response.json()
    class_id = classes[0]["id"]
    
    response = await client.post(
        "/api/students",
        json={
            "student_id": "TEST001",
            "first_name": "Test",
            "last_name": "Student",
            "email": "test.student@student.school.com",
            "class_id": class_id,
            "parent_phone": "555-9999",
            "parent_email": "parent.test@email.com",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["student_id"] == "TEST001"
    assert data["first_name"] == "Test"


@pytest.mark.anyio
async def test_get_student_not_found(client: AsyncClient):
    """Test getting non-existent student returns 404."""
    response = await client.get("/api/students/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_teachers(client: AsyncClient):
    """Test listing teachers."""
    response = await client.get("/api/users/teachers")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    for teacher in data:
        assert teacher["role"] == "teacher"


@pytest.mark.anyio
async def test_get_daily_attendance(client: AsyncClient):
    """Test getting daily attendance for a class."""
    # Get a class first
    response = await client.get("/api/classes")
    classes = response.json()
    class_id = classes[0]["id"]
    
    # Get attendance for yesterday (should have seeded data)
    yesterday = (date.today() - timedelta(days=1)).isoformat()
    response = await client.get(f"/api/attendance/{class_id}/{yesterday}")
    assert response.status_code == 200
    data = response.json()
    assert data["class_id"] == class_id
    assert "total_students" in data
    assert "present" in data
    assert "records" in data


@pytest.mark.anyio
async def test_submit_attendance(client: AsyncClient):
    """Test submitting attendance records."""
    # Get a class and its students
    response = await client.get("/api/classes")
    classes = response.json()
    class_id = classes[0]["id"]
    
    response = await client.get(f"/api/classes/{class_id}")
    class_data = response.json()
    students = class_data["students"]
    
    if not students:
        pytest.skip("No students in class")
    
    # Submit attendance for today
    today = date.today().isoformat()
    records = [
        {"student_id": students[0]["id"], "status": "P", "notes": None}
    ]
    
    response = await client.post(
        "/api/attendance",
        json={
            "class_id": class_id,
            "date": today,
            "records": records,
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True


@pytest.mark.anyio
async def test_submit_attendance_future_date(client: AsyncClient):
    """Test that submitting attendance for future date is blocked."""
    response = await client.get("/api/classes")
    classes = response.json()
    class_id = classes[0]["id"]
    
    response = await client.get(f"/api/classes/{class_id}")
    class_data = response.json()
    students = class_data["students"]
    
    if not students:
        pytest.skip("No students in class")
    
    # Try to submit for future date
    future_date = (date.today() + timedelta(days=1)).isoformat()
    records = [
        {"student_id": students[0]["id"], "status": "P", "notes": None}
    ]
    
    response = await client.post(
        "/api/attendance",
        json={
            "class_id": class_id,
            "date": future_date,
            "records": records,
        },
    )
    assert response.status_code == 400


@pytest.mark.anyio
async def test_get_student_attendance_history(client: AsyncClient):
    """Test getting student attendance history."""
    # Get a student
    response = await client.get("/api/students")
    students = response.json()["items"]
    
    if not students:
        pytest.skip("No students")
    
    student_id = students[0]["id"]
    
    response = await client.get(f"/api/attendance/student/{student_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["student"]["id"] == student_id
    assert "total_days" in data
    assert "attendance_percentage" in data


@pytest.mark.anyio
async def test_class_attendance_report(client: AsyncClient):
    """Test getting class attendance report."""
    response = await client.get("/api/classes")
    classes = response.json()
    class_id = classes[0]["id"]
    
    start_date = (date.today() - timedelta(days=7)).isoformat()
    end_date = date.today().isoformat()
    
    response = await client.get(
        f"/api/attendance/report/class/{class_id}",
        params={"start_date": start_date, "end_date": end_date},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["class_info"]["id"] == class_id
    assert "average_attendance_percentage" in data
    assert "student_summaries" in data


@pytest.mark.anyio
async def test_update_class(client: AsyncClient):
    """Test updating a class."""
    # Create a class first
    response = await client.post(
        "/api/classes",
        json={
            "name": "Update Test Class",
            "grade": "12",
            "section": "A",
            "academic_year": "2024-2025",
        },
    )
    class_id = response.json()["id"]
    
    # Update it
    response = await client.put(
        f"/api/classes/{class_id}",
        json={"name": "Updated Class Name"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Updated Class Name"


@pytest.mark.anyio
async def test_delete_student(client: AsyncClient):
    """Test soft deleting a student."""
    # Create a student first
    response = await client.get("/api/classes")
    classes = response.json()
    class_id = classes[0]["id"]
    
    response = await client.post(
        "/api/students",
        json={
            "student_id": "DELETE001",
            "first_name": "Delete",
            "last_name": "Test",
            "class_id": class_id,
        },
    )
    student_id = response.json()["id"]
    
    # Delete it
    response = await client.delete(f"/api/students/{student_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
