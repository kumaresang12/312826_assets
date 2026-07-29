from datetime import datetime, date, timedelta
from typing import Dict, List, Optional, Any
import uuid
import random

from src.schemas import (
    Patient, PatientCreate, PatientUpdate,
    Doctor, DoctorCreate, DoctorUpdate,
    Department, DepartmentCreate, DepartmentUpdate,
    Appointment, AppointmentCreate, AppointmentUpdate, AppointmentStatus, AppointmentWithDetails,
    Queue, QueueCreate,
    QueueEntry, QueueEntryCreate, QueueEntryUpdate, QueueEntryStatus, QueueEntryWithDetails, QueuePriority,
    User, UserCreate, UserRole,
    DoctorSchedule, DoctorScheduleCreate,
    Gender, EHRSyncStatus, VisitType, AppointmentSource, QueueType,
    AvailabilitySlot, DashboardStats, QueueStats, CheckInRequest, CheckInResponse
)


# ==================== IN-MEMORY STORE ====================

_store: Dict[str, Dict[str, Any]] = {
    "patients": {},
    "doctors": {},
    "departments": {},
    "appointments": {},
    "queues": {},
    "queue_entries": {},
    "users": {},
    "doctor_schedules": {},
}

_seeded = False


# ==================== HELPER FUNCTIONS ====================

def generate_id() -> str:
    return str(uuid.uuid4())


def generate_mrn() -> str:
    return f"MRN-{random.randint(100000, 999999)}"


def generate_employee_id() -> str:
    return f"EMP-{random.randint(10000, 99999)}"


def generate_reference_number() -> str:
    return f"APT-{random.randint(100000, 999999)}"


def generate_token_number(prefix: str, number: int) -> str:
    return f"{prefix}-{number:03d}"


def now() -> datetime:
    return datetime.now()


# ==================== PATIENT CRUD ====================

def get_patients(search: Optional[str] = None, limit: int = 100) -> List[Patient]:
    patients = list(_store["patients"].values())
    if search:
        search_lower = search.lower()
        patients = [
            p for p in patients
            if search_lower in p.first_name.lower()
            or search_lower in p.last_name.lower()
            or search_lower in p.mrn.lower()
            or search_lower in p.phone_primary
        ]
    return patients[:limit]


def get_patient(patient_id: str) -> Optional[Patient]:
    return _store["patients"].get(patient_id)


def get_patient_by_mrn(mrn: str) -> Optional[Patient]:
    for patient in _store["patients"].values():
        if patient.mrn == mrn:
            return patient
    return None


def create_patient(data: PatientCreate) -> Patient:
    patient_id = generate_id()
    patient = Patient(
        id=patient_id,
        mrn=generate_mrn(),
        created_at=now(),
        **data.model_dump()
    )
    _store["patients"][patient_id] = patient
    return patient


def update_patient(patient_id: str, data: PatientUpdate) -> Optional[Patient]:
    patient = _store["patients"].get(patient_id)
    if not patient:
        return None
    update_data = data.model_dump(exclude_unset=True)
    updated = patient.model_copy(update={**update_data, "updated_at": now()})
    _store["patients"][patient_id] = updated
    return updated


def delete_patient(patient_id: str) -> bool:
    if patient_id in _store["patients"]:
        del _store["patients"][patient_id]
        return True
    return False


# ==================== DOCTOR CRUD ====================

def get_doctors(department_id: Optional[str] = None, active_only: bool = True) -> List[Doctor]:
    doctors = list(_store["doctors"].values())
    if department_id:
        doctors = [d for d in doctors if d.department_id == department_id]
    if active_only:
        doctors = [d for d in doctors if d.is_active]
    return doctors


def get_doctor(doctor_id: str) -> Optional[Doctor]:
    return _store["doctors"].get(doctor_id)


