import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    PatientCreate, PatientUpdate,
    DoctorCreate, DoctorUpdate,
    AppointmentCreate, AppointmentUpdate,
    MedicalRecordCreate, MedicalRecordUpdate
)
from src.database import get_store

PATIENTS = "patients"
DOCTORS = "doctors"
APPOINTMENTS = "appointments"
MEDICAL_RECORDS = "medical_records"


def _next_patient_number(store: dict[str, Any]) -> str:
    count = len(store[PATIENTS])
    return f"PAT-{count + 1:06d}"


def _next_doctor_number(store: dict[str, Any]) -> str:
    count = len(store[DOCTORS])
    return f"DOC-{count + 1:06d}"


def _next_appointment_number(store: dict[str, Any]) -> str:
    count = len(store[APPOINTMENTS])
    return f"APT-{count + 1:06d}"


def _next_record_number(store: dict[str, Any]) -> str:
    count = len(store[MEDICAL_RECORDS])
    return f"MRD-{count + 1:06d}"


def _get_patient_name(store: dict[str, Any], patient_id: str) -> Optional[str]:
    patient = store[PATIENTS].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}"
    return None


def _get_doctor_name(store: dict[str, Any], doctor_id: str) -> Optional[str]:
    doctor = store[DOCTORS].get(doctor_id)
    if doctor:
        return f"{doctor['first_name']} {doctor['last_name']}"
    return None


# Patient Functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    # Check email uniqueness
    for patient in store[PATIENTS].values():
        if patient["email"].lower() == data.email.lower():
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
    store[PATIENTS][record_id] = record
    return record


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[PATIENTS].get(patient_id)


