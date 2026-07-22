import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException

from src.schemas import (
    PatientCreateRequest, PatientUpdateRequest,
    AppointmentCreateRequest, AppointmentUpdateRequest,
    ClinicianCreateRequest, ClinicianUpdateRequest,
    MedicalRecordCreateRequest, MedicalRecordUpdateRequest
)

# Collection keys
PATIENTS_COLLECTION = "patients"
APPOINTMENTS_COLLECTION = "appointments"
CLINICIANS_COLLECTION = "clinicians"
MEDICAL_RECORDS_COLLECTION = "medical_records"

# Utility functions
def _next_patient_number(store: dict[str, Any]) -> str:
    count = len(store[PATIENTS_COLLECTION])
    return f"PAT-{count + 1:03d}"

def _next_appointment_number(store: dict[str, Any]) -> str:
    count = len(store[APPOINTMENTS_COLLECTION])
    return f"APT-{count + 1:03d}"

def _next_employee_number(store: dict[str, Any]) -> str:
    count = len(store[CLINICIANS_COLLECTION])
    return f"EMP-{count + 1:03d}"

def _get_patient_name(store: dict[str, Any], patient_id: str) -> str:
    patient = store[PATIENTS_COLLECTION].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}"
    return "Unknown Patient"

def _get_clinician_name(store: dict[str, Any], clinician_id: str) -> Optional[str]:
    if not clinician_id:
        return None
    clinician = store[CLINICIANS_COLLECTION].get(clinician_id)
    if clinician:
        return f"{clinician['first_name']} {clinician['last_name']}"
    return "Unknown Clinician"

def _validate_appointment_time_conflict(store: dict[str, Any], clinician_id: str, appointment_date: date, appointment_time: str, exclude_id: str = None) -> bool:
    """Check if clinician has conflicting appointment at the same date/time"""
    for appt_id, appt in store[APPOINTMENTS_COLLECTION].items():
        if (exclude_id and appt_id == exclude_id) or appt.get("status") == "cancelled":
            continue
        if (appt["clinician_id"] == clinician_id and 
            appt["appointment_date"] == appointment_date and 
            appt["appointment_time"] == appointment_time):
            return True
    return False

def _validate_operating_hours(appointment_time: str) -> bool:
    """Validate appointment is within operating hours (09:00-17:00)"""
    try:
        hour, minute = map(int, appointment_time.split(":"))
        return 9 <= hour <= 17
    except:
        return False

# Patient CRUD operations
def create_patient(store: dict[str, Any], data: PatientCreateRequest) -> dict:
    # Check email uniqueness
    for patient in store[PATIENTS_COLLECTION].values():
        if patient["email"].lower() == data.email.lower():
            raise HTTPException(status_code=422, detail="Email already exists")
    
    # Validate age (at least 1 year old)
    today = date.today()
    if data.date_of_birth > today - timedelta(days=365):
        raise HTTPException(status_code=422, detail="Patient must be at least 1 year old")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "patient_number": _next_patient_number(store),
        "status": "active",
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[PATIENTS_COLLECTION][record_id] = record
    return record