def create_doctor(data: DoctorCreate) -> Doctor:
    doctor_id = generate_id()
    doctor = Doctor(
        id=doctor_id,
        employee_id=generate_employee_id(),
        created_at=now(),
        **data.model_dump()
    )
    _store["doctors"][doctor_id] = doctor
    return doctor


def update_doctor(doctor_id: str, data: DoctorUpdate) -> Optional[Doctor]:
    doctor = _store["doctors"].get(doctor_id)
    if not doctor:
        return None
    update_data = data.model_dump(exclude_unset=True)
    updated = doctor.model_copy(update={**update_data, "updated_at": now()})
    _store["doctors"][doctor_id] = updated
    return updated


# ==================== DEPARTMENT CRUD ====================

def get_departments(active_only: bool = True) -> List[Department]:
    departments = list(_store["departments"].values())
    if active_only:
        departments = [d for d in departments if d.is_active]
    return departments


def get_department(department_id: str) -> Optional[Department]:
    return _store["departments"].get(department_id)


def create_department(data: DepartmentCreate) -> Department:
    dept_id = generate_id()
    department = Department(
        id=dept_id,
        created_at=now(),
        **data.model_dump()
    )
    _store["departments"][dept_id] = department
    return department


def update_department(department_id: str, data: DepartmentUpdate) -> Optional[Department]:
    department = _store["departments"].get(department_id)
    if not department:
        return None
    update_data = data.model_dump(exclude_unset=True)
    updated = department.model_copy(update=update_data)
    _store["departments"][department_id] = updated
    return updated


# ==================== APPOINTMENT CRUD ====================

def get_appointments(
    patient_id: Optional[str] = None,
    doctor_id: Optional[str] = None,
    department_id: Optional[str] = None,
    appointment_date: Optional[date] = None,
    status: Optional[AppointmentStatus] = None,
    limit: int = 100
) -> List[AppointmentWithDetails]:
    appointments = list(_store["appointments"].values())
    
    if patient_id:
        appointments = [a for a in appointments if a.patient_id == patient_id]
    if doctor_id:
        appointments = [a for a in appointments if a.doctor_id == doctor_id]
    if department_id:
        appointments = [a for a in appointments if a.department_id == department_id]
    if appointment_date:
        appointments = [a for a in appointments if a.appointment_date == appointment_date]
    if status:
        appointments = [a for a in appointments if a.status == status]
    
    # Sort by date and time
    appointments.sort(key=lambda x: (x.appointment_date, x.start_time))
    
    # Enrich with details
    result = []
    for apt in appointments[:limit]:
        patient = get_patient(apt.patient_id)
        doctor = get_doctor(apt.doctor_id)
        department = get_department(apt.department_id)
        
        enriched = AppointmentWithDetails(
            **apt.model_dump(),
            patient_name=f"{patient.first_name} {patient.last_name}" if patient else None,
            doctor_name=f"Dr. {doctor.first_name} {doctor.last_name}" if doctor else None,
            department_name=department.name if department else None
        )
        result.append(enriched)
    
    return result


def get_appointment(appointment_id: str) -> Optional[Appointment]:
    return _store["appointments"].get(appointment_id)


def get_appointment_by_reference(reference_number: str) -> Optional[Appointment]:
    for apt in _store["appointments"].values():
        if apt.reference_number == reference_number:
            return apt
    return None


def create_appointment(data: AppointmentCreate) -> Appointment:
    apt_id = generate_id()
    appointment = Appointment(
        id=apt_id,
        reference_number=generate_reference_number(),
        created_at=now(),
        **data.model_dump()
    )
    _store["appointments"][apt_id] = appointment
    return appointment


def update_appointment(appointment_id: str, data: AppointmentUpdate) -> Optional[Appointment]:
    appointment = _store["appointments"].get(appointment_id)
    if not appointment:
        return None
    update_data = data.model_dump(exclude_unset=True)
    
    # Handle cancellation
    if update_data.get("status") == AppointmentStatus.CANCELLED:
        update_data["cancelled_at"] = now()
    
    updated = appointment.model_copy(update={**update_data, "updated_at": now()})
    _store["appointments"][appointment_id] = updated
    return updated


