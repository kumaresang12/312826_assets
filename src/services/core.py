import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    DoctorCreate, DoctorUpdate,
    PatientCreate, PatientUpdate,
    AppointmentCreate, AppointmentUpdate
)
from src.database import get_store


# Helper functions
def _next_doctor_number(store: dict[str, Any]) -> str:
    count = len(store["doctors"])
    return f"DOC-{count + 1:03d}"


def _next_patient_number(store: dict[str, Any]) -> str:
    count = len(store["patients"])
    return f"PAT-{count + 1:03d}"


def _next_appointment_number(store: dict[str, Any]) -> str:
    count = len(store["appointments"])
    return f"APT-{count + 1:03d}"


def _check_doctor_email_unique(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    for doc_id, doc in store["doctors"].items():
        if doc["email"].lower() == email.lower() and doc_id != exclude_id:
            return False
    return True


def _check_patient_email_unique(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    for pat_id, pat in store["patients"].items():
        if pat["email"].lower() == email.lower() and pat_id != exclude_id:
            return False
    return True


# Doctor Functions
def create_doctor(store: dict[str, Any], data: DoctorCreate) -> dict:
    if not _check_doctor_email_unique(store, data.email):
        return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "employee_id": _next_doctor_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["doctors"][record_id] = record
    return record


def get_doctor(store: dict[str, Any], doctor_id: str) -> Optional[dict]:
    return store["doctors"].get(doctor_id)


def get_doctors(
    store: dict[str, Any],
    search: str = None,
    specialization: str = None,
    status: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["doctors"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("name", "")).lower() or
                 search_lower in str(i.get("email", "")).lower()]
    
    if specialization:
        items = [i for i in items if i.get("specialization", "").lower() == specialization.lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_doctor(store: dict[str, Any], doctor_id: str, data: DoctorUpdate) -> Optional[dict]:
    record = store["doctors"].get(doctor_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != record["email"]:
        if not _check_doctor_email_unique(store, update_data["email"], doctor_id):
            return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        if field != "employee_id":
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_doctor(store: dict[str, Any], doctor_id: str) -> bool:
    if doctor_id not in store["doctors"]:
        return False
    
    appointments_to_delete = [
        apt_id for apt_id, apt in store["appointments"].items()
        if apt.get("doctor_id") == doctor_id
    ]
    for apt_id in appointments_to_delete:
        del store["appointments"][apt_id]
    
    del store["doctors"][doctor_id]
    return True


# Patient Functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    if not _check_patient_email_unique(store, data.email):
        return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "patient_number": _next_patient_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["patients"][record_id] = record
    return record


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store["patients"].get(patient_id)


def get_patients(
    store: dict[str, Any],
    search: str = None,
    gender: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["patients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("name", "")).lower() or
                 search_lower in str(i.get("email", "")).lower() or
                 search_lower in str(i.get("phone", "")).lower()]
    
    if gender:
        items = [i for i in items if i.get("gender") == gender]
    
    reverse = (order == "desc")
    if sort_by == "date_of_birth":
        items.sort(key=lambda i: i.get(sort_by) or date.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store["patients"].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != record["email"]:
        if not _check_patient_email_unique(store, update_data["email"], patient_id):
            return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        if field != "patient_number":
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    if patient_id not in store["patients"]:
        return False
    
    appointments_to_delete = [
        apt_id for apt_id, apt in store["appointments"].items()
        if apt.get("patient_id") == patient_id
    ]
    for apt_id in appointments_to_delete:
        del store["appointments"][apt_id]
    
    del store["patients"][patient_id]
    return True


# Appointment Functions
def _enrich_appointment(store: dict[str, Any], appointment: dict) -> dict:
    patient = store["patients"].get(appointment["patient_id"])
    doctor = store["doctors"].get(appointment["doctor_id"])
    appointment["patient_name"] = patient["name"] if patient else "Unknown"
    appointment["doctor_name"] = doctor["name"] if doctor else "Unknown"
    return appointment


def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    patient = store["patients"].get(data.patient_id)
    if not patient:
        return {"error": "Patient not found"}
    
    doctor = store["doctors"].get(data.doctor_id)
    if not doctor:
        return {"error": "Doctor not found"}
    
    if doctor.get("status") != "active":
        return {"error": f"Cannot schedule appointment with {doctor.get('status')} doctor"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "appointment_number": _next_appointment_number(store),
        **data.model_dump(),
        "status": "scheduled",
        "created_at": now,
        "updated_at": now,
    }
    store["appointments"][record_id] = record
    return _enrich_appointment(store, record)


def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    appointment = store["appointments"].get(appointment_id)
    if not appointment:
        return None
    return _enrich_appointment(store, appointment.copy())


def get_appointments(
    store: dict[str, Any],
    doctor_id: str = None,
    patient_id: str = None,
    status: str = None,
    date_from: date = None,
    date_to: date = None,
    sort_by: str = "appointment_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [_enrich_appointment(store, apt.copy()) for apt in store["appointments"].values()]
    
    if doctor_id:
        items = [i for i in items if i.get("doctor_id") == doctor_id]
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from:
        items = [i for i in items if i.get("appointment_date") and i["appointment_date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("appointment_date") and i["appointment_date"] <= date_to]
    
    reverse = (order == "desc")
    if sort_by == "appointment_date":
        items.sort(key=lambda i: (i.get("appointment_date") or date.min, i.get("appointment_time") or ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Optional[dict]:
    record = store["appointments"].get(appointment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if field not in ["patient_id", "doctor_id", "appointment_number"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_appointment(store, record)


def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    if appointment_id not in store["appointments"]:
        return False
    del store["appointments"][appointment_id]
    return True


def update_appointment_status(store: dict[str, Any], appointment_id: str, status: str) -> Optional[dict]:
    record = store["appointments"].get(appointment_id)
    if not record:
        return None
    
    record["status"] = status
    record["updated_at"] = datetime.utcnow()
    return _enrich_appointment(store, record)


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    doctors = list(store["doctors"].values())
    patients = list(store["patients"].values())
    appointments = list(store["appointments"].values())
    
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    week_end = week_start + timedelta(days=6)
    
    total_doctors = len(doctors)
    active_doctors = sum(1 for d in doctors if d.get("status") == "active")
    total_patients = len(patients)
    total_appointments = len(appointments)
    
    appointments_today = sum(
        1 for a in appointments
        if a.get("appointment_date") == today
    )
    
    appointments_this_week = sum(
        1 for a in appointments
        if a.get("appointment_date") and week_start <= a["appointment_date"] <= week_end
    )
    
    pending_appointments = sum(
        1 for a in appointments
        if a.get("status") in ["scheduled", "confirmed"]
    )
    
    completed_appointments = sum(
        1 for a in appointments
        if a.get("status") == "completed"
    )
    
    return {
        "total_doctors": total_doctors,
        "active_doctors": active_doctors,
        "total_patients": total_patients,
        "total_appointments": total_appointments,
        "appointments_today": appointments_today,
        "appointments_this_week": appointments_this_week,
        "pending_appointments": pending_appointments,
        "completed_appointments": completed_appointments
    }


def get_today_appointments(store: dict[str, Any]) -> dict:
    today = date.today()
    appointments = [
        _enrich_appointment(store, apt.copy())
        for apt in store["appointments"].values()
        if apt.get("appointment_date") == today
    ]
    appointments.sort(key=lambda a: a.get("appointment_time") or "")
    return {"items": appointments}


# Seed Data
def seed_data() -> None:
    store = get_store()
    if store["doctors"]:
        return
    
    today = date.today()
    
    doc1 = create_doctor(store, DoctorCreate(
        name="Dr. Sarah Johnson",
        email="sarah.johnson@hospital.com",
        phone="+1-555-0101",
        specialization="Cardiology",
        qualification="MD, FACC",
        experience_years=15,
        consultation_fee=200.00,
        status="active"
    ))
    
    doc2 = create_doctor(store, DoctorCreate(
        name="Dr. Michael Chen",
        email="michael.chen@hospital.com",
        phone="+1-555-0102",
        specialization="Orthopedics",
        qualification="MD, FAAOS",
        experience_years=12,
        consultation_fee=180.00,
        status="active"
    ))
    
    doc3 = create_doctor(store, DoctorCreate(
        name="Dr. Emily Williams",
        email="emily.williams@hospital.com",
        phone="+1-555-0103",
        specialization="Pediatrics",
        qualification="MD, FAAP",
        experience_years=8,
        consultation_fee=150.00,
        status="active"
    ))
    
    doc4 = create_doctor(store, DoctorCreate(
        name="Dr. Robert Martinez",
        email="robert.martinez@hospital.com",
        phone="+1-555-0104",
        specialization="Neurology",
        qualification="MD, PhD",
        experience_years=20,
        consultation_fee=250.00,
        status="on_leave"
    ))
    
    pat1 = create_patient(store, PatientCreate(
        name="John Smith",
        email="john.smith@email.com",
        phone="+1-555-1001",
        date_of_birth=date(1985, 3, 15),
        gender="male",
        address="123 Main Street, New York, NY 10001",
        emergency_contact_name="Jane Smith",
        emergency_contact_phone="+1-555-1002",
        blood_type="A+"
    ))
    
    pat2 = create_patient(store, PatientCreate(
        name="Maria Garcia",
        email="maria.garcia@email.com",
        phone="+1-555-1003",
        date_of_birth=date(1990, 7, 22),
        gender="female",
        address="456 Oak Avenue, Los Angeles, CA 90001",
        emergency_contact_name="Carlos Garcia",
        emergency_contact_phone="+1-555-1004",
        blood_type="O-"
    ))
    
    pat3 = create_patient(store, PatientCreate(
        name="David Lee",
        email="david.lee@email.com",
        phone="+1-555-1005",
        date_of_birth=date(1978, 11, 8),
        gender="male",
        address="789 Pine Road, Chicago, IL 60601",
        emergency_contact_name="Susan Lee",
        emergency_contact_phone="+1-555-1006",
        blood_type="B+"
    ))
    
    pat4 = create_patient(store, PatientCreate(
        name="Emma Thompson",
        email="emma.thompson@email.com",
        phone="+1-555-1007",
        date_of_birth=date(2015, 5, 20),
        gender="female",
        address="321 Elm Street, Houston, TX 77001",
        emergency_contact_name="Mark Thompson",
        emergency_contact_phone="+1-555-1008",
        blood_type="AB+"
    ))
    
    create_appointment(store, AppointmentCreate(
        patient_id=pat1["id"],
        doctor_id=doc1["id"],
        appointment_date=today,
        appointment_time="09:00",
        duration_minutes=30,
        reason="Annual cardiac checkup",
        notes="Patient has history of high blood pressure"
    ))
    
    create_appointment(store, AppointmentCreate(
        patient_id=pat2["id"],
        doctor_id=doc2["id"],
        appointment_date=today,
        appointment_time="10:30",
        duration_minutes=45,
        reason="Knee pain evaluation",
        notes="Follow-up from previous visit"
    ))
    
    create_appointment(store, AppointmentCreate(
        patient_id=pat4["id"],
        doctor_id=doc3["id"],
        appointment_date=today,
        appointment_time="14:00",
        duration_minutes=30,
        reason="Routine pediatric checkup"
    ))
    
    create_appointment(store, AppointmentCreate(
        patient_id=pat3["id"],
        doctor_id=doc1["id"],
        appointment_date=today + timedelta(days=1),
        appointment_time="11:00",
        duration_minutes=60,
        reason="Cardiac stress test",
        notes="Fasting required before test"
    ))
    
    create_appointment(store, AppointmentCreate(
        patient_id=pat1["id"],
        doctor_id=doc2["id"],
        appointment_date=today + timedelta(days=3),
        appointment_time="15:30",
        duration_minutes=30,
        reason="Back pain consultation"
    ))