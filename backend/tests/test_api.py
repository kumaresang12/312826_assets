"""API tests for SRAMS backend."""
import pytest
from httpx import ASGITransport, AsyncClient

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
    """Test health endpoint returns healthy status."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "srams"


@pytest.mark.anyio
async def test_list_students(client: AsyncClient):
    """Test listing students returns a list."""
    response = await client.get("/api/students")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0  # Seed data should exist


@pytest.mark.anyio
async def test_create_student(client: AsyncClient):
    """Test creating a new student."""
    # First get a class and section ID
    classes_resp = await client.get("/api/classes")
    classes = classes_resp.json()
    class_id = classes[0]["id"]

    sections_resp = await client.get("/api/sections", params={"class_id": class_id})
    sections = sections_resp.json()
    section_id = sections[0]["id"] if sections else None

    # If no sections for this class, create one
    if not section_id:
        sec_resp = await client.post(
            "/api/sections", json={"name": "Test", "class_id": class_id}
        )
        section_id = sec_resp.json()["id"]

    student_data = {
        "admission_number": "TEST001",
        "first_name": "Test",
        "last_name": "Student",
        "email": "test.student@school.edu",
        "phone": "+91-9999999999",
        "class_id": class_id,
        "section_id": section_id,
        "guardian_name": "Test Parent",
        "guardian_phone": "+91-8888888888",
    }

    response = await client.post("/api/students", json=student_data)
    assert response.status_code == 201
    data = response.json()
    assert data["admission_number"] == "TEST001"
    assert data["first_name"] == "Test"
    assert "id" in data


@pytest.mark.anyio
async def test_get_student_not_found(client: AsyncClient):
    """Test getting non-existent student returns 404."""
    response = await client.get("/api/students/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_teachers(client: AsyncClient):
    """Test listing teachers returns a list."""
    response = await client.get("/api/teachers")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_create_teacher(client: AsyncClient):
    """Test creating a new teacher."""
    teacher_data = {
        "employee_id": "T999",
        "first_name": "New",
        "last_name": "Teacher",
        "email": "new.teacher@school.edu",
        "phone": "+91-7777777777",
        "department": "Test",
        "subject_ids": [],
    }

    response = await client.post("/api/teachers", json=teacher_data)
    assert response.status_code == 201
    data = response.json()
    assert data["employee_id"] == "T999"
    assert "id" in data


@pytest.mark.anyio
async def test_list_classes(client: AsyncClient):
    """Test listing classes returns a list."""
    response = await client.get("/api/classes")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_create_class(client: AsyncClient):
    """Test creating a new class."""
    class_data = {"name": "Grade 13", "code": "G13"}
    response = await client.post("/api/classes", json=class_data)
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Grade 13"
    assert data["code"] == "G13"


@pytest.mark.anyio
async def test_update_class(client: AsyncClient):
    """Test updating a class."""
    # Create a class first
    class_data = {"name": "Temp Grade", "code": "TMP"}
    create_resp = await client.post("/api/classes", json=class_data)
    class_id = create_resp.json()["id"]

    # Update it
    update_resp = await client.put(
        f"/api/classes/{class_id}", json={"name": "Updated Grade"}
    )
    assert update_resp.status_code == 200
    assert update_resp.json()["name"] == "Updated Grade"


@pytest.mark.anyio
async def test_list_sections(client: AsyncClient):
    """Test listing sections returns a list."""
    response = await client.get("/api/sections")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_create_section(client: AsyncClient):
    """Test creating a section."""
    classes_resp = await client.get("/api/classes")
    class_id = classes_resp.json()[0]["id"]

    section_data = {"name": "Z", "class_id": class_id}
    response = await client.post("/api/sections", json=section_data)
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Z"
    assert data["class_id"] == class_id


@pytest.mark.anyio
async def test_list_subjects(client: AsyncClient):
    """Test listing subjects returns a list."""
    response = await client.get("/api/subjects")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_create_subject(client: AsyncClient):
    """Test creating a new subject."""
    subject_data = {"name": "Computer Science", "code": "CS"}
    response = await client.post("/api/subjects", json=subject_data)
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Computer Science"
    assert data["code"] == "CS"


@pytest.mark.anyio
async def test_list_attendance(client: AsyncClient):
    """Test listing attendance returns a list."""
    response = await client.get("/api/attendance")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_create_attendance(client: AsyncClient):
    """Test creating an attendance record."""
    # Get existing student, class, section, subject, teacher
    students_resp = await client.get("/api/students")
    student = students_resp.json()[0]

    subjects_resp = await client.get("/api/subjects")
    subject_id = subjects_resp.json()[0]["id"]

    teachers_resp = await client.get("/api/teachers")
    teacher_id = teachers_resp.json()[0]["id"]

    attendance_data = {
        "student_id": student["id"],
        "subject_id": subject_id,
        "class_id": student["class_id"],
        "section_id": student["section_id"],
        "date": "2024-01-15",
        "status": "P",
        "remarks": None,
        "marked_by": teacher_id,
    }

    response = await client.post("/api/attendance", json=attendance_data)
    assert response.status_code == 201
    data = response.json()
    assert data["status"] == "P"


@pytest.mark.anyio
async def test_bulk_attendance(client: AsyncClient):
    """Test creating bulk attendance records."""
    # Get existing data
    students_resp = await client.get("/api/students")
    students = students_resp.json()[:2]

    subjects_resp = await client.get("/api/subjects")
    subject_id = subjects_resp.json()[0]["id"]

    teachers_resp = await client.get("/api/teachers")
    teacher_id = teachers_resp.json()[0]["id"]

    records = [
        {
            "student_id": s["id"],
            "subject_id": subject_id,
            "class_id": s["class_id"],
            "section_id": s["section_id"],
            "date": "2024-02-01",
            "status": "P",
            "remarks": None,
            "marked_by": teacher_id,
        }
        for s in students
    ]

    response = await client.post("/api/attendance/bulk", json={"records": records})
    assert response.status_code == 201
    data = response.json()
    assert len(data) == 2


@pytest.mark.anyio
async def test_list_leaves(client: AsyncClient):
    """Test listing leave requests returns a list."""
    response = await client.get("/api/leaves")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_create_leave(client: AsyncClient):
    """Test creating a leave request."""
    students_resp = await client.get("/api/students")
    student_id = students_resp.json()[0]["id"]

    leave_data = {
        "student_id": student_id,
        "leave_type": "sick",
        "start_date": "2024-03-01",
        "end_date": "2024-03-03",
        "reason": "Medical appointment",
    }

    response = await client.post("/api/leaves", json=leave_data)
    assert response.status_code == 201
    data = response.json()
    assert data["status"] == "pending"
    assert data["leave_type"] == "sick"


@pytest.mark.anyio
async def test_update_leave(client: AsyncClient):
    """Test approving a leave request."""
    # Create a leave first
    students_resp = await client.get("/api/students")
    student_id = students_resp.json()[0]["id"]

    leave_data = {
        "student_id": student_id,
        "leave_type": "personal",
        "start_date": "2024-04-01",
        "end_date": "2024-04-02",
        "reason": "Family event",
    }

    create_resp = await client.post("/api/leaves", json=leave_data)
    leave_id = create_resp.json()["id"]

    # Update status to approved
    update_resp = await client.put(
        f"/api/leaves/{leave_id}",
        json={"status": "approved", "reviewer_remarks": "Approved by admin"},
    )
    assert update_resp.status_code == 200
    assert update_resp.json()["status"] == "approved"


@pytest.mark.anyio
async def test_daily_report(client: AsyncClient):
    """Test getting daily attendance report."""
    response = await client.get("/api/reports/daily", params={"report_date": "2024-01-15"})
    assert response.status_code == 200
    data = response.json()
    assert "date" in data
    assert "attendance_percentage" in data


@pytest.mark.anyio
async def test_student_report(client: AsyncClient):
    """Test getting student attendance report."""
    students_resp = await client.get("/api/students")
    student_id = students_resp.json()[0]["id"]

    response = await client.get(f"/api/reports/student/{student_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["student_id"] == student_id
    assert "attendance_percentage" in data


@pytest.mark.anyio
async def test_class_report(client: AsyncClient):
    """Test getting class attendance report."""
    classes_resp = await client.get("/api/classes")
    class_id = classes_resp.json()[0]["id"]

    response = await client.get(f"/api/reports/class/{class_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["class_id"] == class_id
    assert "average_attendance_percentage" in data
