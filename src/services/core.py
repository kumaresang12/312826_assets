import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    DoctorCreate, DoctorUpdate,
    PatientCreate, PatientUpdate,
    AppointmentCreate, AppointmentUpdate
)
from src.database import get_store

DOCTORS_COLLECTION = "doctors"
PATIENTS_COLLECTION = "patients"
APPOINTMENTS_COLLECTION = "appointments"


# Helper functions
def _next_appointment_number(store: dict[str, Any]) -> str:
    count = len(store[APPOINTMENTS_COLLECTION])
    return f"APT-{count + 1:03d}"


def _check_email_unique_doctor(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    for doc_id, doctor in store[DOCTORS_COLLECTION].items():
        if doctor["email"].lower() == email.lower() and doc_id != exclude_id:
            return False
    return True


def _check_email_unique_patient(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    for pat_id, patient in store[PATIENTS_COLLECTION].items():
        if patient["email"].lower() == email.lower() and pat_id != exclude_id:
            return False
    return True


def _parse_time(time_str: str) -> tuple[int, int]:
    parts = time_str.split(":")
    return int(parts[0]), int(parts[1])


def _is_slot_available(store: dict[str, Any], doctor_id: str, start_dt: datetime, end_dt: datetime, exclude_appointment_id: Optional[str] = None) -> bool:
    for appt_id, appt in store[APPOINTMENTS_COLLECTION].items():
        if appt["doctor_id"] != doctor_id:
            continue
        if appt_id == exclude_appointment_id:
            continue
        if appt["status"] in ["cancelled", "no_show"]:
            continue
        appt_start = appt["appointment_datetime"]
        appt_end = appt["end_datetime"]
        if isinstance(appt_start, str):
            appt_start = datetime.fromisoformat(appt_start.replace("Z", "+00:00"))
        if isinstance(appt_end, str):
            appt_end = datetime.fromisoformat(appt_end.replace("Z", "+00:00"))
        if start_dt < appt_end and end_dt > appt_start:
            return False
    return True


def _is_within_working_hours(doctor: dict, appt_datetime: datetime) -> bool:
    start_hour, start_min = _parse_time(doctor["working_hours_start"])
    end_hour, end_min = _parse_time(doctor["working_hours_end"])
    appt_time = appt_datetime.time()
    work_start = datetime.strptime(f"{start_hour:02d}:{start_min:02d}", "%H:%M").time()
    work_end = datetime.strptime(f"{end_hour:02d}:{end_min:02d}", "%H:%M").time()
    duration = doctor["consultation_duration_minutes"]
    appt_end_time = (datetime.combine(date.today(), appt_time) + timedelta(minutes=duration)).time()
    return appt_time >= work_start and appt_end_time <= work_end


def _enrich_appointment(store: dict[str, Any], appt: dict) -> dict:
    doctor = store[DOCTORS_COLLECTION].get(appt["doctor_id"], {})
    patient = store[PATIENTS_COLLECTION].get(appt["patient_id"], {})
    duration = doctor.get("consultation_duration_minutes", 30)
    appt_dt = appt["appointment_datetime"]
    if isinstance(appt_dt, str):
        appt_dt = datetime.fromisoformat(appt_dt.replace("Z", "+00:00"))
    end_dt = appt_dt + timedelta(minutes=duration)
    return {
        **appt,
        "doctor_name": doctor.get("name", "Unknown"),
        "doctor_specialty": doctor.get("specialty", "Unknown"),
        "patient_name": patient.get("name", "Unknown"),
        "end_datetime": end_dt
    }


# Doctor CRUD
def create_doctor(store: dict[str, Any], data: DoctorCreate) -> dict:
    if not _check_email_unique_doctor(store, data.email):
        return {"error": "Email already exists"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    store[DOCTORS_COLLECTION][record_id] = record
    return record


def get_doctor(store: dict[str, Any], doctor_id: str) -> Optional[dict]:
    return store[DOCTORS_COLLECTION].get(doctor_id)


def list_doctors(
    store: dict[str, Any],
    search: Optional[str] = None,
    specialty: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[DOCTORS_COLLECTION].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("email", "").lower()]
    if specialty:
        items = [i for i in items if i.get("specialty") == specialty]
    if status:
        items = [i for i in items if i.get("status") == status]
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_doctor(store: dict[str, Any], doctor_id: str, data: DoctorUpdate) -> Optional[dict]:
    record = store[DOCTORS_COLLECTION].get(doctor_id)
    if not record:
        return None
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data:
        if not _check_email_unique_doctor(store, update_data["email"], doctor_id):
            return {"error": "Email already exists"}
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_doctor(store: dict[str, Any], doctor_id: str) -> bool:
    if doctor_id not in store[DOCTORS_COLLECTION]:
        return False
    del store[DOCTORS_COLLECTION][doctor_id]
    return True


# Patient CRUD
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    if not _check_email_unique_patient(store, data.email):
        return {"error": "Email already exists"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    store[PATIENTS_COLLECTION][record_id] = record
    return record


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[PATIENTS_COLLECTION].get(patient_id)


def list_patients(
    store: dict[str, Any],
    search: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[PATIENTS_COLLECTION].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in i.get("email", "").lower() or
            search_lower in i.get("phone", "").lower()
        )]
    reverse = order == "desc"
    items.sort(key=lambda i: str(i.get(sort_by) or ""), reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store[PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return None
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data:
        if not _check_email_unique_patient(store, update_data["email"], patient_id):
            return {"error": "Email already exists"}
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    if patient_id not in store[PATIENTS_COLLECTION]:
        return False
    del store[PATIENTS_COLLECTION][patient_id]
    return True


# Appointment CRUD
def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    doctor = store[DOCTORS_COLLECTION].get(data.doctor_id)
    if not doctor:
        return {"error": "Doctor not found", "status_code": 404}
    patient = store[PATIENTS_COLLECTION].get(data.patient_id)
    if not patient:
        return {"error": "Patient not found", "status_code": 404}
    if doctor.get("status") != "active":
        return {"error": "Doctor is not available for appointments", "status_code": 422}
    if not _is_within_working_hours(doctor, data.appointment_datetime):
        return {"error": "Appointment time is outside doctor's working hours", "status_code": 422}
    duration = doctor.get("consultation_duration_minutes", 30)
    end_dt = data.appointment_datetime + timedelta(minutes=duration)
    if not _is_slot_available(store, data.doctor_id, data.appointment_datetime, end_dt):
        return {"error": "Time slot is not available", "status_code": 422}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "appointment_number": _next_appointment_number(store),
        "patient_id": data.patient_id,
        "doctor_id": data.doctor_id,
        "appointment_datetime": data.appointment_datetime,
        "end_datetime": end_dt,
        "status": "scheduled",
        "reason": data.reason,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now
    }
    store[APPOINTMENTS_COLLECTION][record_id] = record
    return _enrich_appointment(store, record)


def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    record = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not record:
        return None
    return _enrich_appointment(store, record)


def list_appointments(
    store: dict[str, Any],
    doctor_id: Optional[str] = None,
    patient_id: Optional[str] = None,
    status: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort_by: str = "appointment_datetime",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[APPOINTMENTS_COLLECTION].values())
    if doctor_id:
        items = [i for i in items if i.get("doctor_id") == doctor_id]
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if date_from:
        items = [i for i in items if i["appointment_datetime"].date() >= date_from if isinstance(i["appointment_datetime"], datetime) else datetime.fromisoformat(str(i["appointment_datetime"]).replace("Z", "+00:00")).date() >= date_from]
    if date_to:
        items = [i for i in items if i["appointment_datetime"].date() <= date_to if isinstance(i["appointment_datetime"], datetime) else datetime.fromisoformat(str(i["appointment_datetime"]).replace("Z", "+00:00")).date() <= date_to]
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_appointment(store, i) for i in paginated]
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Optional[dict]:
    record = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not record:
        return None
    update_data = data.model_dump(exclude_unset=True)
    doctor = store[DOCTORS_COLLECTION].get(record["doctor_id"])
    if "appointment_datetime" in update_data:
        new_dt = update_data["appointment_datetime"]
        if doctor and not _is_within_working_hours(doctor, new_dt):
            return {"error": "Appointment time is outside doctor's working hours", "status_code": 422}
        duration = doctor.get("consultation_duration_minutes", 30) if doctor else 30
        end_dt = new_dt + timedelta(minutes=duration)
        if not _is_slot_available(store, record["doctor_id"], new_dt, end_dt, appointment_id):
            return {"error": "Time slot is not available", "status_code": 422}
        record["end_datetime"] = end_dt
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_appointment(store, record)


def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    if appointment_id not in store[APPOINTMENTS_COLLECTION]:
        return False
    del store[APPOINTMENTS_COLLECTION][appointment_id]
    return True


# Doctor Availability
def get_doctor_availability(
    store: dict[str, Any],
    doctor_id: str,
    date_from: date,
    date_to: date
) -> Optional[dict]:
    doctor = store[DOCTORS_COLLECTION].get(doctor_id)
    if not doctor:
        return None
    start_hour, start_min = _parse_time(doctor["working_hours_start"])
    end_hour, end_min = _parse_time(doctor["working_hours_end"])
    duration = doctor.get("consultation_duration_minutes", 30)
    slots = []
    current_date = date_from
    while current_date <= date_to:
        slot_time = datetime(current_date.year, current_date.month, current_date.day, start_hour, start_min)
        end_of_day = datetime(current_date.year, current_date.month, current_date.day, end_hour, end_min)
        while slot_time + timedelta(minutes=duration) <= end_of_day:
            slot_end = slot_time + timedelta(minutes=duration)
            is_available = _is_slot_available(store, doctor_id, slot_time, slot_end)
            slots.append({
                "date": current_date,
                "start_time": slot_time.strftime("%H:%M"),
                "end_time": slot_end.strftime("%H:%M"),
                "is_available": is_available
            })
            slot_time = slot_end
        current_date = current_date + timedelta(days=1)
    return {
        "doctor_id": doctor_id,
        "slots": slots
    }


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    total_doctors = len(store[DOCTORS_COLLECTION])
    total_patients = len(store[PATIENTS_COLLECTION])
    appointments = list(store[APPOINTMENTS_COLLECTION].values())
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    week_end = week_start + timedelta(days=6)
    appointments_today = 0
    appointments_week = 0
    by_status = {
        "scheduled": 0,
        "confirmed": 0,
        "completed": 0,
        "cancelled": 0,
        "no_show": 0
    }
    for appt in appointments:
        appt_dt = appt["appointment_datetime"]
        if isinstance(appt_dt, str):
            appt_dt = datetime.fromisoformat(appt_dt.replace("Z", "+00:00"))
        appt_date = appt_dt.date()
        if appt_date == today:
            appointments_today += 1
        if week_start <= appt_date <= week_end:
            appointments_week += 1
        status = appt.get("status", "scheduled")
        if status in by_status:
            by_status[status] += 1
    return {
        "total_doctors": total_doctors,
        "total_patients": total_patients,
        "total_appointments_today": appointments_today,
        "total_appointments_week": appointments_week,
        "appointments_by_status": by_status
    }


# Seed data
def seed_data() -> None:
    store = get_store()
    if store[DOCTORS_COLLECTION]:
        return
    from src.schemas import DoctorCreate, PatientCreate, AppointmentCreate
    doctors_data = [
        DoctorCreate(
            name="Dr. Sarah Johnson",
            email="sarah.johnson@hospital.com",
            phone="+1-555-0101",
            specialty="cardiology",
            status="active",
            consultation_duration_minutes=30,
            working_hours_start="09:00",
            working_hours_end="17:00"
        ),
        DoctorCreate(
            name="Dr. Michael Chen",
            email="michael.chen@hospital.com",
            phone="+1-555-0102",
            specialty="neurology",
            status="active",
            consultation_duration_minutes=45,
            working_hours_start="08:00",
            working_hours_end="16:00"
        ),
        DoctorCreate(
            name="Dr. Emily Williams",
            email="emily.williams@hospital.com",
            phone="+1-555-0103",
            specialty="pediatrics",
            status="active",
            consultation_duration_minutes=30,
            working_hours_start="09:00",
            working_hours_end="18:00"
        ),
        DoctorCreate(
            name="Dr. Robert Martinez",
            email="robert.martinez@hospital.com",
            phone="+1-555-0104",
            specialty="dermatology",
            status="on_leave",
            consultation_duration_minutes=20,
            working_hours_start="10:00",
            working_hours_end="17:00"
        )
    ]
    doctor_ids = []
    for doc_data in doctors_data:
        result = create_doctor(store, doc_data)
        doctor_ids.append(result["id"])
    patients_data = [
        PatientCreate(
            name="John Smith",
            email="john.smith@email.com",
            phone="+1-555-1001",
            date_of_birth=date(1985, 3, 15),
            gender="male",
            address="123 Main St, Springfield",
            emergency_contact_name="Jane Smith",
            emergency_contact_phone="+1-555-1002",
            medical_notes="Allergic to penicillin"
        ),
        PatientCreate(
            name="Maria Garcia",
            email="maria.garcia@email.com",
            phone="+1-555-1003",
            date_of_birth=date(1990, 7, 22),
            gender="female",
            address="456 Oak Ave, Springfield",
            emergency_contact_name="Carlos Garcia",
            emergency_contact_phone="+1-555-1004"
        ),
        PatientCreate(
            name="David Lee",
            email="david.lee@email.com",
            phone="+1-555-1005",
            date_of_birth=date(1978, 11, 8),
            gender="male",
            address="789 Pine Rd, Springfield"
        ),
        PatientCreate(
            name="Emma Thompson",
            email="emma.thompson@email.com",
            phone="+1-555-1006",
            date_of_birth=date(2015, 4, 30),
            gender="female",
            address="321 Elm St, Springfield",
            emergency_contact_name="Sarah Thompson",
            emergency_contact_phone="+1-555-1007",
            medical_notes="Regular checkup required"
        )
    ]
    patient_ids = []
    for pat_data in patients_data:
        result = create_patient(store, pat_data)
        patient_ids.append(result["id"])
    tomorrow = date.today() + timedelta(days=1)
    appointments_data = [
        AppointmentCreate(
            patient_id=patient_ids[0],
            doctor_id=doctor_ids[0],
            appointment_datetime=datetime(tomorrow.year, tomorrow.month, tomorrow.day, 9, 0),
            reason="Annual heart checkup",
            notes="Patient has history of hypertension"
        ),
        AppointmentCreate(
            patient_id=patient_ids[1],
            doctor_id=doctor_ids[1],
            appointment_datetime=datetime(tomorrow.year, tomorrow.month, tomorrow.day, 10, 0),
            reason="Recurring headaches consultation"
        ),
        AppointmentCreate(
            patient_id=patient_ids[3],
            doctor_id=doctor_ids[2],
            appointment_datetime=datetime(tomorrow.year, tomorrow.month, tomorrow.day, 14, 0),
            reason="Vaccination appointment"
        )
    ]
    for appt_data in appointments_data:
        create_appointment(store, appt_data)