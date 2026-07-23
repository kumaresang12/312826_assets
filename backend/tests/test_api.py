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


@pytest.fixture
async def auth_headers(client: AsyncClient):
    """Login as teacher and return auth headers."""
    response = await client.post("/api/auth/login", json={
        "email": "jsmith@school.edu",
        "password": "password123"
    })
    assert response.status_code == 200
    token = response.json()["token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
async def admin_headers(client: AsyncClient):
    """Login as admin and return auth headers."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@school.edu",
        "password": "password123"
    })
    assert response.status_code == 200
    token = response.json()["token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health check endpoint returns 200."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "timestamp" in data


@pytest.mark.anyio
async def test_login_success(client: AsyncClient):
    """Test successful login."""
    response = await client.post("/api/auth/login", json={
        "email": "jsmith@school.edu",
        "password": "password123"
    })
    assert response.status_code == 200
    data = response.json()
    assert "token" in data
    assert "user" in data
    assert data["user"]["email"] == "jsmith@school.edu"
    assert data["user"]["role"] == "TEACHER"


@pytest.mark.anyio
async def test_login_invalid_credentials(client: AsyncClient):
    """Test login with invalid credentials."""
    response = await client.post("/api/auth/login", json={
        "email": "nonexistent@school.edu",
        "password": "wrongpassword"
    })
    assert response.status_code == 401


@pytest.mark.anyio
async def test_logout(client: AsyncClient, auth_headers):
    """Test logout endpoint."""
    response = await client.post("/api/auth/logout", headers=auth_headers)
    assert response.status_code == 200


@pytest.mark.anyio
async def test_get_teacher_classes(client: AsyncClient, auth_headers):
    """Test getting assigned classes for a teacher."""
    response = await client.get("/api/teachers/classes", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "id" in data[0]
    assert "name" in data[0]


@pytest.mark.anyio
async def test_get_class_students(client: AsyncClient, auth_headers):
    """Test getting students in a class."""
    # First get the classes
    classes_response = await client.get("/api/teachers/classes", headers=auth_headers)
    classes = classes_response.json()
    assert len(classes) > 0

    class_id = classes[0]["id"]
    response = await client.get(f"/api/classes/{class_id}/students", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_class_not_found(client: AsyncClient, auth_headers):
    """Test getting students for non-existent class."""
    response = await client.get("/api/classes/nonexistent-id/students", headers=auth_headers)
    assert response.status_code == 404


@pytest.mark.anyio
async def test_get_absence_reasons(client: AsyncClient):
    """Test getting absence reasons."""
    response = await client.get("/api/attendance/reasons")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) == 5  # ILLNESS, FAMILY_EMERGENCY, MEDICAL_APPOINTMENT, SCHOOL_ACTIVITY, OTHER
    codes = [r["code"] for r in data]
    assert "ILLNESS" in codes
    assert "OTHER" in codes


@pytest.mark.anyio
async def test_get_class_attendance(client: AsyncClient, auth_headers):
    """Test getting attendance for a class on a date."""
    classes_response = await client.get("/api/teachers/classes", headers=auth_headers)
    classes = classes_response.json()
    class_id = classes[0]["id"]

    today = date.today().isoformat()
    response = await client.get(
        f"/api/classes/{class_id}/attendance/{today}",
        headers=auth_headers
    )
    assert response.status_code == 200
    data = response.json()
    assert "class_info" in data
    assert "date" in data
    assert "entries" in data


@pytest.mark.anyio
async def test_submit_attendance(client: AsyncClient, auth_headers):
    """Test submitting attendance."""
    # Get classes and students
    classes_response = await client.get("/api/teachers/classes", headers=auth_headers)
    classes = classes_response.json()
    class_id = classes[0]["id"]

    students_response = await client.get(
        f"/api/classes/{class_id}/students",
        headers=auth_headers
    )
    students = students_response.json()

    # Submit attendance
    today = date.today().isoformat()
    records = [
        {"student_id": students[0]["id"], "status": "PRESENT"},
    ]
    if len(students) > 1:
        records.append({
            "student_id": students[1]["id"],
            "status": "ABSENT",
            "reason_code": "ILLNESS"
        })

    response = await client.post("/api/attendance", json={
        "class_id": class_id,
        "date": today,
        "records": records
    }, headers=auth_headers)

    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) == len(records)


@pytest.mark.anyio
async def test_admin_get_all_classes(client: AsyncClient, admin_headers):
    """Test admin getting all classes."""
    response = await client.get("/api/classes", headers=admin_headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_admin_get_all_students(client: AsyncClient, admin_headers):
    """Test admin getting all students."""
    response = await client.get("/api/students", headers=admin_headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_admin_get_attendance_report(client: AsyncClient, admin_headers):
    """Test admin getting attendance report."""
    response = await client.get("/api/admin/reports/attendance", headers=admin_headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_admin_get_statistics(client: AsyncClient, admin_headers):
    """Test admin getting attendance statistics."""
    response = await client.get("/api/admin/reports/statistics", headers=admin_headers)
    assert response.status_code == 200
    data = response.json()
    assert "daily_rate" in data
    assert "total_students" in data
    assert "total_present" in data
    assert "total_absent" in data


@pytest.mark.anyio
async def test_admin_get_notifications(client: AsyncClient, admin_headers):
    """Test admin getting notification logs."""
    response = await client.get("/api/admin/notifications", headers=admin_headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_admin_get_submission_status(client: AsyncClient, admin_headers):
    """Test admin getting submission status."""
    response = await client.get("/api/admin/submissions/status", headers=admin_headers)
    assert response.status_code == 200
    data = response.json()
    assert "date" in data
    assert "classes" in data
    assert "total_classes" in data
    assert "submitted_count" in data
    assert "pending_count" in data


@pytest.mark.anyio
async def test_get_grade_levels(client: AsyncClient, auth_headers):
    """Test getting grade levels."""
    response = await client.get("/api/grade-levels", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_unauthorized_access(client: AsyncClient):
    """Test accessing protected endpoint without auth."""
    response = await client.get("/api/teachers/classes")
    assert response.status_code == 401
