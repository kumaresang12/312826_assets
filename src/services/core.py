import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    PatientRequest, PatientUpdate,
    AppointmentRequest, AppointmentUpdate,
    MedicalRecordRequest, MedicalRecordUpdate
)
from src.database import get_store

# Collections
PATIENTS_COLLECTION = "patients"
PROVIDERS_COLLECTION = "providers"
APPOINTMENTS_COLLECTION = "appointments"
MEDICAL_RECORDS_COLLECTION = "medical_records"

# Patient functions
def _next_mrn(store: dict[str, Any]) -> str:
    count = len(store[PATIENTS_COLLECTION])
    return f"MRN-{count + 1000:04d}"

def create_patient(store: dict[str, Any], data: PatientRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "mrn": _next_mrn(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    if record["date_of_birth"]:
        record["date_of_birth"] = str(record["date_of_birth"])
    store[PATIENTS_COLLECTION][record_id] = record
    return record

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[PATIENTS_COLLECTION].get(patient_id)

def update_patient(store: dict[str, Any], patient_id: str, data: PatientRequest) -> Optional[dict]:
    record = store[PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump()
    if update_data.get("date_of_birth"):
        update_data["date_of_birth"] = str(update_data["date_of_birth"])
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def get_patients(
    store: dict[str, Any],
    search: str = None,
    insurance_carrier: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[PATIENTS_COLLECTION].values())
    
    # Search by name or MRN
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if (search_lower in str(i.get("first_name", "")).lower() or
                search_lower in str(i.get("last_name", "")).lower() or
                search_lower in str(i.get("mrn", "")).lower())
        ]
    
    # Filter by insurance carrier
    if insurance_carrier:
        items = [i for i in items if i.get("insurance_carrier") == insurance_carrier]
    
    # Sort by last_name, first_name
    items.sort(key=lambda i: (str(i.get("last_name", "")), str(i.get("first_name", ""))))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "patients": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

# Provider functions
def get_provider(store: dict[str, Any], provider_id: str) -> Optional[dict]:
    return store[PROVIDERS_COLLECTION].get(provider_id)

def get_providers(
    store: dict[str, Any],
    search: str = None,
    specialty: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[PROVIDERS_COLLECTION].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if (search_lower in str(i.get("first_name", "")).lower() or
                search_lower in str(i.get("last_name", "")).lower())
        ]
    
    # Filter by specialty
    if specialty:
        items = [i for i in items if i.get("specialty") == specialty]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by last_name, first_name
    items.sort(key=lambda i: (str(i.get("last_name", "")), str(i.get("first_name", ""))))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "providers": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

# Appointment functions
def _get_patient_name(store: dict[str, Any], patient_id: str) -> str:
    patient = store[PATIENTS_COLLECTION].get(patient_id, {})
    return f"{patient.get('first_name', '')} {patient.get('last_name', '')}".strip()

def _get_provider_name(store: dict[str, Any], provider_id: str) -> str:
    provider = store[PROVIDERS_COLLECTION].get(provider_id, {})
    title = provider.get('title', '')
    first = provider.get('first_name', '')
    last = provider.get('last_name', '')
    return f"{title} {first} {last}".strip()

def _check_provider_availability(store: dict[str, Any], provider_id: str, appointment_date: str, appointment_time: str, duration_minutes: int, exclude_id: str = None) -> bool:
    appointments = store[APPOINTMENTS_COLLECTION].values()
    
    # Convert appointment time to minutes for easier comparison
    time_parts = appointment_time.split(':')
    start_minutes = int(time_parts[0]) * 60 + int(time_parts[1])
    end_minutes = start_minutes + duration_minutes
    
    for appt in appointments:
        if (appt.get("provider_id") == provider_id and 
            appt.get("appointment_date") == appointment_date and
            appt.get("status") != "cancelled" and
            appt.get("id") != exclude_id):
            
            existing_time_parts = str(appt.get("appointment_time", "")).split(':')
            if len(existing_time_parts) == 2:
                existing_start = int(existing_time_parts[0]) * 60 + int(existing_time_parts[1])
                existing_end = existing_start + appt.get("duration_minutes", 0)
                
                # Check for overlap
                if not (end_minutes <= existing_start or start_minutes >= existing_end):
                    return False
    return True

def create_appointment(store: dict[str, Any], data: AppointmentRequest) -> dict:
    # Validate patient exists
    if not store[PATIENTS_COLLECTION].get(data.patient_id):
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate provider exists and is active
    provider = store[PROVIDERS_COLLECTION].get(data.provider_id)
    if not provider:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Provider not found")
    
    if provider.get("status") != "active":
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Provider is not active")
    
    # Check for conflicts
    appointment_date_str = str(data.appointment_date)
    if not _check_provider_availability(store, data.provider_id, appointment_date_str, data.appointment_time, data.duration_minutes):
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Provider is not available at this time")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "appointment_date": appointment_date_str,
        "status": "scheduled",
        "patient_name": _get_patient_name(store, data.patient_id),
        "provider_name": _get_provider_name(store, data.provider_id),
        "created_at": now,
        "updated_at": now,
    }
    store[APPOINTMENTS_COLLECTION][record_id] = record
    return record

def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    appointment = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if appointment:
        # Refresh computed names
        appointment["patient_name"] = _get_patient_name(store, appointment.get("patient_id", ""))
        appointment["provider_name"] = _get_provider_name(store, appointment.get("provider_id", ""))
    return appointment

def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentRequest) -> Optional[dict]:
    record = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not record:
        return None
    
    # Validate patient exists
    if not store[PATIENTS_COLLECTION].get(data.patient_id):
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate provider exists
    provider = store[PROVIDERS_COLLECTION].get(data.provider_id)
    if not provider:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Provider not found")
    
    # Check for conflicts if time/date changed
    appointment_date_str = str(data.appointment_date)
    if (data.appointment_date != record.get("appointment_date") or 
        data.appointment_time != record.get("appointment_time") or
        data.provider_id != record.get("provider_id")):
        
        if not _check_provider_availability(store, data.provider_id, appointment_date_str, data.appointment_time, data.duration_minutes, appointment_id):
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Provider is not available at this time")
    
    update_data = data.model_dump()
    update_data["appointment_date"] = appointment_date_str
    
    for field, value in update_data.items():
        record[field] = value
    
    record["patient_name"] = _get_patient_name(store, data.patient_id)
    record["provider_name"] = _get_provider_name(store, data.provider_id)
    record["updated_at"] = datetime.utcnow()
    return record