def get_patients(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    blood_type: str = None,
    sort_by: str = "last_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[PATIENTS].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("email", "").lower()
            or search_lower in i.get("phone", "").lower()
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by blood type
    if blood_type:
        items = [i for i in items if i.get("blood_type") == blood_type]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "date_of_birth":
        items.sort(key=lambda i: i.get("date_of_birth") or date.min, reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("last_name", "").lower(), reverse=reverse)
    
    # Paginate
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
    record = store[PATIENTS].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if changing email
    if "email" in update_data:
        for pid, patient in store[PATIENTS].items():
            if pid != patient_id and patient["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str):
    if patient_id not in store[PATIENTS]:
        return None
    
    # Check for existing appointments
    for appt in store[APPOINTMENTS].values():
        if appt.get("patient_id") == patient_id:
            return {"error": "Cannot delete patient with existing appointments"}
    
    del store[PATIENTS][patient_id]
    return True


# Doctor Functions
def create_doctor(store: dict[str, Any], data: DoctorCreate) -> dict:
    # Check email uniqueness
    for doctor in store[DOCTORS].values():
        if doctor["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
        if doctor["license_number"] == data.license_number:
            return {"error": "License number already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "employee_id": _next_doctor_number(store),
        **data.model_dump(),
        "status": "available",
        "created_at": now,
        "updated_at": now,
    }
    store[DOCTORS][record_id] = record
    return record


def get_doctor(store: dict[str, Any], doctor_id: str) -> Optional[dict]:
    return store[DOCTORS].get(doctor_id)


def get_doctors(
    store: dict[str, Any],
    search: str = None,
    specialization: str = None,
    status: str = None,
    sort_by: str = "last_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[DOCTORS].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("specialization", "").lower()
        ]
    
    # Filter by specialization
    if specialization:
        items = [i for i in items if i.get("specialization") == specialization]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "specialization":
        items.sort(key=lambda i: i.get("specialization", "").lower(), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("last_name", "").lower(), reverse=reverse)
    
    # Paginate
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
    record = store[DOCTORS].get(doctor_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if changing email
    if "email" in update_data:
        for did, doctor in store[DOCTORS].items():
            if did != doctor_id and doctor["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    # Check license number uniqueness if changing
    if "license_number" in update_data:
        for did, doctor in store[DOCTORS].items():
            if did != doctor_id and doctor["license_number"] == update_data["license_number"]:
                return {"error": "License number already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_doctor(store: dict[str, Any], doctor_id: str):
    if doctor_id not in store[DOCTORS]:
        return None
    
    # Check for future appointments
    today = date.today()
    for appt in store[APPOINTMENTS].values():
        if appt.get("doctor_id") == doctor_id:
            appt_date = appt.get("appointment_date")
            if isinstance(appt_date, date) and appt_date >= today:
                return {"error": "Cannot delete doctor with future appointments"}
    
    del store[DOCTORS][doctor_id]
    return True


# Appointment Functions
def _check_time_conflict(store: dict[str, Any], doctor_id: str, appt_date: date, appt_time: str, duration: int, exclude_id: str = None) -> bool:
    """Check if there's a time conflict for the doctor on the given date."""
    # Parse appointment time
    try:
        hour, minute = map(int, appt_time.split(":"))
        start_minutes = hour * 60 + minute
        end_minutes = start_minutes + duration
    except:
        return False
    
    for appt_id, appt in store[APPOINTMENTS].items():
        if exclude_id and appt_id == exclude_id:
            continue
        if appt.get("doctor_id") != doctor_id:
            continue
        if appt.get("appointment_date") != appt_date:
            continue
        if appt.get("status") in ["cancelled", "no_show"]:
            continue
        
        try:
            existing_hour, existing_minute = map(int, appt["appointment_time"].split(":"))
            existing_start = existing_hour * 60 + existing_minute
            existing_end = existing_start + appt.get("duration_minutes", 30)
        except:
            continue
        
        # Check overlap
        if not (end_minutes <= existing_start or start_minutes >= existing_end):
            return True
    
    return False


def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    # Validate patient exists
    if data.patient_id not in store[PATIENTS]:
        return {"error": "Patient not found"}
    
    # Validate doctor exists
    if data.doctor_id not in store[DOCTORS]:
        return {"error": "Doctor not found"}
    
    # Check for time conflicts
    if _check_time_conflict(store, data.doctor_id, data.appointment_date, data.appointment_time, data.duration_minutes):
        return {"error": "Time conflict with existing appointment"}
    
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
    store[APPOINTMENTS][record_id] = record
    return record


def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    appt = store[APPOINTMENTS].get(appointment_id)
    if appt:
        appt["patient_name"] = _get_patient_name(store, appt["patient_id"])
        appt["doctor_name"] = _get_doctor_name(store, appt["doctor_id"])
    return appt


def get_appointments(
    store: dict[str, Any],
    patient_id: str = None,
    doctor_id: str = None,
    status: str = None,
    date_from: str = None,
    date_to: str = None,
    sort_by: str = "appointment_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[APPOINTMENTS].values())
    
    # Add names
    for item in items:
        item["patient_name"] = _get_patient_name(store, item["patient_id"])
        item["doctor_name"] = _get_doctor_name(store, item["doctor_id"])
    
    # Filter by patient_id
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by doctor_id
    if doctor_id:
        items = [i for i in items if i.get("doctor_id") == doctor_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by date range
    if date_from:
        try:
            from_date = date.fromisoformat(date_from)
            items = [i for i in items if i.get("appointment_date") and i["appointment_date"] >= from_date]
        except:
            pass
    
    if date_to:
        try:
            to_date = date.fromisoformat(date_to)
            items = [i for i in items if i.get("appointment_date") and i["appointment_date"] <= to_date]
        except:
            pass
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: (i.get("appointment_date") or date.min, i.get("appointment_time", "")), reverse=reverse)
    
    # Paginate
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
    record = store[APPOINTMENTS].get(appointment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check time conflict if date/time/duration is changing
    new_date = update_data.get("appointment_date", record["appointment_date"])
    new_time = update_data.get("appointment_time", record["appointment_time"])
    new_duration = update_data.get("duration_minutes", record["duration_minutes"])
    
    if "appointment_date" in update_data or "appointment_time" in update_data or "duration_minutes" in update_data:
        if _check_time_conflict(store, record["doctor_id"], new_date, new_time, new_duration, exclude_id=appointment_id):
            return {"error": "Time conflict with existing appointment"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    record["doctor_name"] = _get_doctor_name(store, record["doctor_id"])
    return record


def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    if appointment_id not in store[APPOINTMENTS]:
        return False
    del store[APPOINTMENTS][appointment_id]
    return True


# Medical Record Functions
def create_medical_record(store: dict[str, Any], data: MedicalRecordCreate) -> dict:
    # Validate patient exists
    if data.patient_id not in store[PATIENTS]:
        return {"error": "Patient not found"}
    
    # Validate doctor exists
    if data.doctor_id not in store[DOCTORS]:
        return {"error": "Doctor not found"}
    
    # Validate appointment if provided
    if data.appointment_id and data.appointment_id not in store[APPOINTMENTS]:
        return {"error": "Appointment not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "record_number": _next_record_number(store),
        **data.model_dump(),
        "patient_name": _get_patient_name(store, data.patient_id),
        "doctor_name": _get_doctor_name(store, data.doctor_id),
        "created_at": now,
        "updated_at": now,
    }
    store[MEDICAL_RECORDS][record_id] = record
    return record


def get_medical_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store[MEDICAL_RECORDS].get(record_id)
    if record:
        record["patient_name"] = _get_patient_name(store, record["patient_id"])
        record["doctor_name"] = _get_doctor_name(store, record["doctor_id"])
    return record


def get_medical_records(
    store: dict[str, Any],
    patient_id: str = None,
    doctor_id: str = None,
    record_type: str = None,
    date_from: str = None,
    date_to: str = None,
    sort_by: str = "record_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[MEDICAL_RECORDS].values())
    
    # Add names
    for item in items:
        item["patient_name"] = _get_patient_name(store, item["patient_id"])
        item["doctor_name"] = _get_doctor_name(store, item["doctor_id"])
    
    # Filter by patient_id
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by doctor_id
    if doctor_id:
        items = [i for i in items if i.get("doctor_id") == doctor_id]
    
    # Filter by record_type
    if record_type:
        items = [i for i in items if i.get("record_type") == record_type]
    
    # Filter by date range
    if date_from:
        try:
            from_date = date.fromisoformat(date_from)
            items = [i for i in items if i.get("record_date") and i["record_date"] >= from_date]
        except:
            pass
    
    if date_to:
        try:
            to_date = date.fromisoformat(date_to)
            items = [i for i in items if i.get("record_date") and i["record_date"] <= to_date]
        except:
            pass
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "record_type":
        items.sort(key=lambda i: i.get("record_type", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("record_date") or date.min, reverse=reverse)
    
    # Paginate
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


def update_medical_record(store: dict[str, Any], record_id: str, data: MedicalRecordUpdate) -> Optional[dict]:
    record = store[MEDICAL_RECORDS].get(record_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    record["doctor_name"] = _get_doctor_name(store, record["doctor_id"])
    return record


def delete_medical_record(store: dict[str, Any], record_id: str) -> bool:
    if record_id not in store[MEDICAL_RECORDS]:
        return False
    del store[MEDICAL_RECORDS][record_id]
    return True


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    patients = list(store[PATIENTS].values())
    doctors = list(store[DOCTORS].values())
    appointments = list(store[APPOINTMENTS].values())
    
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    week_end = week_start + timedelta(days=6)
    
    total_patients = len(patients)
    active_patients = sum(1 for p in patients if p.get("status") == "active")
    
    total_doctors = len(doctors)
    available_doctors = sum(1 for d in doctors if d.get("status") == "available")
    
    todays_appointments = sum(1 for a in appointments if a.get("appointment_date") == today)
    pending_appointments = sum(1 for a in appointments if a.get("status") in ["scheduled", "confirmed"])
    
    completed_this_week = sum(
        1 for a in appointments
        if a.get("status") == "completed"
        and a.get("appointment_date")
        and week_start <= a["appointment_date"] <= week_end
    )
    
    # Recent appointments - last 5 sorted by date desc
    recent = sorted(
        appointments,
        key=lambda a: (a.get("appointment_date") or date.min, a.get("appointment_time", "")),
        reverse=True
    )[:5]
    
    # Add names to recent appointments
    for appt in recent:
        appt["patient_name"] = _get_patient_name(store, appt["patient_id"])
        appt["doctor_name"] = _get_doctor_name(store, appt["doctor_id"])
    
    return {
        "total_patients": total_patients,
        "active_patients": active_patients,
        "total_doctors": total_doctors,
        "available_doctors": available_doctors,
        "todays_appointments": todays_appointments,
        "pending_appointments": pending_appointments,
        "completed_appointments_this_week": completed_this_week,
        "recent_appointments": recent
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[PATIENTS]:
        return  # Already seeded
    
    today = date.today()
    
    # Create patients
    from src.schemas import PatientCreate
    patients_data = [
        PatientCreate(
            first_name="John",
            last_name="Smith",
            date_of_birth=date(1985, 3, 15),
            gender="male",
            phone="+1-555-0101",
            email="john.smith@email.com",
            address="123 Oak Street, Springfield, IL 62701",
            blood_type="A+",
            allergies="Penicillin",
            emergency_contact_name="Jane Smith",
            emergency_contact_phone="+1-555-0102",
            insurance_provider="BlueCross BlueShield",
            insurance_number="BCB123456789"
        ),
        PatientCreate(
            first_name="Emily",
            last_name="Johnson",
            date_of_birth=date(1992, 7, 22),
            gender="female",
            phone="+1-555-0103",
            email="emily.johnson@email.com",
            address="456 Maple Avenue, Springfield, IL 62702",
            blood_type="O-",
            allergies="None",
            emergency_contact_name="Michael Johnson",
            emergency_contact_phone="+1-555-0104",
            insurance_provider="Aetna",
            insurance_number="AET987654321"
        ),
        PatientCreate(
            first_name="Robert",
            last_name="Williams",
            date_of_birth=date(1978, 11, 8),
            gender="male",
            phone="+1-555-0105",
            email="robert.williams@email.com",
            address="789 Pine Road, Springfield, IL 62703",
            blood_type="B+",
            allergies="Sulfa drugs, Latex",
            emergency_contact_name="Sarah Williams",
            emergency_contact_phone="+1-555-0106",
            insurance_provider="United Healthcare",
            insurance_number="UHC456789123"
        ),
        PatientCreate(
            first_name="Maria",
            last_name="Garcia",
            date_of_birth=date(2001, 4, 30),
            gender="female",
            phone="+1-555-0107",
            email="maria.garcia@email.com",
            address="321 Elm Court, Springfield, IL 62704",
            blood_type="AB+",
            emergency_contact_name="Carlos Garcia",
            emergency_contact_phone="+1-555-0108",
            insurance_provider="Cigna",
            insurance_number="CIG321654987"
        )
    ]
    
    patient_ids = []
    for pdata in patients_data:
        result = create_patient(store, pdata)
        patient_ids.append(result["id"])
    
    # Create doctors
    from src.schemas import DoctorCreate
    doctors_data = [
        DoctorCreate(
            first_name="Sarah",
            last_name="Chen",
            specialization="cardiology",
            phone="+1-555-0201",
            email="dr.chen@hospital.com",
            license_number="MD-IL-12345",
            office_number="A-101",
            consultation_fee=150.00
        ),
        DoctorCreate(
            first_name="Michael",
            last_name="Thompson",
            specialization="general_practice",
            phone="+1-555-0202",
            email="dr.thompson@hospital.com",
            license_number="MD-IL-23456",
            office_number="B-205",
            consultation_fee=100.00
        ),
        DoctorCreate(
            first_name="Lisa",
            last_name="Patel",
            specialization="neurology",
            phone="+1-555-0203",
            email="dr.patel@hospital.com",
            license_number="MD-IL-34567",
            office_number="C-312",
            consultation_fee=200.00
        ),
        DoctorCreate(
            first_name="James",
            last_name="Wilson",
            specialization="orthopedics",
            phone="+1-555-0204",
            email="dr.wilson@hospital.com",
            license_number="MD-IL-45678",
            office_number="D-108",
            consultation_fee=175.00
        )
    ]
    
    doctor_ids = []
    for ddata in doctors_data:
        result = create_doctor(store, ddata)
        doctor_ids.append(result["id"])
    
    # Create appointments
    from src.schemas import AppointmentCreate
    appointments_data = [
        AppointmentCreate(
            patient_id=patient_ids[0],
            doctor_id=doctor_ids[0],
            appointment_date=today,
            appointment_time="09:00",
            duration_minutes=30,
            reason="Annual cardiac checkup",
            notes="Patient has family history of heart disease"
        ),
        AppointmentCreate(
            patient_id=patient_ids[1],
            doctor_id=doctor_ids[1],
            appointment_date=today,
            appointment_time="10:30",
            duration_minutes=20,
            reason="Flu symptoms",
            notes="Fever for 3 days"
        ),
        AppointmentCreate(
            patient_id=patient_ids[2],
            doctor_id=doctor_ids[2],
            appointment_date=today + timedelta(days=1),
            appointment_time="14:00",
            duration_minutes=45,
            reason="Chronic headaches evaluation",
            notes="Headaches occurring for past 2 months"
        ),
        AppointmentCreate(
            patient_id=patient_ids[3],
            doctor_id=doctor_ids[3],
            appointment_date=today + timedelta(days=2),
            appointment_time="11:00",
            duration_minutes=30,
            reason="Knee pain consultation",
            notes="Sports injury from basketball"
        ),
        AppointmentCreate(
            patient_id=patient_ids[0],
            doctor_id=doctor_ids[1],
            appointment_date=today - timedelta(days=7),
            appointment_time="15:00",
            duration_minutes=20,
            reason="Follow-up visit",
            notes="Blood pressure monitoring"
        )
    ]
    
    appointment_ids = []
    for adata in appointments_data:
        result = create_appointment(store, adata)
        if "id" in result:
            appointment_ids.append(result["id"])
    
    # Mark the past appointment as completed
    if appointment_ids:
        from src.schemas import AppointmentUpdate
        update_appointment(store, appointment_ids[-1], AppointmentUpdate(status="completed"))
    
    # Create medical records
    from src.schemas import MedicalRecordCreate
    records_data = [
        MedicalRecordCreate(
            patient_id=patient_ids[0],
            doctor_id=doctor_ids[1],
            appointment_id=appointment_ids[-1] if appointment_ids else None,
            record_type="consultation",
            record_date=today - timedelta(days=7),
            diagnosis="Hypertension - Stage 1",
            symptoms="Elevated blood pressure readings",
            treatment="Lifestyle modifications, low sodium diet",
            prescription="Lisinopril 10mg daily",
            notes="Follow up in 4 weeks"
        ),
        MedicalRecordCreate(
            patient_id=patient_ids[1],
            doctor_id=doctor_ids[1],
            record_type="diagnosis",
            record_date=today - timedelta(days=14),
            diagnosis="Seasonal allergies",
            symptoms="Runny nose, sneezing, itchy eyes",
            treatment="Antihistamines",
            prescription="Cetirizine 10mg as needed",
            notes="Symptoms typically worse in spring"
        ),
        MedicalRecordCreate(
            patient_id=patient_ids[2],
            doctor_id=doctor_ids[2],
            record_type="lab_result",
            record_date=today - timedelta(days=21),
            diagnosis="Normal MRI results",
            symptoms="Recurring headaches",
            treatment="Continue pain management",
            notes="No structural abnormalities found on brain MRI"
        ),
        MedicalRecordCreate(
            patient_id=patient_ids[3],
            doctor_id=doctor_ids[3],
            record_type="procedure",
            record_date=today - timedelta(days=30),
            diagnosis="ACL sprain - Grade 1",
            symptoms="Knee pain and swelling",
            treatment="Physical therapy, rest, ice application",
            prescription="Ibuprofen 400mg as needed for pain",
            notes="X-ray shows no fracture. Recommend follow-up if pain persists."
        )
    ]
    
    for rdata in records_data:
        create_medical_record(store, rdata)