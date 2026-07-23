import pytest
from httpx import AsyncClient, ASGITransport
from src.main import app
from src.store import seed_data, store
from src.auth import create_access_token


@pytest.fixture(autouse=True)
def reset_store():
    """Reset the store before each test."""
    seed_data()
    yield


@pytest.fixture
def admin_token():
    """Create an admin token for testing."""
    admin_user = None
    for user in store["users"].values():
        if user["role"] == "ADMIN":
            admin_user = user
            break
    
    if admin_user:
        return create_access_token(data={"sub": admin_user["id"], "email": admin_user["email"], "role": admin_user["role"]})
    return None


@pytest.fixture
def teacher_token():
    """Create a teacher token for testing."""
    teacher_user = None
    for user in store["users"].values():
        if user["role"] == "TEACHER":
            teacher_user = user
            break
    
    if teacher_user:
        return create_access_token(data={"sub": teacher_user["id"], "email": teacher_user["email"], "role": teacher_user["role"]})
    return None


@pytest.fixture
def student_token():
    """Create a student token for testing."""
    student_user = None
    for user in store["users"].values():
        if user["role"] == "STUDENT":
            student_user = user
            break
    
    if student_user:
        return create_access_token(data={"sub": student_user["id"], "email": student_user["email"], "role": student_user["role"]})
    return None


# Health Check
@pytest.mark.asyncio
async def test_health_check():
    """Test health check endpoint."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"


# Auth Tests
@pytest.mark.asyncio
async def test_login_success():
    """Test successful login."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/api/v1/auth/login", json={
            "email": "admin@school.com",
            "password": "admin123"
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert "user" in data


@pytest.mark.asyncio
async def test_login_invalid_credentials():
    """Test login with invalid credentials."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/api/v1/auth/login", json={
            "email": "admin@school.com",
            "password": "wrongpassword"
        })
        assert response.status_code == 401


@pytest.mark.asyncio
async def test_get_me(admin_token):
    """Test get current user endpoint."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == "admin@school.com"
        assert data["role"] == "ADMIN"


# Student Tests
@pytest.mark.asyncio
async def test_list_students(admin_token):
    """Test list students endpoint."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/students/", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        assert "total" in data
        assert len(data["items"]) > 0


@pytest.mark.asyncio
async def test_get_student(admin_token):
    """Test get single student."""
    student_id = list(store["students"].keys())[0]
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(f"/api/v1/students/{student_id}", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == student_id


@pytest.mark.asyncio
async def test_get_student_not_found(admin_token):
    """Test get student with invalid ID."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/students/invalid-id", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 404


@pytest.mark.asyncio
async def test_create_student(admin_token):
    """Test create student endpoint."""
    class_id = list(store["classes"].keys())[0]
    section_id = list(store["sections"].keys())[0]
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/api/v1/students/", 
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "admission_number": "ADM-TEST-001",
                "roll_number": "99",
                "first_name": "Test",
                "last_name": "Student",
                "gender": "MALE",
                "date_of_birth": "2010-05-15",
                "class_id": class_id,
                "section_id": section_id,
                "father_name": "Test Father",
                "mother_name": "Test Mother",
                "parent_contact": "9999999999",
                "parent_email": "test@parent.com",
                "address": "123 Test Street",
                "city": "Test City",
                "state": "Test State",
                "pincode": "123456",
                "academic_year": "2024-25",
                "admission_date": "2024-04-01"
            }
        )
        assert response.status_code == 201
        data = response.json()
        assert data["first_name"] == "Test"
        assert data["last_name"] == "Student"


# Teacher Tests
@pytest.mark.asyncio
async def test_list_teachers(admin_token):
    """Test list teachers endpoint."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/teachers/", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        assert len(data["items"]) > 0


# Class Tests
@pytest.mark.asyncio
async def test_list_classes(admin_token):
    """Test list classes endpoint."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/classes/", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0


# Section Tests
@pytest.mark.asyncio
async def test_list_sections(admin_token):
    """Test list sections endpoint."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/sections/", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0


# Subject Tests
@pytest.mark.asyncio
async def test_list_subjects(admin_token):
    """Test list subjects endpoint."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/subjects/", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0


# Holiday Tests
@pytest.mark.asyncio
async def test_list_holidays(admin_token):
    """Test list holidays endpoint."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/holidays/", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0


# Leave Tests
@pytest.mark.asyncio
async def test_list_leaves(admin_token):
    """Test list leaves endpoint."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/leaves/", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


# Timetable Tests
@pytest.mark.asyncio
async def test_list_timetables(admin_token):
    """Test list timetables endpoint."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/timetables/", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


# Dashboard Tests
@pytest.mark.asyncio
async def test_admin_dashboard(admin_token):
    """Test admin dashboard endpoint."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/dashboard/admin", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert "total_students" in data
        assert "total_teachers" in data


# Search Tests
@pytest.mark.asyncio
async def test_global_search(admin_token):
    """Test global search endpoint."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/search/?q=student", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


# Settings Tests
@pytest.mark.asyncio
async def test_school_settings(admin_token):
    """Test get school settings endpoint."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/settings/school", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert "school_name" in data


# Notification Tests
@pytest.mark.asyncio
async def test_notifications(admin_token):
    """Test list notifications endpoint."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/notifications/", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


# Attendance Tests
@pytest.mark.asyncio
async def test_attendance_pending(admin_token):
    """Test get pending attendance endpoint."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/attendance/pending", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


# Calendar Tests
@pytest.mark.asyncio
async def test_calendar_events(admin_token):
    """Test list calendar events endpoint."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/calendar/events", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


# Unauthorized Access Test
@pytest.mark.asyncio
async def test_unauthorized_access():
    """Test that endpoints require authentication."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/students/")
        # HTTPBearer returns 403 when no credentials
        assert response.status_code == 403
