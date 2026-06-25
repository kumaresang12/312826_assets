import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    PatientCreate, PatientUpdate,
    DoctorCreate, DoctorUpdate,
    AppointmentCreate, AppointmentUpdate
)

PATIENTS_COLLECTION = "patients"
DOCTORS_COLLECTION = "doctors"
APPOINTMENTS_COLLECTION = "appointments"


def _next_patient_number(store: dict[str, Any]) -> str:
    count = len(store[PATIENTS_COLLECTION])
    return f"PAT-{count + 1:06d}"


def _next_employee_id(store: dict[str, Any]) -> str:
    count = len(store[DOCTORS_COLLECTION])
    return f"DOC-{count + 1:06d}"


def _next_appointment_number(store: dict[str, Any]) -> str:
    count = len(store[APPOINTMENTS_COLLECTION])
    return f"APT-{count + 1:06d}"


def _check_email_unique_patient(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    for pid, patient in store[PATIENTS_COLLECTION].items():
        if patient.get("email") == email and pid != exclude_id:
            return False
    return True


def _check_email_unique_doctor(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    for did, doctor in store[DOCTORS_COLLECTION].items():
        if doctor.get("email") == email and did != exclude_id:
            return False
    return True


def _check_license_unique(store: dict[str, Any], license_number: str, exclude_id: Optional[str] = None) -> bool:
    for did, doctor in store[DOCTORS_COLLECTION].items():
        if doctor.get("license_number") == license_number and did != exclude_id:
            return False
    return True


def _get_patient_name(store: dict[str, Any], patient_id: str) -> str:
    patient = store[PATIENTS_COLLECTION].get(patient_id)
    if patient:
        return f"{patient.get('first_name', '')} {patient.get('last_name', '')}"
    return ""


def _get_doctor_name(store: dict[str, Any], doctor_id: str) -> str:
    doctor = store[DOCTORS_COLLECTION].get(doctor_id)
    if doctor:
        return f"{doctor.get('first_name', '')} {doctor.get('last_name', '')}"
    return ""


def _check_scheduling_conflict(store: dict[str, Any], doctor_id: str, scheduled_at: datetime, 
                                duration_minutes: int, exclude_id: Optional[str] = None) -> bool:
    new_start = scheduled_at
    new_end = scheduled_at + timedelta(minutes=duration_minutes)
    
    for appt_id, appt in store[APPOINTMENTS_COLLECTION].items():
        if appt_id == exclude_id:
            continue
        if appt.get("doctor_id") != doctor_id:
            continue
        if appt.get("status") in ["cancelled", "no_show"]:
            continue
        
        existing_start = appt.get("scheduled_at")
        if isinstance(existing_start, str):
            existing_start = datetime.fromisoformat(existing_start.replace("Z", "+00:00"))
        existing_duration = appt.get("duration_minutes", 30)
        existing_end = existing_start + timedelta(minutes=existing_duration)
        
        if new_start < existing_end and new_end > existing_start:
            return True
    return False


# Patient CRUD
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    if not _check_email_unique_patient(store, data.email):
        return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "patient_number": _next_patient_number(store),
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[PATIENTS_COLLECTION][record_id] = record
    return record


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[PATIENTS_COLLECTION].get(patient_id)


def list_patients(store: dict[str, Any], search: str = None, status: str = None,
                  gender: str = None, sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PATIENTS_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("email", "")).lower() or
            search_lower in str(i.get("phone", "")).lower()
        )]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if gender:
        items = [i for i in items if i.get("gender") == gender]
    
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


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store[PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != record.get("email"):
        if not _check_email_unique_patient(store, update_data["email"], patient_id):
            return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        if field != "patient_number":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    if patient_id not in store[PATIENTS_COLLECTION]:
        return False
    
    appts_to_delete = [aid for aid, appt in store[APPOINTMENTS_COLLECTION].items() 
                       if appt.get("patient_id") == patient_id]
    for aid in appts_to_delete:
        del store[APPOINTMENTS_COLLECTION][aid]
    
    del store[PATIENTS_COLLECTION][patient_id]
    return True


# Doctor CRUD
def create_doctor(store: dict[str, Any], data: DoctorCreate) -> dict:
    if not _check_email_unique_doctor(store, data.email):
        return {"error": "Email already exists"}
    if not _check_license_unique(store, data.license_number):
        return {"error": "License number already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "employee_id": _next_employee_id(store),
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[DOCTORS_COLLECTION][record_id] = record
    return record


def get_doctor(store: dict[str, Any], doctor_id: str) -> Optional[dict]:
    return store[DOCTORS_COLLECTION].get(doctor_id)


def list_doctors(store: dict[str, Any], search: str = None, specialty: str = None,
                 status: str = None, sort_by: str = "last_name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[DOCTORS_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("specialty", "")).lower()
        )]
    
    if specialty:
        items = [i for i in items if i.get("specialty") == specialty]
    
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
    record = store[DOCTORS_COLLECTION].get(doctor_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != record.get("email"):
        if not _check_email_unique_doctor(store, update_data["email"], doctor_id):
            return {"error": "Email already exists"}
    
    if "license_number" in update_data and update_data["license_number"] != record.get("license_number"):
        if not _check_license_unique(store, update_data["license_number"], doctor_id):
            return {"error": "License number already exists"}
    
    for field, value in update_data.items():
        if field != "employee_id":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_doctor(store: dict[str, Any], doctor_id: str) -> bool:
    if doctor_id not in store[DOCTORS_COLLECTION]:
        return False
    
    appts_to_delete = [aid for aid, appt in store[APPOINTMENTS_COLLECTION].items() 
                       if appt.get("doctor_id") == doctor_id]
    for aid in appts_to_delete:
        del store[APPOINTMENTS_COLLECTION][aid]
    
    del store[DOCTORS_COLLECTION][doctor_id]
    return True


# Appointment CRUD
def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    if data.patient_id not in store[PATIENTS_COLLECTION]:
        return {"error": "Patient not found"}
    if data.doctor_id not in store[DOCTORS_COLLECTION]:
        return {"error": "Doctor not found"}
    
    if _check_scheduling_conflict(store, data.doctor_id, data.scheduled_at, data.duration_minutes):
        return {"error": "Scheduling conflict with existing appointment"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "appointment_number": _next_appointment_number(store),
        **data.model_dump(),
        "patient_name": _get_patient_name(store, data.patient_id),
        "doctor_name": _get_doctor_name(store, data.doctor_id),
        "status": "scheduled",
        "created_at": now,
        "updated_at": now,
    }
    store[APPOINTMENTS_COLLECTION][record_id] = record
    return record


def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    appt = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if appt:
        appt["patient_name"] = _get_patient_name(store, appt.get("patient_id", ""))
        appt["doctor_name"] = _get_doctor_name(store, appt.get("doctor_id", ""))
    return appt


def list_appointments(store: dict[str, Any], patient_id: str = None, doctor_id: str = None,
                      status: str = None, appointment_type: str = None,
                      date_from: str = None, date_to: str = None,
                      sort_by: str = "scheduled_at", order: str = "asc",
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store[APPOINTMENTS_COLLECTION].values())
    
    for item in items:
        item["patient_name"] = _get_patient_name(store, item.get("patient_id", ""))
        item["doctor_name"] = _get_doctor_name(store, item.get("doctor_id", ""))
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if doctor_id:
        items = [i for i in items if i.get("doctor_id") == doctor_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if appointment_type:
        items = [i for i in items if i.get("appointment_type") == appointment_type]
    
    if date_from:
        try:
            from_date = date.fromisoformat(date_from)
            items = [i for i in items if i.get("scheduled_at") and 
                     (i["scheduled_at"].date() if isinstance(i["scheduled_at"], datetime) 
                      else datetime.fromisoformat(str(i["scheduled_at"]).replace("Z", "+00:00")).date()) >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = date.fromisoformat(date_to)
            items = [i for i in items if i.get("scheduled_at") and 
                     (i["scheduled_at"].date() if isinstance(i["scheduled_at"], datetime) 
                      else datetime.fromisoformat(str(i["scheduled_at"]).replace("Z", "+00:00")).date()) <= to_date]
        except ValueError:
            pass
    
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


def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Optional[dict]:
    record = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "patient_id" in update_data and update_data["patient_id"] not in store[PATIENTS_COLLECTION]:
        return {"error": "Patient not found"}
    
    if "doctor_id" in update_data and update_data["doctor_id"] not in store[DOCTORS_COLLECTION]:
        return {"error": "Doctor not found"}
    
    new_doctor_id = update_data.get("doctor_id", record.get("doctor_id"))
    new_scheduled_at = update_data.get("scheduled_at", record.get("scheduled_at"))
    new_duration = update_data.get("duration_minutes", record.get("duration_minutes", 30))
    
    if "doctor_id" in update_data or "scheduled_at" in update_data or "duration_minutes" in update_data:
        if _check_scheduling_conflict(store, new_doctor_id, new_scheduled_at, new_duration, appointment_id):
            return {"error": "Scheduling conflict with existing appointment"}
    
    for field, value in update_data.items():
        if field != "appointment_number":
            record[field] = value
    
    record["patient_name"] = _get_patient_name(store, record.get("patient_id", ""))
    record["doctor_name"] = _get_doctor_name(store, record.get("doctor_id", ""))
    record["updated_at"] = datetime.utcnow()
    return record


def update_appointment_status(store: dict[str, Any], appointment_id: str, status: str) -> Optional[dict]:
    record = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not record:
        return None
    
    terminal_states = ["completed", "cancelled", "no_show"]
    current_status = record.get("status")
    
    if current_status in terminal_states and status not in terminal_states:
        return {"error": f"Cannot transition from {current_status} to {status}"}
    
    record["status"] = status
    record["patient_name"] = _get_patient_name(store, record.get("patient_id", ""))
    record["doctor_name"] = _get_doctor_name(store, record.get("doctor_id", ""))
    record["updated_at"] = datetime.utcnow()
    return record


def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    if appointment_id not in store[APPOINTMENTS_COLLECTION]:
        return False
    del store[APPOINTMENTS_COLLECTION][appointment_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    patients = list(store[PATIENTS_COLLECTION].values())
    doctors = list(store[DOCTORS_COLLECTION].values())
    appointments = list(store[APPOINTMENTS_COLLECTION].values())
    
    today = date.today()
    
    def get_appt_date(appt):
        scheduled = appt.get("scheduled_at")
        if isinstance(scheduled, datetime):
            return scheduled.date()
        elif isinstance(scheduled, str):
            return datetime.fromisoformat(scheduled.replace("Z", "+00:00")).date()
        return None
    
    todays_appointments = [a for a in appointments if get_appt_date(a) == today]
    
    return {
        "total_patients": len(patients),
        "active_patients": len([p for p in patients if p.get("status") == "active"]),
        "total_doctors": len(doctors),
        "active_doctors": len([d for d in doctors if d.get("status") == "active"]),
        "todays_appointments": len(todays_appointments),
        "pending_appointments": len([a for a in appointments if a.get("status") in ["scheduled", "confirmed"]]),
        "completed_appointments_today": len([a for a in todays_appointments if a.get("status") == "completed"]),
        "cancelled_appointments_today": len([a for a in todays_appointments if a.get("status") == "cancelled"])
    }


def get_upcoming_appointments(store: dict[str, Any], limit: int = 10) -> dict:
    appointments = list(store[APPOINTMENTS_COLLECTION].values())
    now = datetime.utcnow()
    today = date.today()
    end_of_today = datetime.combine(today, datetime.max.time())
    
    for appt in appointments:
        appt["patient_name"] = _get_patient_name(store, appt.get("patient_id", ""))
        appt["doctor_name"] = _get_doctor_name(store, appt.get("doctor_id", ""))
    
    def get_scheduled_datetime(appt):
        scheduled = appt.get("scheduled_at")
        if isinstance(scheduled, datetime):
            return scheduled
        elif isinstance(scheduled, str):
            return datetime.fromisoformat(scheduled.replace("Z", "+00:00"))
        return datetime.max
    
    upcoming = [
        a for a in appointments
        if a.get("status") in ["scheduled", "confirmed"]
        and now <= get_scheduled_datetime(a) <= end_of_today
    ]
    
    upcoming.sort(key=get_scheduled_datetime)
    
    return {"items": upcoming[:limit]}


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[PATIENTS_COLLECTION]:
        return
    
    from src.schemas import PatientCreate, DoctorCreate, AppointmentCreate
    
    patients_data = [
        PatientCreate(
            first_name="John",
            last_name="Smith",
            date_of_birth=date(1985, 3, 15),
            gender="male",
            email="john.smith@email.com",
            phone="+1-555-0101",
            address="123 Main St, New York, NY 10001",
            emergency_contact_name="Jane Smith",
            emergency_contact_phone="+1-555-0102",
            insurance_provider="BlueCross",
            insurance_policy_number="BC-123456",
            blood_type="A+",
            allergies="Penicillin"
        ),
        PatientCreate(
            first_name="Emily",
            last_name="Johnson",
            date_of_birth=date(1992, 7, 22),
            gender="female",
            email="emily.johnson@email.com",
            phone="+1-555-0103",
            address="456 Oak Ave, Los Angeles, CA 90001",
            emergency_contact_name="Michael Johnson",
            emergency_contact_phone="+1-555-0104",
            insurance_provider="Aetna",
            insurance_policy_number="AE-789012",
            blood_type="O-"
        ),
        PatientCreate(
            first_name="Robert",
            last_name="Williams",
            date_of_birth=date(1978, 11, 8),
            gender="male",
            email="robert.williams@email.com",
            phone="+1-555-0105",
            address="789 Pine Rd, Chicago, IL 60601",
            emergency_contact_name="Susan Williams",
            emergency_contact_phone="+1-555-0106",
            blood_type="B+"
        ),
        PatientCreate(
            first_name="Sarah",
            last_name="Brown",
            date_of_birth=date(2000, 1, 30),
            gender="female",
            email="sarah.brown@email.com",
            phone="+1-555-0107",
            address="321 Elm St, Houston, TX 77001",
            emergency_contact_name="David Brown",
            emergency_contact_phone="+1-555-0108",
            insurance_provider="UnitedHealth",
            insurance_policy_number="UH-345678",
            allergies="Sulfa drugs, Latex"
        )
    ]
    
    created_patients = []
    for patient_data in patients_data:
        created_patients.append(create_patient(store, patient_data))
    
    doctors_data = [
        DoctorCreate(
            first_name="Michael",
            last_name="Anderson",
            email="dr.anderson@hospital.com",
            phone="+1-555-1001",
            specialty="cardiology",
            license_number="MD-CA-12345",
            license_expiry=date.today() + timedelta(days=730),
            consultation_fee=200.00,
            bio="Board-certified cardiologist with 15 years of experience in interventional cardiology."
        ),
        DoctorCreate(
            first_name="Jennifer",
            last_name="Martinez",
            email="dr.martinez@hospital.com",
            phone="+1-555-1002",
            specialty="pediatrics",
            license_number="MD-CA-67890",
            license_expiry=date.today() + timedelta(days=545),
            consultation_fee=150.00,
            bio="Pediatric specialist focusing on childhood development and preventive care."
        ),
        DoctorCreate(
            first_name="David",
            last_name="Thompson",
            email="dr.thompson@hospital.com",
            phone="+1-555-1003",
            specialty="general_practice",
            license_number="MD-CA-11111",
            license_expiry=date.today() + timedelta(days=365),
            consultation_fee=100.00,
            bio="Family medicine physician providing comprehensive primary care services."
        ),
        DoctorCreate(
            first_name="Lisa",
            last_name="Chen",
            email="dr.chen@hospital.com",
            phone="+1-555-1004",
            specialty="dermatology",
            license_number="MD-CA-22222",
            license_expiry=date.today() + timedelta(days=900),
            consultation_fee=175.00,
            bio="Dermatologist specializing in skin cancer detection and cosmetic procedures."
        )
    ]
    
    created_doctors = []
    for doctor_data in doctors_data:
        created_doctors.append(create_doctor(store, doctor_data))
    
    today = date.today()
    
    appointments_data = [
        AppointmentCreate(
            patient_id=created_patients[0]["id"],
            doctor_id=created_doctors[0]["id"],
            scheduled_at=datetime.combine(today, datetime.min.time()) + timedelta(hours=9),
            duration_minutes=30,
            appointment_type="consultation",
            reason="Annual heart checkup",
            notes="Patient has family history of heart disease"
        ),
        AppointmentCreate(
            patient_id=created_patients[1]["id"],
            doctor_id=created_doctors[2]["id"],
            scheduled_at=datetime.combine(today, datetime.min.time()) + timedelta(hours=10, minutes=30),
            duration_minutes=45,
            appointment_type="routine_checkup",
            reason="Annual physical examination"
        ),
        AppointmentCreate(
            patient_id=created_patients[2]["id"],
            doctor_id=created_doctors[3]["id"],
            scheduled_at=datetime.combine(today, datetime.min.time()) + timedelta(hours=14),
            duration_minutes=30,
            appointment_type="follow_up",
            reason="Follow-up for skin rash treatment",
            notes="Check if prescribed cream is working"
        ),
        AppointmentCreate(
            patient_id=created_patients[3]["id"],
            doctor_id=created_doctors[1]["id"],
            scheduled_at=datetime.combine(today + timedelta(days=1), datetime.min.time()) + timedelta(hours=11),
            duration_minutes=60,
            appointment_type="consultation",
            reason="First pediatric consultation"
        ),
        AppointmentCreate(
            patient_id=created_patients[0]["id"],
            doctor_id=created_doctors[2]["id"],
            scheduled_at=datetime.combine(today + timedelta(days=3), datetime.min.time()) + timedelta(hours=15, minutes=30),
            duration_minutes=30,
            appointment_type="follow_up",
            reason="Blood work results review"
        )
    ]
    
    for appt_data in appointments_data:
        create_appointment(store, appt_data)