def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    record = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not record:
        return False
    
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    return True

def get_appointments(
    store: dict[str, Any],
    patient_id: str = None,
    provider_id: str = None,
    status: str = None,
    date_from: str = None,
    date_to: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[APPOINTMENTS_COLLECTION].values())
    
    # Refresh computed names
    for item in items:
        item["patient_name"] = _get_patient_name(store, item.get("patient_id", ""))
        item["provider_name"] = _get_provider_name(store, item.get("provider_id", ""))
    
    # Filter by patient_id
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by provider_id
    if provider_id:
        items = [i for i in items if i.get("provider_id") == provider_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by date range
    if date_from:
        items = [i for i in items if str(i.get("appointment_date", "")) >= date_from]
    
    if date_to:
        items = [i for i in items if str(i.get("appointment_date", "")) <= date_to]
    
    # Sort by appointment_date, appointment_time
    items.sort(key=lambda i: (str(i.get("appointment_date", "")), str(i.get("appointment_time", ""))))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "appointments": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

# Medical Record functions
def create_medical_record(store: dict[str, Any], data: MedicalRecordRequest) -> dict:
    # Validate patient exists
    if not store[PATIENTS_COLLECTION].get(data.patient_id):
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate provider exists
    if not store[PROVIDERS_COLLECTION].get(data.provider_id):
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Provider not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "visit_date": str(data.visit_date),
        "patient_name": _get_patient_name(store, data.patient_id),
        "provider_name": _get_provider_name(store, data.provider_id),
        "created_at": now,
        "updated_at": now,
    }
    store[MEDICAL_RECORDS_COLLECTION][record_id] = record
    return record

def get_medical_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store[MEDICAL_RECORDS_COLLECTION].get(record_id)
    if record:
        # Refresh computed names
        record["patient_name"] = _get_patient_name(store, record.get("patient_id", ""))
        record["provider_name"] = _get_provider_name(store, record.get("provider_id", ""))
    return record