def get_patients(store: dict[str, Any], search: str = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PATIENTS_COLLECTION].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            item for item in items 
            if (search_lower in item.get("first_name", "").lower() or
                search_lower in item.get("last_name", "").lower() or
                search_lower in item.get("email", "").lower() or
                search_lower in item.get("patient_number", "").lower())
        ]

    # Status filter
    if status:
        items = [item for item in items if item.get("status") == status]

    # Sort by created_at descending
    items.sort(key=lambda x: x.get("created_at") or "", reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "patients": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[PATIENTS_COLLECTION].get(patient_id)

def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdateRequest) -> Optional[dict]:
    record = store[PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being updated
    if "email" in update_data:
        for pid, patient in store[PATIENTS_COLLECTION].items():
            if pid != patient_id and patient["email"].lower() == update_data["email"].lower():
                raise HTTPException(status_code=422, detail="Email already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    if patient_id not in store[PATIENTS_COLLECTION]:
        return False
    
    # Delete related medical records
    records_to_delete = [
        record_id for record_id, record in store[MEDICAL_RECORDS_COLLECTION].items()
        if record["patient_id"] == patient_id
    ]
    for record_id in records_to_delete:
        del store[MEDICAL_RECORDS_COLLECTION][record_id]
    
    # Set patient_id to null on related appointments (cancel them)
    for appt in store[APPOINTMENTS_COLLECTION].values():
        if appt["patient_id"] == patient_id:
            appt["status"] = "cancelled"
    
    del store[PATIENTS_COLLECTION][patient_id]
    return True

# Appointment CRUD operations
def create_appointment(store: dict[str, Any], data: AppointmentCreateRequest) -> dict:
    # Validate patient exists
    if data.patient_id not in store[PATIENTS_COLLECTION]:
        raise HTTPException(status_code=422, detail="Patient not found")
    
    # Validate clinician exists
    if data.clinician_id not in store[CLINICIANS_COLLECTION]:
        raise HTTPException(status_code=422, detail="Clinician not found")
    
    # Validate operating hours
    if not _validate_operating_hours(data.appointment_time):
        raise HTTPException(status_code=422, detail="Appointment must be between 09:00-17:00")
    
    # Validate future date
    if data.appointment_date < date.today():
        raise HTTPException(status_code=422, detail="Appointment must be in the future")
    
    # Check time conflicts
    if _validate_appointment_time_conflict(store, data.clinician_id, data.appointment_date, data.appointment_time):
        raise HTTPException(status_code=422, detail="Clinician has conflicting appointment at this time")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "appointment_number": _next_appointment_number(store),
        "status": "scheduled",
        "patient_name": _get_patient_name(store, data.patient_id),
        "clinician_name": _get_clinician_name(store, data.clinician_id),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[APPOINTMENTS_COLLECTION][record_id] = record
    return record

def get_appointments(store: dict[str, Any], patient_id: str = None, clinician_id: str = None, 
                    status: str = None, date_from: str = None, date_to: str = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[APPOINTMENTS_COLLECTION].values())

    # Apply filters
    if patient_id:
        items = [item for item in items if item.get("patient_id") == patient_id]
    
    if clinician_id:
        items = [item for item in items if item.get("clinician_id") == clinician_id]
    
    if status:
        items = [item for item in items if item.get("status") == status]
    
    if date_from:
        date_from_obj = date.fromisoformat(date_from)
        items = [item for item in items if item.get("appointment_date") >= date_from_obj]
    
    if date_to:
        date_to_obj = date.fromisoformat(date_to)
        items = [item for item in items if item.get("appointment_date") <= date_to_obj]

    # Sort by appointment_date and time
    items.sort(key=lambda x: (x.get("appointment_date") or date.min, x.get("appointment_time") or ""))

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "appointments": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    appointment = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if appointment:
        # Refresh computed names in case they've changed
        appointment["patient_name"] = _get_patient_name(store, appointment["patient_id"])
        appointment["clinician_name"] = _get_clinician_name(store, appointment["clinician_id"])
    return appointment

def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdateRequest) -> Optional[dict]:
    record = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate time conflicts if date/time is being updated
    if "appointment_date" in update_data or "appointment_time" in update_data:
        new_date = update_data.get("appointment_date", record["appointment_date"])
        new_time = update_data.get("appointment_time", record["appointment_time"])
        
        if not _validate_operating_hours(new_time):
            raise HTTPException(status_code=422, detail="Appointment must be between 09:00-17:00")
        
        if new_date < date.today():
            raise HTTPException(status_code=422, detail="Appointment must be in the future")
        
        if _validate_appointment_time_conflict(store, record["clinician_id"], new_date, new_time, appointment_id):
            raise HTTPException(status_code=422, detail="Clinician has conflicting appointment at this time")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Refresh computed names
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    record["clinician_name"] = _get_clinician_name(store, record["clinician_id"])
    
    return record

def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    if appointment_id not in store[APPOINTMENTS_COLLECTION]:
        return False
    del store[APPOINTMENTS_COLLECTION][appointment_id]
    return True

# Clinician CRUD operations
def create_clinician(store: dict[str, Any], data: ClinicianCreateRequest) -> dict:
    # Check email uniqueness
    for clinician in store[CLINICIANS_COLLECTION].values():
        if clinician["email"].lower() == data.email.lower():
            raise HTTPException(status_code=422, detail="Email already exists")
    
    # Check license number uniqueness
    for clinician in store[CLINICIANS_COLLECTION].values():
        if clinician["license_number"] == data.license_number:
            raise HTTPException(status_code=422, detail="License number already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "employee_number": _next_employee_number(store),
        "status": "active",
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[CLINICIANS_COLLECTION][record_id] = record
    return record

def get_clinicians(store: dict[str, Any], specialization: str = None, status: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CLINICIANS_COLLECTION].values())

    # Apply filters
    if specialization:
        items = [item for item in items if specialization.lower() in item.get("specialization", "").lower()]
    
    if status:
        items = [item for item in items if item.get("status") == status]

    # Sort by last_name, first_name
    items.sort(key=lambda x: (x.get("last_name", ""), x.get("first_name", "")))

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "clinicians": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_clinician(store: dict[str, Any], clinician_id: str) -> Optional[dict]:
    return store[CLINICIANS_COLLECTION].get(clinician_id)

def update_clinician(store: dict[str, Any], clinician_id: str, data: ClinicianUpdateRequest) -> Optional[dict]:
    record = store[CLINICIANS_COLLECTION].get(clinician_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being updated
    if "email" in update_data:
        for cid, clinician in store[CLINICIANS_COLLECTION].items():
            if cid != clinician_id and clinician["email"].lower() == update_data["email"].lower():
                raise HTTPException(status_code=422, detail="Email already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_clinician(store: dict[str, Any], clinician_id: str) -> bool:
    if clinician_id not in store[CLINICIANS_COLLECTION]:
        return False
    
    # Set clinician_id to None on related appointments and medical records
    for appt in store[APPOINTMENTS_COLLECTION].values():
        if appt["clinician_id"] == clinician_id:
            appt["clinician_id"] = None
            appt["clinician_name"] = None
    
    for record in store[MEDICAL_RECORDS_COLLECTION].values():
        if record["clinician_id"] == clinician_id:
            record["clinician_id"] = None
            record["clinician_name"] = None
    
    del store[CLINICIANS_COLLECTION][clinician_id]
    return True

# Medical Record CRUD operations
def create_medical_record(store: dict[str, Any], data: MedicalRecordCreateRequest) -> dict:
    # Validate patient exists
    if data.patient_id not in store[PATIENTS_COLLECTION]:
        raise HTTPException(status_code=422, detail="Patient not found")
    
    # Validate clinician exists if provided
    if data.clinician_id and data.clinician_id not in store[CLINICIANS_COLLECTION]:
        raise HTTPException(status_code=422, detail="Clinician not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "patient_name": _get_patient_name(store, data.patient_id),
        "clinician_name": _get_clinician_name(store, data.clinician_id) if data.clinician_id else None,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[MEDICAL_RECORDS_COLLECTION][record_id] = record
    return record

def get_medical_records(store: dict[str, Any], patient_id: str = None, record_type: str = None,
                       page: int = 1, page_size: int = 20) -> dict:
    items = list(store[MEDICAL_RECORDS_COLLECTION].values())

    # Apply filters
    if patient_id:
        items = [item for item in items if item.get("patient_id") == patient_id]
    
    if record_type:
        items = [item for item in items if item.get("record_type") == record_type]

    # Sort by date_recorded descending
    items.sort(key=lambda x: x.get("date_recorded") or date.min, reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "medical_records": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_medical_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store[MEDICAL_RECORDS_COLLECTION].get(record_id)
    if record:
        # Refresh computed names
        record["patient_name"] = _get_patient_name(store, record["patient_id"])
        record["clinician_name"] = _get_clinician_name(store, record["clinician_id"]) if record["clinician_id"] else None
    return record

def update_medical_record(store: dict[str, Any], record_id: str, data: MedicalRecordUpdateRequest) -> Optional[dict]:
    record = store[MEDICAL_RECORDS_COLLECTION].get(record_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Refresh computed names
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    record["clinician_name"] = _get_clinician_name(store, record["clinician_id"]) if record["clinician_id"] else None
    
    return record

def delete_medical_record(store: dict[str, Any], record_id: str) -> bool:
    if record_id not in store[MEDICAL_RECORDS_COLLECTION]:
        return False
    del store[MEDICAL_RECORDS_COLLECTION][record_id]
    return True

# Dashboard stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    patients = list(store[PATIENTS_COLLECTION].values())
    appointments = list(store[APPOINTMENTS_COLLECTION].values())
    clinicians = list(store[CLINICIANS_COLLECTION].values())
    
    today = date.today()
    
    return {
        "total_patients": len(patients),
        "active_patients": sum(1 for p in patients if p.get("status") == "active"),
        "total_appointments": len(appointments),
        "todays_appointments": sum(1 for a in appointments if a.get("appointment_date") == today),
        "completed_appointments": sum(1 for a in appointments if a.get("status") == "completed"),
        "cancelled_appointments": sum(1 for a in appointments if a.get("status") == "cancelled"),
        "total_clinicians": len(clinicians),
        "active_clinicians": sum(1 for c in clinicians if c.get("status") == "active")
    }

# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    # Only seed if collections are empty
    if store[PATIENTS_COLLECTION] or store[CLINICIANS_COLLECTION]:
        return
    
    # Create sample clinicians first
    clinician_data = [
        ClinicianCreateRequest(
            first_name="Dr. Sarah",
            last_name="Johnson",
            specialization="Cardiology",
            license_number="MD12345",
            phone="555-0101",
            email="sarah.johnson@hospital.com"
        ),
        ClinicianCreateRequest(
            first_name="Dr. Michael",
            last_name="Chen",
            specialization="Pediatrics",
            license_number="MD12346",
            phone="555-0102",
            email="michael.chen@hospital.com"
        ),
        ClinicianCreateRequest(
            first_name="Dr. Emily",
            last_name="Rodriguez",
            specialization="Orthopedics",
            license_number="MD12347",
            phone="555-0103",
            email="emily.rodriguez@hospital.com"
        )
    ]
    
    clinician_ids = []
    for clinician in clinician_data:
        created = create_clinician(store, clinician)
        clinician_ids.append(created["id"])
    
    # Create sample patients
    patient_data = [
        PatientCreateRequest(
            first_name="John",
            last_name="Smith",
            date_of_birth=date(1985, 6, 15),
            gender="male",
            phone="555-1001",
            email="john.smith@email.com",
            address="123 Main St, City, ST 12345",
            emergency_contact_name="Jane Smith",
            emergency_contact_phone="555-1002",
            insurance_number="INS123456"
        ),
        PatientCreateRequest(
            first_name="Mary",
            last_name="Johnson",
            date_of_birth=date(1992, 3, 22),
            gender="female",
            phone="555-1003",
            email="mary.johnson@email.com",
            address="456 Oak Ave, City, ST 12345",
            emergency_contact_name="Bob Johnson",
            emergency_contact_phone="555-1004",
            insurance_number="INS123457"
        ),
        PatientCreateRequest(
            first_name="David",
            last_name="Brown",
            date_of_birth=date(1978, 11, 8),
            gender="male",
            phone="555-1005",
            email="david.brown@email.com",
            address="789 Pine Rd, City, ST 12345"
        )
    ]
    
    patient_ids = []
    for patient in patient_data:
        created = create_patient(store, patient)
        patient_ids.append(created["id"])
    
    # Create sample appointments
    tomorrow = date.today() + timedelta(days=1)
    next_week = date.today() + timedelta(days=7)
    
    appointment_data = [
        AppointmentCreateRequest(
            patient_id=patient_ids[0],
            clinician_id=clinician_ids[0],
            appointment_date=tomorrow,
            appointment_time="10:00",
            duration_minutes=30,
            reason="Annual cardiac checkup",
            notes="Patient reports occasional chest tightness"
        ),
        AppointmentCreateRequest(
            patient_id=patient_ids[1],
            clinician_id=clinician_ids[1],
            appointment_date=next_week,
            appointment_time="14:30",
            duration_minutes=45,
            reason="Child wellness visit",
            notes="6-month checkup for infant"
        )
    ]
    
    for appointment in appointment_data:
        create_appointment(store, appointment)
    
    # Create sample medical records
    medical_record_data = [
        MedicalRecordCreateRequest(
            patient_id=patient_ids[0],
            clinician_id=clinician_ids[0],
            record_type="allergy",
            title="Penicillin Allergy",
            content="Patient has severe allergic reaction to penicillin. Experiences hives and difficulty breathing.",
            severity="high",
            date_recorded=date.today() - timedelta(days=30)
        ),
        MedicalRecordCreateRequest(
            patient_id=patient_ids[1],
            clinician_id=clinician_ids[1],
            record_type="clinical_note",
            title="Well Child Visit",
            content="Patient is meeting all developmental milestones. Growth charts within normal range.",
            severity="low",
            date_recorded=date.today() - timedelta(days=14)
        )
    ]
    
    for record in medical_record_data:
        create_medical_record(store, record)