"""API tests for Student Attendance Tracking System."""

import pytest
from httpx import AsyncClient, ASGITransport
from src.main import app
from src.services.core import DB, _seed


@pytest.fixture(autouse=True)
def reset_db():
    """Reset database before each test."""
    # Clear all collections
    for key in DB:
        if isinstance(DB[key], dict):
            DB[key].clear()
        elif isinstance(DB[key], list):
            DB[key].clear()
    # Re-seed
    _seed()


@pytest.fixture
async def client():
    """Create async HTTP client."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.fixture
async def admin_token(client: AsyncClient):
    """Get admin auth token."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@school.com",
        "password": "admin123"
    })
    assert response.status_code == 200
    return response.json()["token"]


@pytest.fixture
async def teacher_token(client: AsyncClient):
    """Get teacher auth token."""
    response = await client.post("/api/auth/login", json={
        "email": "teacher@school.com",
        "password": "teacher123"
    })
    assert response.status_code == 200
    return response.json()["token"]


@pytest.fixture
async def student_token(client: AsyncClient):
    """Get student auth token."""
    response = await client.post("/api/auth/login", json={
        "email": "student@school.com",
        "password": "student123"
    })
    assert response.status_code == 200
    return response.json()["token"]


# Health Check Tests
@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    """Test health check endpoint."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"


# Auth Tests
@pytest.mark.anyio
async def test_login_success(client: AsyncClient):
    """Test successful login."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@school.com",
        "password": "admin123"
    })
    assert response.status_code == 200
    data = response.json()
    assert "token" in data
    assert data["user"]["email"] == "admin@school.com"
    assert data["role"] == "admin"


@pytest.mark.anyio
async def test_login_invalid_credentials(client: AsyncClient):
    """Test login with invalid credentials."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@school.com",
        "password": "wrongpassword"
    })
    assert response.status_code == 401


@pytest.mark.anyio
async def test_logout(client: AsyncClient, admin_token: str):
    """Test logout."""
    response = await client.post(
        "/api/auth/logout",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200


# User Tests
@pytest.mark.anyio
async def test_get_current_user(client: AsyncClient, admin_token: str):
    """Test get current user profile."""
    response = await client.get(
        "/api/users/me",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "admin@school.com"


@pytest.mark.anyio
async def test_list_users_admin(client: AsyncClient, admin_token: str):
    """Test list users as admin."""
    response = await client.get(
        "/api/users",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


# Student Tests
@pytest.mark.anyio
async def test_list_students(client: AsyncClient, admin_token: str):
    """Test list students."""
    response = await client.get(
        "/api/students",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data


@pytest.mark.anyio
async def test_create_student(client: AsyncClient, admin_token: str):
    """Test create student."""
    # Get a class ID first
    classes_response = await client.get(
        "/api/classes",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    class_id = classes_response.json()[0]["id"]
    
    response = await client.post(
        "/api/students",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "name": "New Student",
            "admission_number": "STU999",
            "class_id": class_id,
            "section": "A",
            "date_of_birth": "2008-01-15",
            "gender": "male",
            "parent_name": "Parent Name",
            "parent_email": "parent999@email.com",
            "parent_phone": "555-9999"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "New Student"
    assert data["admission_number"] == "STU999"


@pytest.mark.anyio
async def test_get_student_not_found(client: AsyncClient, admin_token: str):
    """Test get student with invalid ID."""
    response = await client.get(
        "/api/students/invalid-id",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 404


# Teacher Tests
@pytest.mark.anyio
async def test_list_teachers(client: AsyncClient, admin_token: str):
    """Test list teachers."""
    response = await client.get(
        "/api/teachers",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert "items" in data


@pytest.mark.anyio
async def test_create_teacher(client: AsyncClient, admin_token: str):
    """Test create teacher."""
    response = await client.post(
        "/api/teachers",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "name": "New Teacher",
            "email": "newteacher@school.com",
            "phone": "555-8888",
            "department": "Science",
            "assigned_classes": [],
            "assigned_subjects": []
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "New Teacher"


# Class Tests
@pytest.mark.anyio
async def test_list_classes(client: AsyncClient, admin_token: str):
    """Test list classes."""
    response = await client.get(
        "/api/classes",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_create_class(client: AsyncClient, admin_token: str):
    """Test create class."""
    response = await client.post(
        "/api/classes",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "name": "Class 11",
            "sections": ["A", "B"],
            "academic_year": "2024-25"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Class 11"


# Subject Tests
@pytest.mark.anyio
async def test_list_subjects(client: AsyncClient, admin_token: str):
    """Test list subjects."""
    response = await client.get(
        "/api/subjects",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_create_subject(client: AsyncClient, admin_token: str):
    """Test create subject."""
    response = await client.post(
        "/api/subjects",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "name": "Physics",
            "code": "PHY101",
            "assigned_classes": [],
            "weekly_periods": 5
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Physics"


# Attendance Tests
@pytest.mark.anyio
async def test_list_attendance(client: AsyncClient, teacher_token: str):
    """Test list attendance records."""
    response = await client.get(
        "/api/attendance",
        headers={"Authorization": f"Bearer {teacher_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


# Holiday Tests
@pytest.mark.anyio
async def test_list_holidays(client: AsyncClient, admin_token: str):
    """Test list holidays."""
    response = await client.get(
        "/api/holidays",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_create_holiday(client: AsyncClient, admin_token: str):
    """Test create holiday."""
    response = await client.post(
        "/api/holidays",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "name": "New Holiday",
            "type": "national",
            "start_date": "2025-05-01",
            "end_date": "2025-05-01"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "New Holiday"


# Leave Tests
@pytest.mark.anyio
async def test_list_leaves(client: AsyncClient, admin_token: str):
    """Test list leaves."""
    response = await client.get(
        "/api/leaves",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


# Notification Tests
@pytest.mark.anyio
async def test_list_notifications(client: AsyncClient, admin_token: str):
    """Test list notifications."""
    response = await client.get(
        "/api/notifications",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


# Settings Tests
@pytest.mark.anyio
async def test_get_settings(client: AsyncClient, admin_token: str):
    """Test get settings."""
    response = await client.get(
        "/api/settings",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert "school_name" in data


@pytest.mark.anyio
async def test_update_settings(client: AsyncClient, admin_token: str):
    """Test update settings."""
    response = await client.put(
        "/api/settings",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "school_name": "Updated School Name"
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert data["school_name"] == "Updated School Name"


# Timetable Tests
@pytest.mark.anyio
async def test_list_timetables(client: AsyncClient, admin_token: str):
    """Test list timetables."""
    response = await client.get(
        "/api/timetables",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


# Report Tests
@pytest.mark.anyio
async def test_consecutive_absences_report(client: AsyncClient, admin_token: str):
    """Test consecutive absences report."""
    response = await client.get(
        "/api/reports/consecutive-absences",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_teacher_submission_report(client: AsyncClient, admin_token: str):
    """Test teacher submission report."""
    response = await client.get(
        "/api/reports/teacher-submission",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
