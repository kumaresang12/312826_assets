import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    PatientRequest, PatientUpdate,
    AppointmentRequest, AppointmentUpdate,
    MedicalRecordRequest, MedicalRecordUpdate
)
from src.database import get_store

PATIENTS_COLLECTION = "patients"
APPOINTMENTS_COLLECTION = "appointments"
MEDICAL_RECORDS_COLLECTION = "medical_records"

def _next_mrn(store: dict[str, Any]) -> str:
    """Generate next MRN in format MRN-XXXXXX."""
    count = len(store[PATIENTS_COLLECTION])
    return f"MRN-{count + 1:06d}"

def _get_patient_name(store: dict[str, Any], patient_id: str) -> str:
    """Get patient full name by ID."""
    patient = store[PATIENTS_COLLECTION].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}"
    return ""

def _validate_email_unique(store: dict[str, Any], email: str, exclude_id: str = None) -> None:
    """Validate email is unique among active patients."""
    for patient_id, patient in store[PATIENTS_COLLECTION].items():
        if patient_id != exclude_id and patient.get('email') == email and patient.get('status') == 'active':
            raise HTTPException(status_code=422, detail="Email already exists for another active patient")

def _validate_patient_exists(store: dict[str, Any], patient_id: str) -> None:
    """Validate patient exists."""
    if patient_id not in store[PATIENTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Patient not found")

# Patient functions
def create_patient(store: dict[str, Any], data: PatientRequest) -> dict:
    _validate_email_unique(store, data.email)
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "mrn": _next_mrn(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[PATIENTS_COLLECTION][record_id] = record
    return record

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[PATIENTS_COLLECTION].get(patient_id)

def get_patients(store: dict[str, Any], search: str = None, status: str = None,
                sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PATIENTS_COLLECTION].values())

    # Search by name, MRN, or phone
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower() or
            search_lower in str(i.get('mrn', '')).lower() or
            search_lower in str(i.get('phone', '')).lower()
        )]

    # Filter by status
    if status:
        items = [i for i in items if i.get('status') == status]

    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: f"{i.get('first_name', '')} {i.get('last_name', '')}", reverse=reverse)
    elif sort_by == "last_visit":
        # For demo, use created_at as last_visit
        items.sort(key=lambda i: i.get('created_at', ''), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by, ''), reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_patient(store: dict[str, Any], patient_id: str, data: PatientRequest) -> Optional[dict]:
    record = store[PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return None
    
    # Validate email uniqueness if changed
    if data.email != record.get('email'):
        _validate_email_unique(store, data.email, patient_id)
    
    # Update all fields except id, mrn, created_at
    update_data = data.model_dump()
    for field, value in update_data.items():
        if field not in ['id', 'mrn', 'created_at']:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    if patient_id not in store[PATIENTS_COLLECTION]:
        return False
    
    # Soft delete by setting status to inactive
    record = store[PATIENTS_COLLECTION][patient_id]
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    
    # Cancel future appointments
    now = datetime.utcnow()
    for appointment in store[APPOINTMENTS_COLLECTION].values():
        if (appointment.get('patient_id') == patient_id and 
            appointment.get('appointment_datetime') and
            datetime.fromisoformat(appointment['appointment_datetime'].replace('Z', '+00:00')) > now):
            appointment['status'] = 'cancelled'
            appointment['updated_at'] = now
    
    return True

# Appointment functions
def create_appointment(store: dict[str, Any], data: AppointmentRequest) -> dict:
    _validate_patient_exists(store, data.patient_id)
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "patient_name": _get_patient_name(store, data.patient_id),
        "created_at": now,
        "updated_at": now,
    }
    store[APPOINTMENTS_COLLECTION][record_id] = record
    return record

def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    appointment = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if appointment:
        # Ensure patient_name is current
        appointment["patient_name"] = _get_patient_name(store, appointment.get('patient_id', ''))
    return appointment