def update_medical_record(store: dict[str, Any], record_id: str, data: MedicalRecordRequest) -> Optional[dict]:
    record = store[MEDICAL_RECORDS_COLLECTION].get(record_id)
    if not record:
        return None
    
    update_data = data.model_dump()
    update_data["visit_date"] = str(data.visit_date)
    
    # patient_id and provider_id are immutable after creation
    del update_data["patient_id"]
    del update_data["provider_id"]
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def get_medical_records(
    store: dict[str, Any],
    patient_id: str = None,
    provider_id: str = None,
    visit_type: str = None,
    date_from: str = None,
    date_to: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[MEDICAL_RECORDS_COLLECTION].values())
    
    # Refresh computed names
    for item in items:
        item["patient_name"] = _get_patient_name(store, item.get("patient_id", ""))
        item["provider_name"] = _get_provider_name(store, item.get("provider_id", ""))
    
    # Filter by patient_id
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by provider_id
    if provider_id:
        items = [i for i in items if i.get("provider_id") == provider_id]
    
    # Filter by visit_type
    if visit_type:
        items = [i for i in items if i.get("visit_type") == visit_type]
    
    # Filter by date range
    if date_from:
        items = [i for i in items if str(i.get("visit_date", "")) >= date_from]
    
    if date_to:
        items = [i for i in items if str(i.get("visit_date", "")) <= date_to]
    
    # Sort by visit_date DESC
    items.sort(key=lambda i: str(i.get("visit_date", "")), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "records": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed providers first
    if not store[PROVIDERS_COLLECTION]:
        providers_data = [
            {
                "first_name": "Sarah",
                "last_name": "Johnson",
                "title": "Dr.",
                "specialty": "family_medicine",
                "license_number": "MD123456",
                "phone": "555-0101",
                "email": "s.johnson@hospital.com",
                "status": "active"
            },
            {
                "first_name": "Michael",
                "last_name": "Chen",
                "title": "Dr.",
                "specialty": "cardiology",
                "license_number": "MD789012",
                "phone": "555-0102",
                "email": "m.chen@hospital.com",
                "status": "active"
            },
            {
                "first_name": "Emily",
                "last_name": "Rodriguez",
                "title": "Dr.",
                "specialty": "pediatrics",
                "license_number": "MD345678",
                "phone": "555-0103",
                "email": "e.rodriguez@hospital.com",
                "status": "active"
            },
            {
                "first_name": "David",
                "last_name": "Smith",
                "title": "Dr.",
                "specialty": "orthopedics",
                "license_number": "MD901234",
                "phone": "555-0104",
                "email": "d.smith@hospital.com",
                "status": "on_leave"
            }
        ]
        
        for provider_data in providers_data:
            provider_id = str(uuid.uuid4())
            now = datetime.utcnow()
            provider = {
                "id": provider_id,
                **provider_data,
                "created_at": now,
                "updated_at": now
            }
            store[PROVIDERS_COLLECTION][provider_id] = provider
    
    # Seed patients
    if not store[PATIENTS_COLLECTION]:
        today = date.today()
        patients_data = [
            {
                "first_name": "John",
                "last_name": "Williams",
                "date_of_birth": today - timedelta(days=365*45),
                "gender": "male",
                "phone": "555-1001",
                "email": "john.williams@email.com",
                "address_line1": "123 Main St",
                "city": "Springfield",
                "state": "IL",
                "zip_code": "62701",
                "insurance_carrier": "Blue Cross Blue Shield",
                "insurance_policy_number": "BCBS123456",
                "emergency_contact_name": "Jane Williams",
                "emergency_contact_phone": "555-1002",
                "emergency_contact_relationship": "spouse"
            },
            {
                "first_name": "Maria",
                "last_name": "Garcia",
                "date_of_birth": today - timedelta(days=365*32),
                "gender": "female",
                "phone": "555-1003",
                "email": "maria.garcia@email.com",
                "address_line1": "456 Oak Ave",
                "city": "Springfield",
                "state": "IL",
                "zip_code": "62702",
                "insurance_carrier": "Aetna",
                "insurance_policy_number": "AET789012"
            },
            {
                "first_name": "Robert",
                "last_name": "Brown",
                "date_of_birth": today - timedelta(days=365*67),
                "gender": "male",
                "phone": "555-1004",
                "email": "robert.brown@email.com",
                "address_line1": "789 Pine St",
                "city": "Springfield",
                "state": "IL",
                "zip_code": "62703",
                "insurance_carrier": "Medicare"
            },
            {
                "first_name": "Jennifer",
                "last_name": "Davis",
                "date_of_birth": today - timedelta(days=365*28),
                "gender": "female",
                "phone": "555-1005",
                "email": "jennifer.davis@email.com",
                "address_line1": "321 Elm St",
                "city": "Springfield",
                "state": "IL",
                "zip_code": "62701",
                "insurance_carrier": "United Healthcare",
                "insurance_policy_number": "UHC345678"
            }
        ]
        
        for patient_data in patients_data:
            patient_id = str(uuid.uuid4())
            now = datetime.utcnow()
            patient = {
                "id": patient_id,
                "mrn": _next_mrn(store),
                **patient_data,
                "date_of_birth": str(patient_data["date_of_birth"]),
                "created_at": now,
                "updated_at": now
            }
            store[PATIENTS_COLLECTION][patient_id] = patient
    
    # Seed appointments
    if not store[APPOINTMENTS_COLLECTION]:
        patient_ids = list(store[PATIENTS_COLLECTION].keys())
        provider_ids = [pid for pid, p in store[PROVIDERS_COLLECTION].items() if p.get("status") == "active"]
        
        if patient_ids and provider_ids:
            today = date.today()
            appointments_data = [
                {
                    "patient_id": patient_ids[0],
                    "provider_id": provider_ids[0],
                    "appointment_date": today + timedelta(days=3),
                    "appointment_time": "09:00",
                    "duration_minutes": 30,
                    "appointment_type": "routine",
                    "reason": "Annual physical examination",
                    "status": "scheduled"
                },
                {
                    "patient_id": patient_ids[1],
                    "provider_id": provider_ids[1],
                    "appointment_date": today + timedelta(days=5),
                    "appointment_time": "14:30",
                    "duration_minutes": 45,
                    "appointment_type": "consultation",
                    "reason": "Chest pain evaluation",
                    "status": "confirmed"
                },
                {
                    "patient_id": patient_ids[2],
                    "provider_id": provider_ids[0],
                    "appointment_date": today + timedelta(days=7),
                    "appointment_time": "10:15",
                    "duration_minutes": 30,
                    "appointment_type": "follow_up",
                    "reason": "Blood pressure check",
                    "status": "scheduled"
                }
            ]
            
            for appt_data in appointments_data:
                appt_id = str(uuid.uuid4())
                now = datetime.utcnow()
                appointment = {
                    "id": appt_id,
                    **appt_data,
                    "appointment_date": str(appt_data["appointment_date"]),
                    "patient_name": _get_patient_name(store, appt_data["patient_id"]),
                    "provider_name": _get_provider_name(store, appt_data["provider_id"]),
                    "created_at": now,
                    "updated_at": now
                }
                store[APPOINTMENTS_COLLECTION][appt_id] = appointment
    
    # Seed medical records
    if not store[MEDICAL_RECORDS_COLLECTION]:
        patient_ids = list(store[PATIENTS_COLLECTION].keys())
        provider_ids = list(store[PROVIDERS_COLLECTION].keys())
        
        if patient_ids and provider_ids:
            today = date.today()
            records_data = [
                {
                    "patient_id": patient_ids[0],
                    "provider_id": provider_ids[0],
                    "visit_date": today - timedelta(days=30),
                    "visit_type": "routine",
                    "chief_complaint": "Annual wellness visit",
                    "history_present_illness": "Patient presents for routine annual wellness examination. No acute complaints.",
                    "physical_examination": "Vital signs stable. General appearance well. HEENT normal. Cardiovascular regular rate and rhythm.",
                    "assessment": "Healthy adult male, age-appropriate screening up to date",
                    "plan": "Continue current lifestyle. Return in 1 year for next wellness visit.",
                    "vital_signs": {"blood_pressure": "120/80", "heart_rate": 72, "temperature": "98.6", "weight": "180"},
                    "medications": ["Multivitamin daily"],
                    "allergies": ["NKDA"],
                    "diagnosis_codes": ["Z00.00"]
                },
                {
                    "patient_id": patient_ids[1],
                    "provider_id": provider_ids[1],
                    "visit_date": today - timedelta(days=14),
                    "visit_type": "urgent",
                    "chief_complaint": "Chest pain",
                    "history_present_illness": "35-year-old female with acute onset chest pain, non-radiating, worse with deep inspiration.",
                    "physical_examination": "Vitals stable. Chest clear to auscultation. Heart regular rate and rhythm. No murmurs.",
                    "assessment": "Atypical chest pain, likely musculoskeletal",
                    "plan": "NSAIDs for pain relief. Follow up if symptoms persist or worsen.",
                    "vital_signs": {"blood_pressure": "118/76", "heart_rate": 84, "temperature": "98.4"},
                    "medications": ["Ibuprofen 400mg as needed"],
                    "allergies": ["Penicillin"],
                    "diagnosis_codes": ["R06.02"]
                }
            ]
            
            for record_data in records_data:
                record_id = str(uuid.uuid4())
                now = datetime.utcnow()
                record = {
                    "id": record_id,
                    **record_data,
                    "visit_date": str(record_data["visit_date"]),
                    "patient_name": _get_patient_name(store, record_data["patient_id"]),
                    "provider_name": _get_provider_name(store, record_data["provider_id"]),
                    "created_at": now,
                    "updated_at": now
                }
                store[MEDICAL_RECORDS_COLLECTION][record_id] = record