def delete_appointment(appointment_id: str) -> bool:
    if appointment_id in _store["appointments"]:
        del _store["appointments"][appointment_id]
        return True
    return False


def check_slot_availability(doctor_id: str, appointment_date: date, start_time: str) -> bool:
    """Check if a slot is available for booking."""
    for apt in _store["appointments"].values():
        if (apt.doctor_id == doctor_id 
            and apt.appointment_date == appointment_date 
            and apt.start_time == start_time
            and apt.status not in [AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW]):
            return False
    return True


def get_availability(
    doctor_id: Optional[str] = None,
    department_id: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None
) -> List[AvailabilitySlot]:
    """Get available appointment slots."""
    if not start_date:
        start_date = date.today()
    if not end_date:
        end_date = start_date + timedelta(days=7)
    
    slots = []
    doctors = get_doctors(department_id=department_id)
    if doctor_id:
        doctors = [d for d in doctors if d.id == doctor_id]
    
    current_date = start_date
    while current_date <= end_date:
        day_of_week = current_date.weekday()
        # Convert to 0=Sunday format
        day_of_week = (day_of_week + 1) % 7
        
        for doctor in doctors:
            department = get_department(doctor.department_id)
            # Get schedules for this doctor on this day
            schedules = [
                s for s in _store["doctor_schedules"].values()
                if s.doctor_id == doctor.id 
                and s.day_of_week == day_of_week
                and s.is_available
                and s.effective_from <= current_date
                and (s.effective_until is None or s.effective_until >= current_date)
            ]
            
            for schedule in schedules:
                # Generate slots based on schedule
                slot_start = datetime.strptime(schedule.start_time, "%H:%M")
                slot_end = datetime.strptime(schedule.end_time, "%H:%M")
                duration = schedule.slot_duration_minutes
                
                current_slot = slot_start
                while current_slot + timedelta(minutes=duration) <= slot_end:
                    # Skip break time
                    if schedule.break_start and schedule.break_end:
                        break_start = datetime.strptime(schedule.break_start, "%H:%M")
                        break_end = datetime.strptime(schedule.break_end, "%H:%M")
                        if break_start <= current_slot < break_end:
                            current_slot = break_end
                            continue
                    
                    start_time_str = current_slot.strftime("%H:%M")
                    end_time_str = (current_slot + timedelta(minutes=duration)).strftime("%H:%M")
                    
                    is_available = check_slot_availability(doctor.id, current_date, start_time_str)
                    
                    slots.append(AvailabilitySlot(
                        date=current_date,
                        start_time=start_time_str,
                        end_time=end_time_str,
                        doctor_id=doctor.id,
                        doctor_name=f"Dr. {doctor.first_name} {doctor.last_name}",
                        department_id=doctor.department_id,
                        department_name=department.name if department else "",
                        is_available=is_available
                    ))
                    
                    current_slot += timedelta(minutes=duration)
        
        current_date += timedelta(days=1)
    
    return slots


# ==================== QUEUE CRUD ====================

def get_queues(department_id: Optional[str] = None, active_only: bool = True) -> List[Queue]:
    queues = list(_store["queues"].values())
    if department_id:
        queues = [q for q in queues if q.department_id == department_id]
    if active_only:
        queues = [q for q in queues if q.is_active]
    return queues


def get_queue(queue_id: str) -> Optional[Queue]:
    return _store["queues"].get(queue_id)


def get_queue_by_doctor(doctor_id: str) -> Optional[Queue]:
    for queue in _store["queues"].values():
        if queue.doctor_id == doctor_id and queue.is_active:
            return queue
    return None


def create_queue(data: QueueCreate) -> Queue:
    queue_id = generate_id()
    queue = Queue(
        id=queue_id,
        created_at=now(),
        **data.model_dump()
    )
    _store["queues"][queue_id] = queue
    return queue


