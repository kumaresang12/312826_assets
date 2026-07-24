"""API endpoint tests for Training & Course Management System."""

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac


@pytest.mark.anyio
async def test_health_check(client: AsyncClient):
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "timestamp" in data


@pytest.mark.anyio
async def test_list_courses(client: AsyncClient):
    response = await client.get("/api/courses")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "data" in data
    assert isinstance(data["data"], list)
    assert len(data["data"]) > 0
    assert "meta" in data
    assert data["meta"]["total"] > 0


@pytest.mark.anyio
async def test_get_course_detail(client: AsyncClient):
    # First get list of courses
    list_response = await client.get("/api/courses")
    courses = list_response.json()["data"]
    course_id = courses[0]["id"]
    
    # Get course detail
    response = await client.get(f"/api/courses/{course_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == course_id
    assert "title" in data
    assert "description" in data


@pytest.mark.anyio
async def test_get_course_not_found(client: AsyncClient):
    response = await client.get("/api/courses/nonexistent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_get_course_curriculum(client: AsyncClient):
    # First get list of courses
    list_response = await client.get("/api/courses")
    courses = list_response.json()["data"]
    course_id = courses[0]["id"]
    
    # Get curriculum
    response = await client.get(f"/api/courses/{course_id}/curriculum")
    assert response.status_code == 200
    data = response.json()
    assert "modules" in data
    assert isinstance(data["modules"], list)


@pytest.mark.anyio
async def test_list_departments(client: AsyncClient):
    response = await client.get("/api/departments")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "id" in data[0]
    assert "name" in data[0]


@pytest.mark.anyio
async def test_list_employees(client: AsyncClient):
    response = await client.get("/api/employees")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "id" in data[0]
    assert "email" in data[0]
    assert "full_name" in data[0]


@pytest.mark.anyio
async def test_dashboard_kpis(client: AsyncClient):
    response = await client.get("/api/dashboard/kpis")
    assert response.status_code == 200
    data = response.json()
    assert "total_courses" in data
    assert "enrolled_employees" in data
    assert "completed_this_month" in data
    assert "overdue_trainings" in data


@pytest.mark.anyio
async def test_dashboard_activity(client: AsyncClient):
    response = await client.get("/api/dashboard/activity")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_dashboard_completion_by_dept(client: AsyncClient):
    response = await client.get("/api/dashboard/completion-by-dept")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    if len(data) > 0:
        assert "department_name" in data[0]
        assert "completion_rate" in data[0]


@pytest.mark.anyio
async def test_list_categories(client: AsyncClient):
    response = await client.get("/api/settings/categories")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "id" in data[0]
    assert "name" in data[0]
    assert "color" in data[0]


@pytest.mark.anyio
async def test_create_category(client: AsyncClient):
    response = await client.post(
        "/api/settings/categories",
        json={"name": "Test Category", "color": "#FF5733"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Test Category"
    assert data["color"] == "#FF5733"
    assert "id" in data


@pytest.mark.anyio
async def test_list_instructors(client: AsyncClient):
    response = await client.get("/api/settings/instructors")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "id" in data[0]
    assert "name" in data[0]
    assert "email" in data[0]


@pytest.mark.anyio
async def test_get_reminder_settings(client: AsyncClient):
    response = await client.get("/api/settings/reminders")
    assert response.status_code == 200
    data = response.json()
    assert "enabled" in data
    assert "first_reminder_days" in data
    assert "second_reminder_days" in data


@pytest.mark.anyio
async def test_get_mandatory_courses(client: AsyncClient):
    response = await client.get("/api/settings/mandatory-courses")
    assert response.status_code == 200
    data = response.json()
    assert "by_role" in data
    assert "by_department" in data


@pytest.mark.anyio
async def test_list_certifications(client: AsyncClient):
    response = await client.get("/api/certifications")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "data" in data
    assert isinstance(data["data"], list)


@pytest.mark.anyio
async def test_list_assignments(client: AsyncClient):
    response = await client.get("/api/assignments")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "data" in data
    assert isinstance(data["data"], list)


@pytest.mark.anyio
async def test_my_learning(client: AsyncClient):
    response = await client.get("/api/my-learning")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "data" in data


@pytest.mark.anyio
async def test_auth_me(client: AsyncClient):
    response = await client.get("/api/auth/me")
    assert response.status_code == 200
    data = response.json()
    assert "id" in data
    assert "email" in data
    assert "role" in data


@pytest.mark.anyio
async def test_login(client: AsyncClient):
    response = await client.post(
        "/api/auth/login",
        json={"email": "john.doe@company.com", "password": "test123", "role": "employee"}
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "user" in data
    assert data["user"]["email"] == "john.doe@company.com"


@pytest.mark.anyio
async def test_login_invalid_email(client: AsyncClient):
    response = await client.post(
        "/api/auth/login",
        json={"email": "nonexistent@company.com", "password": "test123", "role": "employee"}
    )
    assert response.status_code == 401


@pytest.mark.anyio
async def test_course_filters(client: AsyncClient):
    # Test search filter
    response = await client.get("/api/courses?search=safety")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    
    # Test difficulty filter
    response = await client.get("/api/courses?difficulty=beginner")
    assert response.status_code == 200
    
    # Test pagination
    response = await client.get("/api/courses?page=1&per_page=3")
    assert response.status_code == 200
    data = response.json()
    assert len(data["data"]) <= 3


@pytest.mark.anyio
async def test_enroll_in_course(client: AsyncClient):
    # First login
    await client.post(
        "/api/auth/login",
        json={"email": "john.doe@company.com", "password": "test123", "role": "employee"}
    )
    
    # Get a course that user is not enrolled in
    courses_response = await client.get("/api/courses")
    courses = courses_response.json()["data"]
    
    # Find a course that is not already enrolled
    course_to_enroll = None
    for c in courses:
        if not c["is_enrolled"]:
            course_to_enroll = c
            break
    
    if course_to_enroll:
        # Enroll
        response = await client.post(f"/api/courses/{course_to_enroll['id']}/enroll")
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        
        # Verify enrollment
        course_detail = await client.get(f"/api/courses/{course_to_enroll['id']}")
        assert course_detail.json()["is_enrolled"] is True


@pytest.mark.anyio
async def test_update_course_status(client: AsyncClient):
    # Get a course
    courses_response = await client.get("/api/courses")
    course_id = courses_response.json()["data"][0]["id"]
    
    # Update status
    response = await client.put(
        f"/api/courses/{course_id}/status",
        json={"status": "archived"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "archived"
    
    # Revert status
    await client.put(
        f"/api/courses/{course_id}/status",
        json={"status": "active"}
    )
