from __future__ import annotations

import pytest
from httpx import ASGITransport, AsyncClient

from src.main import app
from src.services import core


pytestmark = pytest.mark.anyio


@pytest.fixture(scope="module")
def anyio_backend() -> str:
    return "asyncio"


async def auth_headers(client: AsyncClient, email: str = "admin@demo.school", password: str = "Admin123") -> dict[str, str]:
    response = await client.post("/api/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200
    token = response.json()["data"]["token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
async def client() -> AsyncClient:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as async_client:
        yield async_client


async def test_health(client: AsyncClient) -> None:
    response = await client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["data"]["status"] == "ok"


async def test_auth_login_me_and_rbac(client: AsyncClient) -> None:
    headers = await auth_headers(client)
    me = await client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["data"]["role"] == "ADMIN"

    teacher_headers = await auth_headers(client, "teacher@demo.school", "Teacher123")
    denied = await client.get("/api/teachers", headers=teacher_headers)
    assert denied.status_code == 403


async def test_students_crud_and_404(client: AsyncClient) -> None:
    headers = await auth_headers(client)
    list_response = await client.get("/api/students", headers=headers)
    assert list_response.status_code == 200
    assert isinstance(list_response.json()["data"]["items"], list)

    payload = {
        "fullName": "Test Student",
        "email": "test.student@example.com",
        "phone": "9011111111",
        "admissionNumber": "ADM-T-1",
        "rollNumber": "31",
        "classId": "class_grade8",
        "sectionId": "section_grade8_a",
        "parentIds": [],
    }
    created = await client.post("/api/students", json=payload, headers=headers)
    assert created.status_code == 200
    student = created.json()["data"]
    assert student["user"]["fullName"] == "Test Student"

    updated = await client.put(f"/api/students/{student['id']}", json={"fullName": "Renamed Student"}, headers=headers)
    assert updated.status_code == 200
    assert updated.json()["data"]["user"]["fullName"] == "Renamed Student"

    missing = await client.get("/api/students/student_missing", headers=headers)
    assert missing.status_code == 404


async def test_academic_settings_and_reports(client: AsyncClient) -> None:
    headers = await auth_headers(client)
    classes = await client.get("/api/classes", headers=headers)
    assert classes.status_code == 200
    assert isinstance(classes.json()["data"], list)

    rules = await client.put("/api/settings/attendance-rules", json={"lowAttendanceThreshold": 70}, headers=headers)
    assert rules.status_code == 200
    assert rules.json()["data"]["lowAttendanceThreshold"] == 70

    report = await client.post("/api/reports/attendance", json={"reportType": "attendance"}, headers=headers)
    assert report.status_code == 200
    assert report.json()["data"]["summary"]["students"] >= 1


async def test_attendance_and_leaves(client: AsyncClient) -> None:
    headers = await auth_headers(client)
    student_id = next(iter(core._store.students))
    teacher_id = next(iter(core._store.teachers))
    subject_id = next(iter(core._store.subjects))

    session_payload = {
        "date": "2026-08-01",
        "classId": "class_grade8",
        "sectionId": "section_grade8_a",
        "subjectId": subject_id,
        "teacherId": teacher_id,
    }
    created = await client.post("/api/attendance/sessions", json=session_payload, headers=headers)
    assert created.status_code == 200
    session = created.json()["data"]

    submitted = await client.post(
        f"/api/attendance/sessions/{session['id']}/submit",
        json={"records": [{"studentId": student_id, "status": "PRESENT", "remarks": "On time"}]},
        headers=headers,
    )
    assert submitted.status_code == 200
    assert submitted.json()["data"]["status"] == "SUBMITTED"

    missing = await client.get("/api/attendance/sessions/bad-id", headers=headers)
    assert missing.status_code == 404

    leave_payload = {"type": "STUDENT", "studentId": student_id, "startDate": "2026-08-02", "endDate": "2026-08-02", "reason": "Medical"}
    leave = await client.post("/api/leaves/student", json=leave_payload, headers=headers)
    assert leave.status_code == 200
    leave_id = leave.json()["data"]["id"]
    approved = await client.post(f"/api/leaves/{leave_id}/approve", json={"comment": "Approved"}, headers=headers)
    assert approved.status_code == 200
    assert approved.json()["data"]["status"] == "APPROVED"