# ==================== QUEUE ENTRY CRUD ====================

def get_queue_entries(
    queue_id: Optional[str] = None,
    status: Optional[QueueEntryStatus] = None,
    include_completed: bool = False
) -> List[QueueEntryWithDetails]:
    entries = list(_store["queue_entries"].values())
    
    if queue_id:
        entries = [e for e in entries if e.queue_id == queue_id]
    if status:
        entries = [e for e in entries if e.status == status]
    if not include_completed:
        completed_statuses = [QueueEntryStatus.COMPLETED, QueueEntryStatus.NO_SHOW, QueueEntryStatus.SKIPPED]
        entries = [e for e in entries if e.status not in completed_statuses]
    
    # Sort by priority (EMERGENCY first) then by position
    priority_order = {QueuePriority.EMERGENCY: 0, QueuePriority.SCHEDULED: 1, QueuePriority.WALK_IN: 2}
    entries.sort(key=lambda x: (priority_order.get(x.priority, 1), x.position))
    
    # Enrich with details
    result = []
    for entry in entries:
        patient = get_patient(entry.patient_id)
        appointment = get_appointment(entry.appointment_id)
        doctor = None
        if appointment:
            doctor = get_doctor(appointment.doctor_id)
        
        enriched = QueueEntryWithDetails(
            **entry.model_dump(),
            patient_name=f"{patient.first_name} {patient.last_name}" if patient else None,
            doctor_name=f"Dr. {doctor.first_name} {doctor.last_name}" if doctor else None,
            appointment_time=appointment.start_time if appointment else None
        )
        result.append(enriched)
    
    return result


def get_queue_entry(entry_id: str) -> Optional[QueueEntry]:
    return _store["queue_entries"].get(entry_id)


def get_queue_entry_by_appointment(appointment_id: str) -> Optional[QueueEntry]:
    for entry in _store["queue_entries"].values():
        if entry.appointment_id == appointment_id:
            return entry
    return None


def create_queue_entry(data: QueueEntryCreate) -> QueueEntry:
    entry_id = generate_id()
    queue = get_queue(data.queue_id)
    
    # Update token number
    if queue:
        new_token_number = queue.current_token_number + 1
        updated_queue = queue.model_copy(update={"current_token_number": new_token_number})
        _store["queues"][queue.id] = updated_queue
        token = generate_token_number(queue.current_token_prefix, new_token_number)
    else:
        token = generate_token_number("A", 1)
    
    # Calculate position
    existing_entries = get_queue_entries(queue_id=data.queue_id)
    position = len(existing_entries) + 1
    
    # Calculate estimated wait time
    avg_time = queue.avg_service_time_minutes if queue else 15
    estimated_wait = (position - 1) * avg_time
    
    entry = QueueEntry(
        id=entry_id,
        token_number=token,
        position=position,
        check_in_time=now(),
        estimated_wait_minutes=estimated_wait,
        created_at=now(),
        **data.model_dump()
    )
    _store["queue_entries"][entry_id] = entry
    return entry


def update_queue_entry(entry_id: str, data: QueueEntryUpdate) -> Optional[QueueEntry]:
    entry = _store["queue_entries"].get(entry_id)
    if not entry:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Handle status transitions
    if "status" in update_data:
        new_status = update_data["status"]
        if new_status == QueueEntryStatus.CALLED:
            update_data["called_time"] = now()
        elif new_status == QueueEntryStatus.IN_VITALS:
            update_data["vitals_start_time"] = now()
        elif new_status == QueueEntryStatus.WITH_DOCTOR:
            update_data["consultation_start_time"] = now()
        elif new_status == QueueEntryStatus.COMPLETED:
            update_data["completed_time"] = now()
            if entry.check_in_time:
                actual_wait = (now() - entry.check_in_time).total_seconds() / 60
                update_data["actual_wait_minutes"] = int(actual_wait)
    
    updated = entry.model_copy(update={**update_data, "updated_at": now()})
    _store["queue_entries"][entry_id] = updated
    return updated


