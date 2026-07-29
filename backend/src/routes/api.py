from datetime import date
from typing import Optional, List

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    Patient, PatientCreate, PatientUpdate,
    Doctor, DoctorCreate, DoctorUpdate,
    Department, DepartmentCreate, DepartmentUpdate,
    Appointment, AppointmentCreate, AppointmentUpdate, AppointmentStatus, AppointmentWithDetails,
    Queue, QueueCreate,
    QueueEntry, QueueEntryUpdate, QueueEntryStatus, QueueEntryWithDetails,
    User, UserCreate,
    DoctorSchedule, DoctorScheduleCreate,
    AvailabilitySlot, DashboardStats, QueueStats,
    CheckInRequest, CheckInResponse
)
from src.services import core

router = APIRouter()


# ==================== HEALTH CHECK ====================

@router.get("/api/health")
async def health_check():
    return {"status": "healthy", "service": "HMS API", "version": "1.0.0"}


# ==================== DASHBOARD ====================

@router.get("/api/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats():
    """Get dashboard statistics."""
    return core.get_dashboard_stats()


# ==================== PATIENTS ====================

@router.get("/api/patients", response_model=List[Patient])
async def list_patients(
    search: Optional[str] = Query(None, description="Search by name, MRN, or phone"),
    limit: int = Query(100, ge=1, le=500)
):
    """List all patients with optional search."""
    return core.get_patients(search=search, limit=limit)


@router.get("/api/patients/{patient_id}", response_model=Patient)
async def get_patient(patient_id: str):
    """Get a patient by ID."""
    patient = core.get_patient(patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


@router.get("/api/patients/mrn/{mrn}", response_model=Patient)
async def get_patient_by_mrn(mrn: str):
    """Get a patient by MRN."""
    patient = core.get_patient_by_mrn(mrn)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


@router.post("/api/patients", response_model=Patient, status_code=201)
async def create_patient(data: PatientCreate):
    """Create a new patient."""
    return core.create_patient(data)


@router.patch("/api/patients/{patient_id}", response_model=Patient)
async def update_patient(patient_id: str, data: PatientUpdate):
    """Update a patient."""
    patient = core.update_patient(patient_id, data)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


@router.delete("/api/patients/{patient_id}", status_code=204)
async def delete_patient(patient_id: str):
    """Delete a patient."""
    if not core.delete_patient(patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    return None


# ==================== DOCTORS ====================

@router.get("/api/doctors", response_model=List[Doctor])
async def list_doctors(
    department_id: Optional[str] = Query(None),
    active_only: bool = Query(True)
):
    """List all doctors with optional filters."""
    return core.get_doctors(department_id=department_id, active_only=active_only)


@router.get("/api/doctors/{doctor_id}", response_model=Doctor)
async def get_doctor(doctor_id: str):
    """Get a doctor by ID."""
    doctor = core.get_doctor(doctor_id)
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return doctor


@router.post("/api/doctors", response_model=Doctor, status_code=201)
async def create_doctor(data: DoctorCreate):
    """Create a new doctor."""
    return core.create_doctor(data)


@router.patch("/api/doctors/{doctor_id}", response_model=Doctor)
async def update_doctor(doctor_id: str, data: DoctorUpdate):
    """Update a doctor."""
    doctor = core.update_doctor(doctor_id, data)
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return doctor


# ==================== DEPARTMENTS ====================

@router.get("/api/departments", response_model=List[Department])
async def list_departments(active_only: bool = Query(True)):
    """List all departments."""
    return core.get_departments(active_only=active_only)


@router.get("/api/departments/{department_id}", response_model=Department)
async def get_department(department_id: str):
    """Get a department by ID."""
    department = core.get_department(department_id)
    if not department:
        raise HTTPException(status_code=404, detail="Department not found")
    return department


@router.post("/api/departments", response_model=Department, status_code=201)
async def create_department(data: DepartmentCreate):
    """Create a new department."""
    return core.create_department(data)


@router.patch("/api/departments/{department_id}", response_model=Department)
async def update_department(department_id: str, data: DepartmentUpdate):
    """Update a department."""
    department = core.update_department(department_id, data)
    if not department:
        raise HTTPException(status_code=404, detail="Department not found")
    return department


# ==================== APPOINTMENTS ====================

@router.get("/api/appointments", response_model=List[AppointmentWithDetails])
async def list_appointments(
    patient_id: Optional[str] = Query(None),
    doctor_id: Optional[str] = Query(None),
    department_id: Optional[str] = Query(None),
    appointment_date: Optional[date] = Query(None),
    status: Optional[AppointmentStatus] = Query(None),
    limit: int = Query(100, ge=1, le=500)
):
    """List appointments with optional filters."""
    return core.get_appointments(
        patient_id=patient_id,
        doctor_id=doctor_id,
        department_id=department_id,
        appointment_date=appointment_date,
        status=status,
        limit=limit
    )


@router.get("/api/appointments/availability", response_model=List[AvailabilitySlot])
async def get_availability(
    doctor_id: Optional[str] = Query(None),
    department_id: Optional[str] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None)
):
    """Get available appointment slots."""
    return core.get_availability(
        doctor_id=doctor_id,
        department_id=department_id,
        start_date=start_date,
        end_date=end_date
    )


@router.get("/api/appointments/{appointment_id}", response_model=Appointment)
async def get_appointment(appointment_id: str):
    """Get an appointment by ID."""
    appointment = core.get_appointment(appointment_id)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment


@router.get("/api/appointments/reference/{reference_number}", response_model=Appointment)
async def get_appointment_by_reference(reference_number: str):
    """Get an appointment by reference number."""
    appointment = core.get_appointment_by_reference(reference_number)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment


@router.post("/api/appointments", response_model=Appointment, status_code=201)
async def create_appointment(data: AppointmentCreate):
    """Create a new appointment."""
    # Check slot availability
    if not core.check_slot_availability(data.doctor_id, data.appointment_date, data.start_time):
        raise HTTPException(
            status_code=409,
            detail="The selected appointment slot is no longer available"
        )
    return core.create_appointment(data)


@router.patch("/api/appointments/{appointment_id}", response_model=Appointment)
async def update_appointment(appointment_id: str, data: AppointmentUpdate):
    """Update an appointment."""
    appointment = core.update_appointment(appointment_id, data)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment


@router.delete("/api/appointments/{appointment_id}", status_code=204)
async def delete_appointment(appointment_id: str):
    """Delete an appointment."""
    if not core.delete_appointment(appointment_id):
        raise HTTPException(status_code=404, detail="Appointment not found")
    return None


# ==================== CHECK-IN ====================

@router.post("/api/check-in", response_model=CheckInResponse)
async def check_in_patient(request: CheckInRequest):
    """Check in a patient for their appointment."""
    result = core.check_in_patient(request)
    if not result:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return result


# ==================== QUEUES ====================

@router.get("/api/queues", response_model=List[Queue])
async def list_queues(
    department_id: Optional[str] = Query(None),
    active_only: bool = Query(True)
):
    """List all queues."""
    return core.get_queues(department_id=department_id, active_only=active_only)


@router.get("/api/queues/{queue_id}", response_model=Queue)
async def get_queue(queue_id: str):
    """Get a queue by ID."""
    queue = core.get_queue(queue_id)
    if not queue:
        raise HTTPException(status_code=404, detail="Queue not found")
    return queue


@router.get("/api/queues/{queue_id}/stats", response_model=QueueStats)
async def get_queue_stats(queue_id: str):
    """Get queue statistics."""
    stats = core.get_queue_stats(queue_id)
    if not stats:
        raise HTTPException(status_code=404, detail="Queue not found")
    return stats


@router.post("/api/queues", response_model=Queue, status_code=201)
async def create_queue(data: QueueCreate):
    """Create a new queue."""
    return core.create_queue(data)


# ==================== QUEUE ENTRIES ====================

@router.get("/api/queue-entries", response_model=List[QueueEntryWithDetails])
async def list_queue_entries(
    queue_id: Optional[str] = Query(None),
    status: Optional[QueueEntryStatus] = Query(None),
    include_completed: bool = Query(False)
):
    """List queue entries with optional filters."""
    return core.get_queue_entries(
        queue_id=queue_id,
        status=status,
        include_completed=include_completed
    )


@router.get("/api/queue-entries/{entry_id}", response_model=QueueEntry)
async def get_queue_entry(entry_id: str):
    """Get a queue entry by ID."""
    entry = core.get_queue_entry(entry_id)
    if not entry:
        raise HTTPException(status_code=404, detail="Queue entry not found")
    return entry


@router.patch("/api/queue-entries/{entry_id}", response_model=QueueEntry)
async def update_queue_entry(entry_id: str, data: QueueEntryUpdate):
    """Update a queue entry status."""
    entry = core.update_queue_entry(entry_id, data)
    if not entry:
        raise HTTPException(status_code=404, detail="Queue entry not found")
    return entry


@router.post("/api/queues/{queue_id}/call-next", response_model=QueueEntry)
async def call_next_patient(queue_id: str):
    """Call the next patient in queue."""
    entry = core.call_next_patient(queue_id)
    if not entry:
        raise HTTPException(status_code=404, detail="No patients waiting in queue")
    return entry


# ==================== USERS ====================

@router.get("/api/users", response_model=List[User])
async def list_users():
    """List all users."""
    return core.get_users()


@router.get("/api/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    """Get a user by ID."""
    user = core.get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.post("/api/users", response_model=User, status_code=201)
async def create_user(data: UserCreate):
    """Create a new user."""
    return core.create_user(data)


# ==================== DOCTOR SCHEDULES ====================

@router.get("/api/doctor-schedules", response_model=List[DoctorSchedule])
async def list_doctor_schedules(doctor_id: Optional[str] = Query(None)):
    """List doctor schedules."""
    return core.get_doctor_schedules(doctor_id=doctor_id)


@router.post("/api/doctor-schedules", response_model=DoctorSchedule, status_code=201)
async def create_doctor_schedule(data: DoctorScheduleCreate):
    """Create a doctor schedule."""
    return core.create_doctor_schedule(data)