def get_appointments(store: dict[str, Any], patient_id: str = None, 
                    date_from: date = None, date_to: date = None, status: str = None,
                    sort_by: str = "appointment_datetime", order: str = "asc",
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[APPOINTMENTS_COLLECTION].values())

    # Add current patient_name to all items
    for item in items:
        item["patient_name"] = _get_patient_name(store, item.get('patient_id', ''))

    # Filter by patient_id
    if patient_id:
        items = [i for i in items if i.get('patient_id') == patient_id]

    # Filter by date range
    if date_from or date_to:
        filtered_items = []
        for item in items:
            apt_datetime = item.get('appointment_datetime')
            if apt_datetime:
                apt_date = datetime.fromisoformat(str(apt_datetime).replace('Z', '+00:00')).date()
                if date_from and apt_date < date_from:
                    continue
                if date_to and apt_date > date_to:
                    continue
            filtered_items.append(item)
        items = filtered_items

    # Filter by status
    if status:
        items = [i for i in items if i.get('status') == status]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by, ''), reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentRequest) -> Optional[dict]:
    record = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not record:
        return None
    
    # Validate patient_id if changed
    if data.patient_id != record.get('patient_id'):
        _validate_patient_exists(store, data.patient_id)
    
    # Update fields
    update_data = data.model_dump()
    for field, value in update_data.items():
        if field not in ['id', 'created_at']:
            record[field] = value
    
    record["patient_name"] = _get_patient_name(store, data.patient_id)
    record["updated_at"] = datetime.utcnow()
    return record

def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    if appointment_id not in store[APPOINTMENTS_COLLECTION]:
        return False
    del store[APPOINTMENTS_COLLECTION][appointment_id]
    return True

# Medical Record functions
def create_medical_record(store: dict[str, Any], data: MedicalRecordRequest) -> dict:
    _validate_patient_exists(store, data.patient_id)
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "patient_name": _get_patient_name(store, data.patient_id),
        "created_at": now,
        "updated_at": now,
    }
    store[MEDICAL_RECORDS_COLLECTION][record_id] = record
    return record

def get_medical_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store[MEDICAL_RECORDS_COLLECTION].get(record_id)
    if record:
        # Ensure patient_name is current
        record["patient_name"] = _get_patient_name(store, record.get('patient_id', ''))
    return record

def get_medical_records(store: dict[str, Any], patient_id: str = None, record_type: str = None,
                       date_from: date = None, date_to: date = None,
                       sort_by: str = "record_date", order: str = "desc",
                       page: int = 1, page_size: int = 20) -> dict:
    items = list(store[MEDICAL_RECORDS_COLLECTION].values())

    # Add current patient_name to all items
    for item in items:
        item["patient_name"] = _get_patient_name(store, item.get('patient_id', ''))

    # Filter by patient_id
    if patient_id:
        items = [i for i in items if i.get('patient_id') == patient_id]

    # Filter by record_type
    if record_type:
        items = [i for i in items if i.get('record_type') == record_type]

    # Filter by date range
    if date_from or date_to:
        filtered_items = []
        for item in items:
            record_date = item.get('record_date')
            if record_date:
                if isinstance(record_date, str):
                    record_date = datetime.fromisoformat(record_date).date()
                if date_from and record_date < date_from:
                    continue
                if date_to and record_date > date_to:
                    continue
            filtered_items.append(item)
        items = filtered_items

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by, ''), reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_medical_record(store: dict[str, Any], record_id: str, data: MedicalRecordRequest) -> Optional[dict]:
    record = store[MEDICAL_RECORDS_COLLECTION].get(record_id)
    if not record:
        return None
    
    # Validate patient_id if changed
    if data.patient_id != record.get('patient_id'):
        _validate_patient_exists(store, data.patient_id)
    
    # Update fields except id, record_date (immutable for audit), created_at
    update_data = data.model_dump()
    for field, value in update_data.items():
        if field not in ['id', 'record_date', 'created_at']:
            record[field] = value
    
    record["patient_name"] = _get_patient_name(store, data.patient_id)
    record["updated_at"] = datetime.utcnow()
    return record