def call_next_patient(queue_id: str) -> Optional[QueueEntry]:
    """Call the next patient in queue."""
    entries = get_queue_entries(queue_id=queue_id, status=QueueEntryStatus.WAITING)
    if not entries:
        return None
    
    next_entry = entries[0]
    return update_queue_entry(
        next_entry.id, 
        QueueEntryUpdate(status=QueueEntryStatus.CALLED)
    )


def check_in_patient(request: CheckInRequest) -> Optional[CheckInResponse]:
    """Check in a patient for their appointment."""
    appointment = get_appointment(request.appointment_id)
    if not appointment:
        return None
    
    # Update appointment status
    update_appointment(appointment.id, AppointmentUpdate(status=AppointmentStatus.CHECKED_IN))
    
    # Find or create queue for the doctor
    queue = get_queue_by_doctor(appointment.doctor_id)
    if not queue:
        # Create a queue for this doctor
        doctor = get_doctor(appointment.doctor_id)
        if doctor:
            department = get_department(doctor.department_id)
            queue = create_queue(QueueCreate(
                name=f"Dr. {doctor.last_name} Queue",
                department_id=doctor.department_id,
                doctor_id=doctor.id,
                queue_type=QueueType.DOCTOR
            ))
    
    if not queue:
        return None
    
    # Create queue entry
    entry = create_queue_entry(QueueEntryCreate(
        appointment_id=appointment.id,
        patient_id=appointment.patient_id,
        queue_id=queue.id,
        priority=request.priority,
        notes=request.notes
    ))
    
    return CheckInResponse(
        queue_entry=entry,
        token_number=entry.token_number,
        position=entry.position,
        estimated_wait_minutes=entry.estimated_wait_minutes
    )


# ==================== USER CRUD ====================

def get_users() -> List[User]:
    return list(_store["users"].values())


def get_user(user_id: str) -> Optional[User]:
    return _store["users"].get(user_id)


def create_user(data: UserCreate) -> User:
    user_id = generate_id()
    user_data = data.model_dump()
    user_data.pop("password")  # Don't store password in demo
    user = User(
        id=user_id,
        created_at=now(),
        **user_data
    )
    _store["users"][user_id] = user
    return user


# ==================== DOCTOR SCHEDULE CRUD ====================

def get_doctor_schedules(doctor_id: Optional[str] = None) -> List[DoctorSchedule]:
    schedules = list(_store["doctor_schedules"].values())
    if doctor_id:
        schedules = [s for s in schedules if s.doctor_id == doctor_id]
    return schedules


def create_doctor_schedule(data: DoctorScheduleCreate) -> DoctorSchedule:
    schedule_id = generate_id()
    schedule = DoctorSchedule(
        id=schedule_id,
        created_at=now(),
        **data.model_dump()
    )
    _store["doctor_schedules"][schedule_id] = schedule
    return schedule


# ==================== DASHBOARD STATS ====================

def get_dashboard_stats() -> DashboardStats:
    today = date.today()
    appointments_today = [
        a for a in _store["appointments"].values()
        if a.appointment_date == today
    ]
    
    checked_in = len([a for a in appointments_today if a.status == AppointmentStatus.CHECKED_IN])
    in_progress = len([a for a in appointments_today if a.status == AppointmentStatus.IN_PROGRESS])
    completed = len([a for a in appointments_today if a.status == AppointmentStatus.COMPLETED])
    no_show = len([a for a in appointments_today if a.status == AppointmentStatus.NO_SHOW])
    
    # Calculate waiting from queue entries
    queue_entries = list(_store["queue_entries"].values())
    waiting = len([e for e in queue_entries if e.status == QueueEntryStatus.WAITING])
    
    # Calculate average wait time
    completed_entries = [e for e in queue_entries if e.actual_wait_minutes is not None]
    avg_wait = None
    if completed_entries:
        avg_wait = sum(e.actual_wait_minutes for e in completed_entries) / len(completed_entries)
    
    return DashboardStats(
        total_appointments_today=len(appointments_today),
        checked_in_count=checked_in,
        waiting_count=waiting,
        in_progress_count=in_progress,
        completed_count=completed,
        no_show_count=no_show,
        average_wait_time_minutes=avg_wait,
        total_patients=len(_store["patients"]),
        total_doctors=len([d for d in _store["doctors"].values() if d.is_active]),
        active_queues=len([q for q in _store["queues"].values() if q.is_active])
    )


