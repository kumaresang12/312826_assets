"""API tests for the Student Attendance Tracking System."""

import pytest
from httpx import AsyncClient, ASGITransport
from src.main import app
from src.store import DB, _seed


@pytest.fixture(autouse=True)
def reset_db():
    """Reset database before each test."""
    DB.clear()
    DB.update({
        "users": {},
        "students": {},
        "teachers": {},
        "classes": {},
        "subjects": {},
        "attendance": {},
        "attendance_drafts": {},
        "attendance_audit": [],
        "timetables": {},
        "holidays": {},
        "leaves": {},
        "notifications": {},
        "settings": {},
        "sessions": {},
        "password_reset_tokens": {},
    })
    _seed()
    yield


@pytest.fixture
def transport():
    """Create ASGI transport."""
    return ASGITransport(app=app)


@pytest.fixture
async def client(transport):
    """Create async HTTP client."""
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.fixture
async def admin_token(client):
    """Get admin auth token."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@school.com",
        "password": "admin123"
    })
    assert response.status_code == 200
    return response.json()["token"]


@pytest.fixture
async def teacher_token(client):
    """Get teacher auth token."""
    response = await client.post("/api/auth/login", json={
        "email": "teacher@school.com",
        "password": "teacher123"
    })
    assert response.status_code == 200
    return response.json()["token"]


@pytest.fixture
async def student_token(client):
    """Get student auth token."""
    response = await client.post("/api/auth/login", json={
        "email": "student@school.com",
        "password": "student123"
    })
    assert response.status_code == 200
    return response.json()["token"]


# Health Check Tests
@pytest.mark.asyncio
async def test_health_check(client):
    """Test health endpoint."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"


# Auth Tests
@pytest.mark.asyncio
async def test_login_success(client):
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


@pytest.mark.asyncio
async def test_login_invalid_credentials(client):
    """Test login with invalid credentials."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@school.com",
        "password": "wrongpassword"
    })
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_logout(client, admin_token):
    """Test logout."""
    response = await client.post(
        "/api/auth/logout",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200


# User Tests
@pytest.mark.asyncio
async def test_get_current_user(client, admin_token):
    """Test get current user profile."""
    response = await client.get(
        "/api/users/me",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "admin@school.com"


@pytest.mark.asyncio
async def test_list_users_admin(client, admin_token):
    """Test list users as admin."""
    response = await client.get(
        "/api/users",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.asyncio
async def test_list_users_unauthorized(client, teacher_token):
    """Test list users as non-admin."""
    response = await client.get(
        "/api/users",
        headers={"Authorization": f"Bearer {teacher_token}"}
    )
    assert response.status_code == 403


# Student Tests
@pytest.mark.asyncio
async def test_list_students(client, admin_token):
    """Test list students."""
    response = await client.get(
        "/api/students",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.asyncio
async def test_create_student(client, admin_token):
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
            "admission_number": "STU2024999",
            "class_id": class_id,
            "section": "A",
            "date_of_birth": "2008-01-01",
            "gender": "male",
            "parent_name": "Test Parent",
            "parent_email": "testparent@example.com",
            "parent_phone": "+1-555-0999",
            "address": "123 Test Street"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "New Student"
    assert data["admission_number"] == "STU2024999"


@pytest.mark.asyncio
async def test_get_student(client, admin_token):
    """Test get single student."""
    # Get students list
    list_response = await client.get(
        "/api/students",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    student_id = list_response.json()[0]["id"]
    
    response = await client.get(
        f"/api/students/{student_id}",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200


@pytest.mark.asyncio
async def test_get_student_not_found(client, admin_token):
    """Test get non-existent student."""
    response = await client.get(
        "/api/students/nonexistent-id",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 404


# Teacher Tests
@pytest.mark.asyncio
async def test_list_teachers(client, admin_token):
    """Test list teachers."""
    response = await client.get(
        "/api/teachers",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.asyncio
async def test_create_teacher(client, admin_token):
    """Test create teacher."""
    response = await client.post(
        "/api/teachers",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "name": "New Teacher",
            "email": "newteacher@school.com",
            "phone": "+1-555-0555",
            "department": "Science",
            "assigned_classes": [],
            "assigned_subjects": []
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "New Teacher"


@pytest.mark.asyncio
async def test_get_teacher_not_found(client, admin_token):
    """Test get non-existent teacher."""
    response = await client.get(
        "/api/teachers/nonexistent-id",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 404


# Class Tests
@pytest.mark.asyncio
async def test_list_classes(client, admin_token):
    """Test list classes."""
    response = await client.get(
        "/api/classes",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.asyncio
async def test_create_class(client, admin_token):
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
@pytest.mark.asyncio
async def test_list_subjects(client, admin_token):
    """Test list subjects."""
    response = await client.get(
        "/api/subjects",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.asyncio
async def test_create_subject(client, admin_token):
    """Test create subject."""
    response = await client.post(
        "/api/subjects",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "name": "Geography",
            "code": "GEO101",
            "assigned_classes": [],
            "weekly_periods": 4
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Geography"


# Attendance Tests
@pytest.mark.asyncio
async def test_list_attendance(client, admin_token):
    """Test list attendance records."""
    response = await client.get(
        "/api/attendance",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.asyncio
async def test_get_attendance_history(client, admin_token):
    """Test get attendance history."""
    response = await client.get(
        "/api/attendance/history",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200


# Holiday Tests
@pytest.mark.asyncio
async def test_list_holidays(client, admin_token):
    """Test list holidays."""
    response = await client.get(
        "/api/holidays",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.asyncio
async def test_create_holiday(client, admin_token):
    """Test create holiday."""
    response = await client.post(
        "/api/holidays",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "name": "Test Holiday",
            "type": "school",
            "start_date": "2025-06-01",
            "end_date": "2025-06-01"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Test Holiday"


# Leave Tests
@pytest.mark.asyncio
async def test_list_leaves(client, admin_token):
    """Test list leave applications."""
    response = await client.get(
        "/api/leaves",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


# Notification Tests
@pytest.mark.asyncio
async def test_list_notifications(client, admin_token):
    """Test list notifications."""
    response = await client.get(
        "/api/notifications",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


# Settings Tests
@pytest.mark.asyncio
async def test_get_settings(client, admin_token):
    """Test get settings."""
    response = await client.get(
        "/api/settings",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert "school_name" in data


@pytest.mark.asyncio
async def test_update_settings(client, admin_token):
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
@pytest.mark.asyncio
async def test_list_timetables(client, admin_token):
    """Test list timetables."""
    response = await client.get(
        "/api/timetables",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


# Report Tests
@pytest.mark.asyncio
async def test_teacher_submission_report(client, admin_token):
    """Test teacher submission report."""
    response = await client.get(
        "/api/reports/teacher-submission",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.asyncio
async def test_consecutive_absence_report(client, admin_token):
    """Test consecutive absence report."""
    response = await client.get(
        "/api/reports/consecutive-absences",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
