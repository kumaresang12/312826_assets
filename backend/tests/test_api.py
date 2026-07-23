"""API tests for the Student Attendance Tracking System."""

import pytest
from httpx import AsyncClient, ASGITransport
from src.main import app
from src.store import DB, _seed


@pytest.fixture(autouse=True)
def reset_db():
    """Reset the database before each test."""
    # Clear and reseed
    for key in DB:
        if isinstance(DB[key], dict):
            DB[key].clear()
        elif isinstance(DB[key], list):
            DB[key].clear()
    _seed()
    yield


@pytest.fixture
async def client():
    """Create an async test client."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.fixture
async def admin_token(client: AsyncClient) -> str:
    """Get an admin auth token."""
    response = await client.post("/api/auth/login", json={
        "email": "admin@school.com",
        "password": "admin123"
    })
    assert response.status_code == 200
    return response.json()["token"]


@pytest.fixture
async def teacher_token(client: AsyncClient) -> str:
    """Get a teacher auth token."""
    response = await client.post("/api/auth/login", json={
        "email": "teacher@school.com",
        "password": "teacher123"
    })
    assert response.status_code == 200
    return response.json()["token"]


@pytest.fixture
async def student_token(client: AsyncClient) -> str:
    """Get a student auth token."""
    response = await client.post("/api/auth/login", json={
        "email": "student@school.com",
        "password": "student123"
    })
    assert response.status_code == 200
    return response.json()["token"]


class TestHealth:
    """Health endpoint tests."""

    @pytest.mark.asyncio
    async def test_health_check(self, client: AsyncClient):
        response = await client.get("/api/health")
        assert response.status_code == 200
        assert response.json() == {"status": "healthy"}


class TestAuth:
    """Authentication tests."""

    @pytest.mark.asyncio
    async def test_login_success(self, client: AsyncClient):
        response = await client.post("/api/auth/login", json={
            "email": "admin@school.com",
            "password": "admin123"
        })
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert data["role"] == "admin"
        assert data["user"]["email"] == "admin@school.com"

    @pytest.mark.asyncio
    async def test_login_invalid_credentials(self, client: AsyncClient):
        response = await client.post("/api/auth/login", json={
            "email": "admin@school.com",
            "password": "wrongpassword"
        })
        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_logout(self, client: AsyncClient, admin_token: str):
        response = await client.post(
            "/api/auth/logout",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200

    @pytest.mark.asyncio
    async def test_password_reset_request(self, client: AsyncClient):
        response = await client.post("/api/auth/password-reset-request", json={
            "email": "admin@school.com"
        })
        assert response.status_code == 200


class TestUsers:
    """User tests."""

    @pytest.mark.asyncio
    async def test_get_current_user(self, client: AsyncClient, admin_token: str):
        response = await client.get(
            "/api/users/me",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        assert response.json()["email"] == "admin@school.com"

    @pytest.mark.asyncio
    async def test_list_users_admin(self, client: AsyncClient, admin_token: str):
        response = await client.get(
            "/api/users",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        assert len(response.json()) > 0


class TestStudents:
    """Student tests."""

    @pytest.mark.asyncio
    async def test_list_students(self, client: AsyncClient, admin_token: str):
        response = await client.get(
            "/api/students",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        assert "total" in data

    @pytest.mark.asyncio
    async def test_create_student(self, client: AsyncClient, admin_token: str):
        # Get a class ID first
        classes_response = await client.get(
            "/api/classes",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        class_id = classes_response.json()[0]["id"]

        response = await client.post(
            "/api/students",
            json={
                "name": "Test Student",
                "admission_number": "TEST001",
                "class_id": class_id,
                "section": "A",
                "date_of_birth": "2010-01-15",
                "gender": "male",
                "parent_name": "Test Parent",
                "parent_email": "testparent@email.com",
                "parent_phone": "555-9999"
            },
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 201
        data = response.json()
        assert data["name"] == "Test Student"
        assert data["admission_number"] == "TEST001"

    @pytest.mark.asyncio
    async def test_get_student_not_found(self, client: AsyncClient, admin_token: str):
        response = await client.get(
            "/api/students/invalid-id",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 404


class TestTeachers:
    """Teacher tests."""

    @pytest.mark.asyncio
    async def test_list_teachers(self, client: AsyncClient, admin_token: str):
        response = await client.get(
            "/api/teachers",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        assert "items" in response.json()

    @pytest.mark.asyncio
    async def test_create_teacher(self, client: AsyncClient, admin_token: str):
        response = await client.post(
            "/api/teachers",
            json={
                "name": "New Teacher",
                "email": "newteacher@school.com",
                "phone": "555-8888",
                "department": "Science"
            },
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 201
        assert response.json()["name"] == "New Teacher"


class TestClasses:
    """Class tests."""

    @pytest.mark.asyncio
    async def test_list_classes(self, client: AsyncClient, admin_token: str):
        response = await client.get(
            "/api/classes",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        assert len(response.json()) > 0

    @pytest.mark.asyncio
    async def test_create_class(self, client: AsyncClient, admin_token: str):
        response = await client.post(
            "/api/classes",
            json={
                "name": "Class 11",
                "sections": ["A", "B", "C"],
                "academic_year": "2024-25"
            },
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 201
        assert response.json()["name"] == "Class 11"


class TestSubjects:
    """Subject tests."""

    @pytest.mark.asyncio
    async def test_list_subjects(self, client: AsyncClient, admin_token: str):
        response = await client.get(
            "/api/subjects",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        assert len(response.json()) > 0

    @pytest.mark.asyncio
    async def test_create_subject(self, client: AsyncClient, admin_token: str):
        response = await client.post(
            "/api/subjects",
            json={
                "name": "Physics",
                "code": "PHY101",
                "weekly_periods": 4
            },
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 201
        assert response.json()["code"] == "PHY101"


class TestAttendance:
    """Attendance tests."""

    @pytest.mark.asyncio
    async def test_list_attendance(self, client: AsyncClient, teacher_token: str):
        response = await client.get(
            "/api/attendance",
            headers={"Authorization": f"Bearer {teacher_token}"}
        )
        assert response.status_code == 200

    @pytest.mark.asyncio
    async def test_get_attendance_history(self, client: AsyncClient, teacher_token: str):
        response = await client.get(
            "/api/attendance/history",
            headers={"Authorization": f"Bearer {teacher_token}"}
        )
        assert response.status_code == 200


class TestHolidays:
    """Holiday tests."""

    @pytest.mark.asyncio
    async def test_list_holidays(self, client: AsyncClient, admin_token: str):
        response = await client.get(
            "/api/holidays",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200

    @pytest.mark.asyncio
    async def test_create_holiday(self, client: AsyncClient, admin_token: str):
        response = await client.post(
            "/api/holidays",
            json={
                "name": "Test Holiday",
                "type": "school",
                "start_date": "2025-03-15",
                "end_date": "2025-03-15"
            },
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 201
        assert response.json()["name"] == "Test Holiday"


class TestLeaves:
    """Leave tests."""

    @pytest.mark.asyncio
    async def test_list_leaves(self, client: AsyncClient, admin_token: str):
        response = await client.get(
            "/api/leaves",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200

    @pytest.mark.asyncio
    async def test_create_leave(self, client: AsyncClient, student_token: str):
        response = await client.post(
            "/api/leaves",
            json={
                "start_date": "2025-03-20",
                "end_date": "2025-03-21",
                "reason": "Medical appointment",
                "type": "sick"
            },
            headers={"Authorization": f"Bearer {student_token}"}
        )
        assert response.status_code == 201
        assert response.json()["reason"] == "Medical appointment"


class TestTimetables:
    """Timetable tests."""

    @pytest.mark.asyncio
    async def test_list_timetables(self, client: AsyncClient, admin_token: str):
        response = await client.get(
            "/api/timetables",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200


class TestNotifications:
    """Notification tests."""

    @pytest.mark.asyncio
    async def test_list_notifications(self, client: AsyncClient, admin_token: str):
        response = await client.get(
            "/api/notifications",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200

    @pytest.mark.asyncio
    async def test_mark_all_read(self, client: AsyncClient, admin_token: str):
        response = await client.put(
            "/api/notifications/read-all",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200


class TestSettings:
    """Settings tests."""

    @pytest.mark.asyncio
    async def test_get_settings(self, client: AsyncClient, admin_token: str):
        response = await client.get(
            "/api/settings",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        assert "school_name" in response.json()

    @pytest.mark.asyncio
    async def test_update_settings(self, client: AsyncClient, admin_token: str):
        response = await client.put(
            "/api/settings",
            json={"school_name": "Updated School Name"},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        assert response.json()["school_name"] == "Updated School Name"


class TestReports:
    """Report tests."""

    @pytest.mark.asyncio
    async def test_consecutive_absences(self, client: AsyncClient, admin_token: str):
        response = await client.get(
            "/api/reports/consecutive-absences",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200

    @pytest.mark.asyncio
    async def test_teacher_submission(self, client: AsyncClient, admin_token: str):
        response = await client.get(
            "/api/reports/teacher-submission",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
