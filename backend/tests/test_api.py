import pytest
from httpx import AsyncClient, ASGITransport
from datetime import date, timedelta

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
    """Test health check endpoint."""
    response = await client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "HMS API"


@pytest.mark.anyio
async def test_list_patients(client: AsyncClient):
    """Test listing patients."""
    response = await client.get("/api/patients")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    # Check patient structure
    patient = data[0]
    assert "id" in patient
    assert "mrn" in patient
    assert "first_name" in patient
    assert "last_name" in patient


@pytest.mark.anyio
async def test_search_patients(client: AsyncClient):
    """Test patient search."""
    response = await client.get("/api/patients?search=John")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_patient_not_found(client: AsyncClient):
    """Test getting non-existent patient."""
    response = await client.get("/api/patients/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_create_patient(client: AsyncClient):
    """Test creating a new patient."""
    patient_data = {
        "first_name": "Test",
        "last_name": "Patient",
        "date_of_birth": "1990-01-01",
        "gender": "M",
        "phone_primary": "555-9999"
    }
    response = await client.post("/api/patients", json=patient_data)
    assert response.status_code == 201
    data = response.json()
    assert data["first_name"] == "Test"
    assert data["last_name"] == "Patient"
    assert "id" in data
    assert "mrn" in data


@pytest.mark.anyio
async def test_update_patient(client: AsyncClient):
    """Test updating a patient."""
    # First get a patient
    response = await client.get("/api/patients")
    patients = response.json()
    patient_id = patients[0]["id"]
    
    # Update the patient
    update_data = {"phone_primary": "555-0000"}
    response = await client.patch(f"/api/patients/{patient_id}", json=update_data)
    assert response.status_code == 200
    data = response.json()
    assert data["phone_primary"] == "555-0000"


@pytest.mark.anyio
async def test_list_doctors(client: AsyncClient):
    """Test listing doctors."""
    response = await client.get("/api/doctors")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    # Check doctor structure
    doctor = data[0]
    assert "id" in doctor
    assert "first_name" in doctor
    assert "last_name" in doctor
    assert "department_id" in doctor


@pytest.mark.anyio
async def test_get_doctor_not_found(client: AsyncClient):
    """Test getting non-existent doctor."""
    response = await client.get("/api/doctors/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_departments(client: AsyncClient):
    """Test listing departments."""
    response = await client.get("/api/departments")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    # Check department structure
    dept = data[0]
    assert "id" in dept
    assert "name" in dept
    assert "code" in dept


@pytest.mark.anyio
async def test_get_department_not_found(client: AsyncClient):
    """Test getting non-existent department."""
    response = await client.get("/api/departments/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_appointments(client: AsyncClient):
    """Test listing appointments."""
    response = await client.get("/api/appointments")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_list_appointments_with_filters(client: AsyncClient):
    """Test listing appointments with date filter."""
    today = date.today().isoformat()
    response = await client.get(f"/api/appointments?appointment_date={today}")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_create_appointment(client: AsyncClient):
    """Test creating an appointment."""
    # Get a patient and doctor
    patients_resp = await client.get("/api/patients")
    patients = patients_resp.json()
    patient_id = patients[0]["id"]
    
    doctors_resp = await client.get("/api/doctors")
    doctors = doctors_resp.json()
    doctor = doctors[0]
    
    tomorrow = (date.today() + timedelta(days=2)).isoformat()
    
    appointment_data = {
        "patient_id": patient_id,
        "doctor_id": doctor["id"],
        "department_id": doctor["department_id"],
        "appointment_date": tomorrow,
        "start_time": "14:00",
        "end_time": "14:30",
        "visit_type": "NEW",
        "reason_for_visit": "Test appointment"
    }
    
    response = await client.post("/api/appointments", json=appointment_data)
    assert response.status_code == 201
    data = response.json()
    assert data["patient_id"] == patient_id
    assert data["doctor_id"] == doctor["id"]
    assert "reference_number" in data


@pytest.mark.anyio
async def test_get_appointment_not_found(client: AsyncClient):
    """Test getting non-existent appointment."""
    response = await client.get("/api/appointments/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_get_availability(client: AsyncClient):
    """Test getting availability slots."""
    response = await client.get("/api/appointments/availability")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_list_queues(client: AsyncClient):
    """Test listing queues."""
    response = await client.get("/api/queues")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_queue_not_found(client: AsyncClient):
    """Test getting non-existent queue."""
    response = await client.get("/api/queues/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_queue_entries(client: AsyncClient):
    """Test listing queue entries."""
    response = await client.get("/api/queue-entries")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_get_queue_entry_not_found(client: AsyncClient):
    """Test getting non-existent queue entry."""
    response = await client.get("/api/queue-entries/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_dashboard_stats(client: AsyncClient):
    """Test getting dashboard statistics."""
    response = await client.get("/api/dashboard/stats")
    assert response.status_code == 200
    data = response.json()
    assert "total_appointments_today" in data
    assert "checked_in_count" in data
    assert "waiting_count" in data
    assert "total_patients" in data
    assert "total_doctors" in data


@pytest.mark.anyio
async def test_list_users(client: AsyncClient):
    """Test listing users."""
    response = await client.get("/api/users")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


@pytest.mark.anyio
async def test_get_user_not_found(client: AsyncClient):
    """Test getting non-existent user."""
    response = await client.get("/api/users/non-existent-id")
    assert response.status_code == 404


@pytest.mark.anyio
async def test_list_doctor_schedules(client: AsyncClient):
    """Test listing doctor schedules."""
    response = await client.get("/api/doctor-schedules")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.anyio
async def test_check_in_not_found(client: AsyncClient):
    """Test check-in with non-existent appointment."""
    check_in_data = {
        "appointment_id": "non-existent-id",
        "priority": "SCHEDULED"
    }
    response = await client.post("/api/check-in", json=check_in_data)
    assert response.status_code == 404
