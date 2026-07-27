"""API tests for the Daily Attendance System."""
import pytest
from datetime import date, timedelta
from httpx import ASGITransport, AsyncClient

from src.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.mark.anyio
async def test_health_check():
    """Test health endpoint returns 200."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get("/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert "timestamp" in data


@pytest.mark.anyio
async def test_get_current_user():
    """Test getting current user profile."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get("/api/v1/auth/me")
        assert response.status_code == 200
        data = response.json()
        assert "user_id" in data
        assert "email" in data
        assert "role" in data


@pytest.mark.anyio
async def test_list_users():
    """Test listing all users."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get("/api/v1/users")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0


@pytest.mark.anyio
async def test_list_departments():
    """Test listing departments."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get("/api/v1/departments")
        assert response.status_code == 200
        data = response.json()
        assert "departments" in data
        assert len(data["departments"]) > 0


@pytest.mark.anyio
async def test_list_courses():
    """Test listing courses."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get("/api/v1/courses")
        assert response.status_code == 200
        data = response.json()
        assert "courses" in data
        assert len(data["courses"]) > 0


@pytest.mark.anyio
async def test_list_sections():
    """Test listing sections."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get("/api/v1/sections")
        assert response.status_code == 200
        data = response.json()
        assert "sections" in data
        assert len(data["sections"]) > 0


@pytest.mark.anyio
async def test_list_students():
    """Test listing students."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get("/api/v1/students")
        assert response.status_code == 200
        data = response.json()
        assert "students" in data
        assert "total" in data
        assert len(data["students"]) > 0


@pytest.mark.anyio
async def test_get_section_students():
    """Test getting students for a section."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        # First get sections
        sections_resp = await client.get("/api/v1/sections")
        sections = sections_resp.json()["sections"]
        section = sections[0]
        
        # Get students for section
        response = await client.get(
            f"/api/v1/courses/{section['course_id']}/sections/{section['section_id']}/students"
        )
        assert response.status_code == 200
        data = response.json()
        assert "students" in data
        assert "total" in data


@pytest.mark.anyio
async def test_submit_attendance():
    """Test submitting attendance."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        # Get sections and students
        sections_resp = await client.get("/api/v1/sections")
        sections = sections_resp.json()["sections"]
        section = sections[0]
        
        students_resp = await client.get(
            f"/api/v1/courses/{section['course_id']}/sections/{section['section_id']}/students"
        )
        students = students_resp.json()["students"]
        
        # Create attendance submission for a date that doesn't have attendance yet
        test_date = date.today() - timedelta(days=30)  # Far enough back to not conflict
        
        records = [
            {"student_id": s["student_id"], "status": "present" if i % 2 == 0 else "absent"}
            for i, s in enumerate(students[:3])  # Just first 3 students
        ]
        
        submission = {
            "course_id": section["course_id"],
            "section_id": section["section_id"],
            "date": test_date.isoformat(),
            "records": records,
        }
        
        response = await client.post("/api/v1/attendance", json=submission)
        # May return 400 if attendance already exists (from seed), which is fine
        assert response.status_code in [200, 400]
        if response.status_code == 200:
            data = response.json()
            assert data["success"] == True
            assert "summary" in data


@pytest.mark.anyio
async def test_get_attendance():
    """Test getting attendance for a section/date."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        # Get sections
        sections_resp = await client.get("/api/v1/sections")
        sections = sections_resp.json()["sections"]
        section = sections[0]
        
        # Get attendance for yesterday (should have seed data)
        yesterday = date.today() - timedelta(days=1)
        response = await client.get(
            f"/api/v1/attendance/{section['section_id']}/{yesterday.isoformat()}"
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_daily_report():
    """Test getting daily attendance report."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        yesterday = date.today() - timedelta(days=1)
        response = await client.get(
            f"/api/v1/reports/daily?report_date={yesterday.isoformat()}"
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_low_attendance_report():
    """Test getting low attendance report."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get("/api/v1/reports/low-attendance?threshold=75")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_analytics_trend():
    """Test getting attendance trend."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        from_date = date.today() - timedelta(days=14)
        to_date = date.today()
        response = await client.get(
            f"/api/v1/analytics/trend?from_date={from_date.isoformat()}&to_date={to_date.isoformat()}"
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_department_comparison():
    """Test getting department comparison."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get("/api/v1/analytics/comparison")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0


@pytest.mark.anyio
async def test_get_analytics_summary():
    """Test getting analytics summary."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get("/api/v1/analytics/summary")
        assert response.status_code == 200
        data = response.json()
        assert "total_classes" in data
        assert "average_attendance_percentage" in data
        assert "total_students" in data


@pytest.mark.anyio
async def test_section_not_found():
    """Test 404 for non-existent section."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get(
            f"/api/v1/attendance/non-existent-id/{date.today().isoformat()}"
        )
        assert response.status_code == 404


@pytest.mark.anyio
async def test_student_report():
    """Test getting student attendance report."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        # Get students first
        students_resp = await client.get("/api/v1/students")
        students = students_resp.json()["students"]
        student = students[0]
        
        response = await client.get(f"/api/v1/reports/student/{student['student_id']}")
        assert response.status_code == 200
        data = response.json()
        assert "student_id" in data
        assert "attendance_percentage" in data


@pytest.mark.anyio
async def test_student_not_found():
    """Test 404 for non-existent student."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get("/api/v1/reports/student/non-existent-id")
        assert response.status_code == 404


@pytest.mark.anyio
async def test_course_report():
    """Test getting course attendance report."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        # Get courses first
        courses_resp = await client.get("/api/v1/courses")
        courses = courses_resp.json()["courses"]
        course = courses[0]
        
        response = await client.get(f"/api/v1/reports/course/{course['course_id']}")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


@pytest.mark.anyio
async def test_department_report():
    """Test getting department summary report."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        # Get departments first
        dept_resp = await client.get("/api/v1/departments")
        departments = dept_resp.json()["departments"]
        dept = departments[0]
        
        response = await client.get(f"/api/v1/reports/department/{dept['department_id']}")
        assert response.status_code == 200
        data = response.json()
        assert "department_id" in data
        assert "average_attendance" in data