def delete_medical_record(store: dict[str, Any], record_id: str) -> bool:
    if record_id not in store[MEDICAL_RECORDS_COLLECTION]:
        return False
    del store[MEDICAL_RECORDS_COLLECTION][record_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[PATIENTS_COLLECTION]:
        return  # Already seeded

    # Create sample patients
    from src.schemas import PatientRequest, AppointmentRequest, MedicalRecordRequest
    
    patients_data = [
        PatientRequest(
            first_name="John",
            last_name="Smith",
            date_of_birth=date(1985, 3, 15),
            gender="male",
            phone="555-0101",
            email="john.smith@email.com",
            address="123 Main St, Anytown, ST 12345",
            emergency_contact_name="Jane Smith",
            emergency_contact_phone="555-0102",
            insurance_provider="Blue Cross",
            insurance_number="BC123456789",
            allergies="Penicillin",
            medical_history="Hypertension, diagnosed 2020",
            status="active"
        ),
        PatientRequest(
            first_name="Maria",
            last_name="Garcia",
            date_of_birth=date(1992, 8, 22),
            gender="female",
            phone="555-0201",
            email="maria.garcia@email.com",
            address="456 Oak Ave, Somewhere, ST 67890",
            emergency_contact_name="Carlos Garcia",
            emergency_contact_phone="555-0202",
            insurance_provider="Aetna",
            insurance_number="AE987654321",
            allergies="None known",
            medical_history="No significant medical history",
            status="active"
        ),
        PatientRequest(
            first_name="Robert",
            last_name="Johnson",
            date_of_birth=date(1978, 11, 5),
            gender="male",
            phone="555-0301",
            email="robert.johnson@email.com",
            address="789 Pine Rd, Elsewhere, ST 11111",
            emergency_contact_name="Susan Johnson",
            emergency_contact_phone="555-0302",
            insurance_provider="Cigna",
            insurance_number="CG111222333",
            allergies="Shellfish, Latex",
            medical_history="Diabetes Type 2, Asthma",
            status="active"
        )
    ]
    
    created_patients = []
    for patient_data in patients_data:
        patient = create_patient(store, patient_data)
        created_patients.append(patient)

    # Create sample appointments
    today = date.today()
    appointments_data = [
        AppointmentRequest(
            patient_id=created_patients[0]["id"],
            appointment_datetime=datetime.combine(today + timedelta(days=7), datetime.min.time().replace(hour=9)),
            appointment_type="consultation",
            provider_name="Dr. Sarah Wilson",
            department="Internal Medicine",
            reason="Annual checkup",
            notes="Routine physical examination",
            status="scheduled"
        ),
        AppointmentRequest(
            patient_id=created_patients[1]["id"],
            appointment_datetime=datetime.combine(today + timedelta(days=3), datetime.min.time().replace(hour=14)),
            appointment_type="follow_up",
            provider_name="Dr. Michael Chen",
            department="Cardiology",
            reason="Blood pressure follow-up",
            notes="Monitor hypertension treatment",
            status="confirmed"
        ),
        AppointmentRequest(
            patient_id=created_patients[2]["id"],
            appointment_datetime=datetime.combine(today + timedelta(days=1), datetime.min.time().replace(hour=11)),
            appointment_type="lab_test",
            provider_name="Dr. Jennifer Adams",
            department="Laboratory",
            reason="Diabetes monitoring",
            notes="HbA1c and glucose levels",
            status="scheduled"
        )
    ]
    
    for appointment_data in appointments_data:
        create_appointment(store, appointment_data)

    # Create sample medical records
    records_data = [
        MedicalRecordRequest(
            patient_id=created_patients[0]["id"],
            record_type="consultation",
            record_date=today - timedelta(days=30),
            provider_name="Dr. Sarah Wilson",
            department="Internal Medicine",
            description="Patient presented for annual physical. Overall health good. Blood pressure slightly elevated.",
            diagnosis_codes="Z00.00",
            medications="Lisinopril 10mg daily",
            follow_up_required=True,
            follow_up_date=today + timedelta(days=90)
        ),
        MedicalRecordRequest(
            patient_id=created_patients[1]["id"],
            record_type="lab_result",
            record_date=today - timedelta(days=14),
            provider_name="Dr. Michael Chen",
            department="Laboratory",
            description="Complete metabolic panel results",
            lab_values="Glucose: 95 mg/dL, Cholesterol: 185 mg/dL, All other values within normal limits",
            follow_up_required=False
        ),
        MedicalRecordRequest(
            patient_id=created_patients[2]["id"],
            record_type="diagnosis",
            record_date=today - timedelta(days=60),
            provider_name="Dr. Jennifer Adams",
            department="Endocrinology",
            description="Diabetes management visit. Patient reports good glucose control.",
            diagnosis_codes="E11.9",
            medications="Metformin 500mg twice daily, Insulin glargine 20 units bedtime",
            follow_up_required=True,
            follow_up_date=today + timedelta(days=90)
        )
    ]
    
    for record_data in records_data:
        create_medical_record(store, record_data)