def get_queue_stats(queue_id: str) -> Optional[QueueStats]:
    queue = get_queue(queue_id)
    if not queue:
        return None
    
    entries = list(_store["queue_entries"].values())
    queue_entries = [e for e in entries if e.queue_id == queue_id]
    
    waiting = len([e for e in queue_entries if e.status == QueueEntryStatus.WAITING])
    in_progress = len([e for e in queue_entries if e.status in [
        QueueEntryStatus.CALLED, QueueEntryStatus.IN_VITALS, QueueEntryStatus.WITH_DOCTOR
    ]])
    completed = len([e for e in queue_entries if e.status == QueueEntryStatus.COMPLETED])
    
    completed_entries = [e for e in queue_entries if e.actual_wait_minutes is not None]
    avg_wait = None
    if completed_entries:
        avg_wait = sum(e.actual_wait_minutes for e in completed_entries) / len(completed_entries)
    
    return QueueStats(
        queue_id=queue_id,
        queue_name=queue.name,
        total_waiting=waiting,
        total_in_progress=in_progress,
        total_completed=completed,
        average_wait_time_minutes=avg_wait
    )


# ==================== SEED DATA ====================

def _seed() -> None:
    global _seeded
    if _seeded:
        return
    _seeded = True
    
    today = date.today()
    
    # Create departments
    cardiology = Department(
        id=generate_id(),
        code="CARD",
        name="Cardiology",
        description="Heart and cardiovascular care",
        floor="2",
        building="Main Building",
        phone="555-0101",
        is_active=True,
        operating_hours_start="08:00",
        operating_hours_end="18:00",
        created_at=now()
    )
    _store["departments"][cardiology.id] = cardiology
    
    general_medicine = Department(
        id=generate_id(),
        code="GM",
        name="General Medicine",
        description="Primary care and general health",
        floor="1",
        building="Main Building",
        phone="555-0102",
        is_active=True,
        operating_hours_start="07:00",
        operating_hours_end="20:00",
        created_at=now()
    )
    _store["departments"][general_medicine.id] = general_medicine
    
    orthopedics = Department(
        id=generate_id(),
        code="ORTHO",
        name="Orthopedics",
        description="Bone and joint care",
        floor="3",
        building="Main Building",
        phone="555-0103",
        is_active=True,
        operating_hours_start="08:00",
        operating_hours_end="17:00",
        created_at=now()
    )
    _store["departments"][orthopedics.id] = orthopedics
    
    pediatrics = Department(
        id=generate_id(),
        code="PED",
        name="Pediatrics",
        description="Children's health care",
        floor="1",
        building="East Wing",
        phone="555-0104",
        is_active=True,
        operating_hours_start="08:00",
        operating_hours_end="18:00",
        created_at=now()
    )
    _store["departments"][pediatrics.id] = pediatrics
    
    # Create doctors
    dr_smith = Doctor(
        id=generate_id(),
        employee_id="EMP-10001",
        first_name="Sarah",
        last_name="Smith",
        specialization="Cardiologist",
        department_id=cardiology.id,
        email="sarah.smith@hospital.com",
        phone="555-1001",
        consultation_duration_minutes=20,
        max_daily_appointments=24,
        is_active=True,
        created_at=now()
    )
    _store["doctors"][dr_smith.id] = dr_smith
    
    dr_johnson = Doctor(
        id=generate_id(),
        employee_id="EMP-10002",
        first_name="Michael",
        last_name="Johnson",
        specialization="General Practitioner",
        department_id=general_medicine.id,
        email="michael.johnson@hospital.com",
        phone="555-1002",
        consultation_duration_minutes=15,
        max_daily_appointments=32,
        is_active=True,
        created_at=now()
    )
    _store["doctors"][dr_johnson.id] = dr_johnson
    
    dr_williams = Doctor(
        id=generate_id(),
        employee_id="EMP-10003",
        first_name="Emily",
        last_name="Williams",
        specialization="Orthopedic Surgeon",
        department_id=orthopedics.id,
        email="emily.williams@hospital.com",
        phone="555-1003",
        consultation_duration_minutes=30,
        max_daily_appointments=16,
        is_active=True,
        created_at=now()
    )
    _store["doctors"][dr_williams.id] = dr_williams
    
    dr_brown = Doctor(
        id=generate_id(),
        employee_id="EMP-10004",
        first_name="James",
        last_name="Brown",
        specialization="Pediatrician",
        department_id=pediatrics.id,
        email="james.brown@hospital.com",
        phone="555-1004",
        consultation_duration_minutes=15,
        max_daily_appointments=30,
        is_active=True,
        created_at=now()
    )
    _store["doctors"][dr_brown.id] = dr_brown
    
    # Create doctor schedules (Monday-Friday for all doctors)
    for doctor in [dr_smith, dr_johnson, dr_williams, dr_brown]:
        for day in range(1, 6):  # Monday(1) to Friday(5)
            schedule = DoctorSchedule(
                id=generate_id(),
                doctor_id=doctor.id,
                day_of_week=day,
                start_time="09:00",
                end_time="17:00",
                slot_duration_minutes=doctor.consultation_duration_minutes,
                is_available=True,
                effective_from=today - timedelta(days=30),
                break_start="12:00",
                break_end="13:00",
                location=f"Room {random.randint(100, 300)}",
                created_at=now()
            )
            _store["doctor_schedules"][schedule.id] = schedule
    
    # Create queues for doctors
    for doctor in [dr_smith, dr_johnson, dr_williams, dr_brown]:
        queue = Queue(
            id=generate_id(),
            name=f"Dr. {doctor.last_name} Queue",
            department_id=doctor.department_id,
            doctor_id=doctor.id,
            queue_type=QueueType.DOCTOR,
            is_active=True,
            current_token_prefix=doctor.last_name[0].upper(),
            current_token_number=0,
            avg_service_time_minutes=doctor.consultation_duration_minutes,
            created_at=now()
        )
        _store["queues"][queue.id] = queue
    
    # Create patients
    patients_data = [
        ("John", "Doe", date(1985, 3, 15), Gender.MALE, "555-2001"),
        ("Jane", "Anderson", date(1990, 7, 22), Gender.FEMALE, "555-2002"),
        ("Robert", "Wilson", date(1975, 11, 8), Gender.MALE, "555-2003"),
        ("Mary", "Taylor", date(1988, 1, 30), Gender.FEMALE, "555-2004"),
        ("William", "Martinez", date(1965, 5, 12), Gender.MALE, "555-2005"),
        ("Patricia", "Garcia", date(1992, 9, 18), Gender.FEMALE, "555-2006"),
        ("David", "Rodriguez", date(1980, 4, 25), Gender.MALE, "555-2007"),
        ("Jennifer", "Lee", date(1995, 12, 3), Gender.FEMALE, "555-2008"),
        ("Thomas", "Walker", date(1970, 6, 14), Gender.MALE, "555-2009"),
        ("Lisa", "Hall", date(1983, 8, 27), Gender.FEMALE, "555-2010"),
    ]
    
    created_patients = []
    for first_name, last_name, dob, gender, phone in patients_data:
        patient = Patient(
            id=generate_id(),
            mrn=generate_mrn(),
            first_name=first_name,
            last_name=last_name,
            date_of_birth=dob,
            gender=gender,
            phone_primary=phone,
            email=f"{first_name.lower()}.{last_name.lower()}@email.com",
            address_line1=f"{random.randint(100, 999)} Main Street",
            city="Springfield",
            state="IL",
            zip_code="62701",
            insurance_provider="HealthCare Plus",
            insurance_policy_number=f"HCP-{random.randint(100000, 999999)}",
            created_at=now()
        )
        _store["patients"][patient.id] = patient
        created_patients.append(patient)
    
    # Create appointments for today
    doctors = [dr_smith, dr_johnson, dr_williams, dr_brown]
    visit_types = [VisitType.NEW, VisitType.FOLLOW_UP]
    statuses = [AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED]
    
    time_slots = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "14:00", "14:30", "15:00", "15:30", "16:00"]
    
    for i, patient in enumerate(created_patients[:8]):
        doctor = doctors[i % len(doctors)]
        slot = time_slots[i]
        end_slot = time_slots[min(i + 1, len(time_slots) - 1)]
        
        appointment = Appointment(
            id=generate_id(),
            reference_number=generate_reference_number(),
            patient_id=patient.id,
            doctor_id=doctor.id,
            department_id=doctor.department_id,
            appointment_date=today,
            start_time=slot,
            end_time=end_slot,
            visit_type=random.choice(visit_types),
            status=random.choice(statuses),
            reason_for_visit="Regular checkup",
            is_walk_in=False,
            source=AppointmentSource.STAFF,
            created_at=now()
        )
        _store["appointments"][appointment.id] = appointment
    
    # Create some appointments for tomorrow
    for i, patient in enumerate(created_patients[5:]):
        doctor = doctors[i % len(doctors)]
        slot = time_slots[i]
        end_slot = time_slots[min(i + 1, len(time_slots) - 1)]
        
        appointment = Appointment(
            id=generate_id(),
            reference_number=generate_reference_number(),
            patient_id=patient.id,
            doctor_id=doctor.id,
            department_id=doctor.department_id,
            appointment_date=today + timedelta(days=1),
            start_time=slot,
            end_time=end_slot,
            visit_type=random.choice(visit_types),
            status=AppointmentStatus.SCHEDULED,
            reason_for_visit="Follow-up visit",
            is_walk_in=False,
            source=AppointmentSource.PHONE,
            created_at=now()
        )
        _store["appointments"][appointment.id] = appointment
    
    # Create users
    users_data = [
        ("admin", "admin@hospital.com", "Admin", "User", UserRole.ADMIN, None),
        ("frontdesk1", "frontdesk1@hospital.com", "Alice", "Johnson", UserRole.FRONT_DESK, general_medicine.id),
        ("nurse1", "nurse1@hospital.com", "Betty", "Wilson", UserRole.NURSE, cardiology.id),
        ("nurse2", "nurse2@hospital.com", "Carol", "Davis", UserRole.NURSE, general_medicine.id),
    ]
    
    for username, email, first_name, last_name, role, dept_id in users_data:
        user = User(
            id=generate_id(),
            username=username,
            email=email,
            first_name=first_name,
            last_name=last_name,
            role=role,
            department_id=dept_id,
            is_active=True,
            created_at=now()
        )
        _store["users"][user.id] = user
    
    # Check in a couple of patients to populate queue
    today_appointments = [
        a for a in _store["appointments"].values()
        if a.appointment_date == today and a.status in [AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED]
    ]
    
    for apt in today_appointments[:3]:
        check_in_patient(CheckInRequest(
            appointment_id=apt.id,
            priority=QueuePriority.SCHEDULED
        ))


# Run seed on module load
_seed()
