import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    PatientCreate, PatientUpdate,
    AppointmentCreate, AppointmentUpdate,
    MedicalRecordCreate, MedicalRecordUpdate
)
from src.database import get_store

_PATIENTS = "patients"
_PROVIDERS = "providers"
_APPOINTMENTS = "appointments"
_MEDICAL_RECORDS = "medical_records"

# Patient functions
def _next_mrn_number(store: dict[str, Any]) -> str:
    count = len(store[_PATIENTS])
    return f"MRN-{count + 100001:06d}"

def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    # Check for unique email
    for patient in store[_PATIENTS].values():
        if patient["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "mrn": _next_mrn_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_PATIENTS][record_id] = record
    return record

def get_patients(store: dict[str, Any], search: str = None, status: list[str] = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PATIENTS].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("mrn", "")).lower()
        )]

    if status:
        items = [i for i in items if i.get("status") in status]

    items.sort(key=lambda i: (i.get("last_name", ""), i.get("first_name", "")))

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

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[_PATIENTS].get(patient_id)

def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store[_PATIENTS].get(patient_id)
    if not record:
        return None
    
    # Check email uniqueness if being updated
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data:
        for pid, patient in store[_PATIENTS].items():
            if pid != patient_id and patient["email"] == update_data["email"]:
                raise HTTPException(status_code=422, detail="Email already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    if patient_id not in store[_PATIENTS]:
        return False
    
    # Soft delete by setting status to inactive and cancel future appointments
    record = store[_PATIENTS][patient_id]
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    
    # Cancel future appointments for this patient
    today = date.today()
    for appointment in store[_APPOINTMENTS].values():
        if (appointment["patient_id"] == patient_id and 
            appointment.get("appointment_date") and
            isinstance(appointment["appointment_date"], str)):
            try:
                appt_date = datetime.fromisoformat(appointment["appointment_date"]).date()
                if appt_date >= today and appointment["status"] in ["scheduled", "confirmed"]:
                    appointment["status"] = "cancelled"
                    appointment["updated_at"] = datetime.utcnow()
            except:
                pass
    
    return True

# Provider functions
def get_providers(store: dict[str, Any], specialty: str = None, status: list[str] = None,
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PROVIDERS].values())

    if specialty:
        specialty_lower = specialty.lower()
        items = [i for i in items if specialty_lower in str(i.get("specialty", "")).lower()]

    if status:
        items = [i for i in items if i.get("status") in status]

    items.sort(key=lambda i: (i.get("last_name", ""), i.get("first_name", "")))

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

def get_provider(store: dict[str, Any], provider_id: str) -> Optional[dict]:
    return store[_PROVIDERS].get(provider_id)

# Appointment functions
def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    # Validate patient exists
    if not store[_PATIENTS].get(data.patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate provider exists
    if not store[_PROVIDERS].get(data.provider_id):
        raise HTTPException(status_code=404, detail="Provider not found")
    
    # Check for scheduling conflicts
    appointment_date = data.appointment_date
    appointment_time = data.appointment_time
    duration = data.duration_minutes
    
    # Parse appointment time to calculate end time
    try:
        start_hour, start_minute = map(int, appointment_time.split(':'))
        start_minutes = start_hour * 60 + start_minute
        end_minutes = start_minutes + duration
    except:
        raise HTTPException(status_code=422, detail="Invalid appointment time format")
    
    # Check for overlapping appointments for the same provider
    for existing in store[_APPOINTMENTS].values():
        if (existing["provider_id"] == data.provider_id and 
            existing.get("appointment_date") == appointment_date and
            existing["status"] not in ["cancelled", "no_show"]):
            try:
                existing_hour, existing_minute = map(int, existing["appointment_time"].split(':'))
                existing_start = existing_hour * 60 + existing_minute
                existing_end = existing_start + existing["duration_minutes"]
                
                if not (end_minutes <= existing_start or start_minutes >= existing_end):
                    raise HTTPException(status_code=422, detail="Appointment time conflicts with existing appointment")
            except:
                continue
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed fields
    patient = store[_PATIENTS].get(data.patient_id)
    provider = store[_PROVIDERS].get(data.provider_id)
    record["patient_name"] = f"{patient['first_name']} {patient['last_name']}" if patient else None
    record["provider_name"] = f"{provider['first_name']} {provider['last_name']}" if provider else None
    
    store[_APPOINTMENTS][record_id] = record
    return record

def get_appointments(store: dict[str, Any], patient_id: str = None, provider_id: str = None,
                    status: list[str] = None, date_from: str = None, date_to: str = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_APPOINTMENTS].values())

    # Add computed fields
    for item in items:
        if "patient_name" not in item:
            patient = store[_PATIENTS].get(item.get("patient_id"))
            item["patient_name"] = f"{patient['first_name']} {patient['last_name']}" if patient else None
        if "provider_name" not in item:
            provider = store[_PROVIDERS].get(item.get("provider_id"))
            item["provider_name"] = f"{provider['first_name']} {provider['last_name']}" if provider else None

    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]

    if provider_id:
        items = [i for i in items if i.get("provider_id") == provider_id]

    if status:
        items = [i for i in items if i.get("status") in status]

    if date_from:
        try:
            from_date = datetime.fromisoformat(date_from).date()
            items = [i for i in items if i.get("appointment_date") and 
                    datetime.fromisoformat(str(i["appointment_date"])).date() >= from_date]
        except:
            pass

    if date_to:
        try:
            to_date = datetime.fromisoformat(date_to).date()
            items = [i for i in items if i.get("appointment_date") and 
                    datetime.fromisoformat(str(i["appointment_date"])).date() <= to_date]
        except:
            pass

    items.sort(key=lambda i: (i.get("appointment_date", ""), i.get("appointment_time", "")))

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

def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    appointment = store[_APPOINTMENTS].get(appointment_id)
    if not appointment:
        return None
    
    # Add computed fields
    if "patient_name" not in appointment:
        patient = store[_PATIENTS].get(appointment.get("patient_id"))
        appointment["patient_name"] = f"{patient['first_name']} {patient['last_name']}" if patient else None
    if "provider_name" not in appointment:
        provider = store[_PROVIDERS].get(appointment.get("provider_id"))
        appointment["provider_name"] = f"{provider['first_name']} {provider['last_name']}" if provider else None
    
    return appointment

def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Optional[dict]:
    record = store[_APPOINTMENTS].get(appointment_id)
    if not record:
        return None
    
    # Prevent changes to completed/cancelled appointments
    if record["status"] in ["completed", "cancelled"]:
        raise HTTPException(status_code=422, detail="Cannot update completed or cancelled appointment")
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for scheduling conflicts if time/date is being updated
    if "appointment_date" in update_data or "appointment_time" in update_data or "duration_minutes" in update_data:
        appointment_date = update_data.get("appointment_date", record["appointment_date"])
        appointment_time = update_data.get("appointment_time", record["appointment_time"])
        duration = update_data.get("duration_minutes", record["duration_minutes"])
        
        try:
            start_hour, start_minute = map(int, appointment_time.split(':'))
            start_minutes = start_hour * 60 + start_minute
            end_minutes = start_minutes + duration
            
            for existing_id, existing in store[_APPOINTMENTS].items():
                if (existing_id != appointment_id and
                    existing["provider_id"] == record["provider_id"] and 
                    existing.get("appointment_date") == appointment_date and
                    existing["status"] not in ["cancelled", "no_show"]):
                    existing_hour, existing_minute = map(int, existing["appointment_time"].split(':'))
                    existing_start = existing_hour * 60 + existing_minute
                    existing_end = existing_start + existing["duration_minutes"]
                    
                    if not (end_minutes <= existing_start or start_minutes >= existing_end):
                        raise HTTPException(status_code=422, detail="Appointment time conflicts with existing appointment")
        except ValueError:
            raise HTTPException(status_code=422, detail="Invalid appointment time format")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update computed fields if needed
    patient = store[_PATIENTS].get(record.get("patient_id"))
    provider = store[_PROVIDERS].get(record.get("provider_id"))
    record["patient_name"] = f"{patient['first_name']} {patient['last_name']}" if patient else None
    record["provider_name"] = f"{provider['first_name']} {provider['last_name']}" if provider else None
    
    return record

def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    record = store[_APPOINTMENTS].get(appointment_id)
    if not record:
        return False
    
    # Only allow deletion of scheduled/confirmed appointments
    if record["status"] not in ["scheduled", "confirmed"]:
        raise HTTPException(status_code=422, detail="Can only delete scheduled or confirmed appointments")
    
    del store[_APPOINTMENTS][appointment_id]
    return True

# Medical Record functions
def create_medical_record(store: dict[str, Any], data: MedicalRecordCreate) -> dict:
    # Validate patient exists
    if not store[_PATIENTS].get(data.patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate provider exists if provided
    if data.provider_id and not store[_PROVIDERS].get(data.provider_id):
        raise HTTPException(status_code=404, detail="Provider not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed fields
    patient = store[_PATIENTS].get(data.patient_id)
    record["patient_name"] = f"{patient['first_name']} {patient['last_name']}" if patient else None
    
    if data.provider_id:
        provider = store[_PROVIDERS].get(data.provider_id)
        record["provider_name"] = f"{provider['first_name']} {provider['last_name']}" if provider else None
    else:
        record["provider_name"] = None
    
    store[_MEDICAL_RECORDS][record_id] = record
    return record

def get_medical_records(store: dict[str, Any], patient_id: str = None, record_type: list[str] = None,
                       date_from: str = None, date_to: str = None,
                       page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_MEDICAL_RECORDS].values())

    # Add computed fields
    for item in items:
        if "patient_name" not in item:
            patient = store[_PATIENTS].get(item.get("patient_id"))
            item["patient_name"] = f"{patient['first_name']} {patient['last_name']}" if patient else None
        if "provider_name" not in item and item.get("provider_id"):
            provider = store[_PROVIDERS].get(item.get("provider_id"))
            item["provider_name"] = f"{provider['first_name']} {provider['last_name']}" if provider else None
        elif "provider_name" not in item:
            item["provider_name"] = None

    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]

    if record_type:
        items = [i for i in items if i.get("record_type") in record_type]

    if date_from:
        try:
            from_date = datetime.fromisoformat(date_from).date()
            items = [i for i in items if i.get("created_at") and 
                    i["created_at"].date() >= from_date]
        except:
            pass

    if date_to:
        try:
            to_date = datetime.fromisoformat(date_to).date()
            items = [i for i in items if i.get("created_at") and 
                    i["created_at"].date() <= to_date]
        except:
            pass

    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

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
    record = store[_MEDICAL_RECORDS].get(record_id)
    if not record:
        return None
    
    # Add computed fields
    if "patient_name" not in record:
        patient = store[_PATIENTS].get(record.get("patient_id"))
        record["patient_name"] = f"{patient['first_name']} {patient['last_name']}" if patient else None
    if "provider_name" not in record and record.get("provider_id"):
        provider = store[_PROVIDERS].get(record.get("provider_id"))
        record["provider_name"] = f"{provider['first_name']} {provider['last_name']}" if provider else None
    elif "provider_name" not in record:
        record["provider_name"] = None
    
    return record

def update_medical_record(store: dict[str, Any], record_id: str, data: MedicalRecordUpdate) -> Optional[dict]:
    record = store[_MEDICAL_RECORDS].get(record_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update computed fields
    patient = store[_PATIENTS].get(record.get("patient_id"))
    record["patient_name"] = f"{patient['first_name']} {patient['last_name']}" if patient else None
    if record.get("provider_id"):
        provider = store[_PROVIDERS].get(record.get("provider_id"))
        record["provider_name"] = f"{provider['first_name']} {provider['last_name']}" if provider else None
    else:
        record["provider_name"] = None
    
    return record

def delete_medical_record(store: dict[str, Any], record_id: str) -> bool:
    if record_id not in store[_MEDICAL_RECORDS]:
        return False
    del store[_MEDICAL_RECORDS][record_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed providers first
    if not store[_PROVIDERS]:
        provider_data = [
            {
                "first_name": "Sarah",
                "last_name": "Johnson",
                "specialty": "Family Medicine",
                "license_number": "MD123456",
                "phone": "555-0101",
                "email": "sarah.johnson@hospital.com",
                "status": "active"
            },
            {
                "first_name": "Michael",
                "last_name": "Chen",
                "specialty": "Cardiology",
                "license_number": "MD789012",
                "phone": "555-0102",
                "email": "michael.chen@hospital.com",
                "status": "active"
            },
            {
                "first_name": "Emily",
                "last_name": "Rodriguez",
                "specialty": "Pediatrics",
                "license_number": "MD345678",
                "phone": "555-0103",
                "email": "emily.rodriguez@hospital.com",
                "status": "active"
            },
            {
                "first_name": "David",
                "last_name": "Thompson",
                "specialty": "Orthopedics",
                "license_number": "MD901234",
                "phone": "555-0104",
                "email": "david.thompson@hospital.com",
                "status": "active"
            }
        ]
        
        for provider_info in provider_data:
            provider_id = str(uuid.uuid4())
            now = datetime.utcnow()
            provider = {
                "id": provider_id,
                **provider_info,
                "created_at": now,
                "updated_at": now,
            }
            store[_PROVIDERS][provider_id] = provider
    
    # Seed patients
    if not store[_PATIENTS]:
        patient_data = [
            {
                "first_name": "John",
                "last_name": "Smith",
                "date_of_birth": date(1985, 3, 15),
                "gender": "male",
                "phone": "555-1001",
                "email": "john.smith@email.com",
                "address_line1": "123 Main St",
                "city": "Springfield",
                "state": "IL",
                "zip_code": "62701",
                "emergency_contact_name": "Jane Smith",
                "emergency_contact_phone": "555-1002",
                "status": "active"
            },
            {
                "first_name": "Maria",
                "last_name": "Garcia",
                "date_of_birth": date(1992, 7, 22),
                "gender": "female", 
                "phone": "555-2001",
                "email": "maria.garcia@email.com",
                "address_line1": "456 Oak Ave",
                "city": "Springfield",
                "state": "IL",
                "zip_code": "62702",
                "emergency_contact_name": "Carlos Garcia",
                "emergency_contact_phone": "555-2002",
                "allergies": "Penicillin, shellfish",
                "status": "active"
            },
            {
                "first_name": "Robert",
                "last_name": "Wilson",
                "date_of_birth": date(1978, 11, 8),
                "gender": "male",
                "phone": "555-3001",
                "email": "robert.wilson@email.com",
                "address_line1": "789 Pine St",
                "city": "Springfield", 
                "state": "IL",
                "zip_code": "62703",
                "emergency_contact_name": "Linda Wilson",
                "emergency_contact_phone": "555-3002",
                "status": "active"
            }
        ]
        
        for patient_info in patient_data:
            patient_id = str(uuid.uuid4())
            now = datetime.utcnow()
            patient = {
                "id": patient_id,
                "mrn": _next_mrn_number(store),
                **patient_info,
                "created_at": now,
                "updated_at": now,
            }
            store[_PATIENTS][patient_id] = patient
    
    # Get provider and patient IDs for appointments and records
    provider_ids = list(store[_PROVIDERS].keys())
    patient_ids = list(store[_PATIENTS].keys())
    
    # Seed appointments
    if not store[_APPOINTMENTS] and provider_ids and patient_ids:
        today = date.today()
        appointment_data = [
            {
                "patient_id": patient_ids[0],
                "provider_id": provider_ids[0],
                "appointment_date": today + timedelta(days=7),
                "appointment_time": "09:00",
                "appointment_type": "consultation",
                "duration_minutes": 30,
                "notes": "Annual physical examination",
                "status": "scheduled"
            },
            {
                "patient_id": patient_ids[1],
                "provider_id": provider_ids[1],
                "appointment_date": today + timedelta(days=10),
                "appointment_time": "14:30",
                "appointment_type": "follow_up",
                "duration_minutes": 45,
                "notes": "Cardiology follow-up",
                "status": "confirmed"
            },
            {
                "patient_id": patient_ids[2],
                "provider_id": provider_ids[2],
                "appointment_date": today + timedelta(days=14),
                "appointment_time": "11:15",
                "appointment_type": "consultation",
                "duration_minutes": 60,
                "notes": "Initial pediatric consultation",
                "status": "scheduled"
            }
        ]
        
        for appt_info in appointment_data:
            appointment_id = str(uuid.uuid4())
            now = datetime.utcnow()
            
            # Add computed fields
            patient = store[_PATIENTS].get(appt_info["patient_id"])
            provider = store[_PROVIDERS].get(appt_info["provider_id"])
            
            appointment = {
                "id": appointment_id,
                **appt_info,
                "patient_name": f"{patient['first_name']} {patient['last_name']}" if patient else None,
                "provider_name": f"{provider['first_name']} {provider['last_name']}" if provider else None,
                "created_at": now,
                "updated_at": now,
            }
            store[_APPOINTMENTS][appointment_id] = appointment
    
    # Seed medical records
    if not store[_MEDICAL_RECORDS] and provider_ids and patient_ids:
        record_data = [
            {
                "patient_id": patient_ids[0],
                "provider_id": provider_ids[0],
                "record_type": "vital_signs",
                "content": {
                    "blood_pressure": "120/80",
                    "temperature": "98.6",
                    "pulse": "72",
                    "weight": "175",
                    "height": "70"
                },
                "notes": "Normal vital signs"
            },
            {
                "patient_id": patient_ids[1],
                "provider_id": provider_ids[1],
                "record_type": "soap_note",
                "content": {
                    "subjective": "Patient reports chest tightness during exercise",
                    "objective": "BP 140/90, HR 88, normal heart sounds",
                    "assessment": "Hypertension, possible exercise intolerance",
                    "plan": "Start ACE inhibitor, follow up in 2 weeks"
                },
                "notes": "New onset hypertension"
            },
            {
                "patient_id": patient_ids[2],
                "record_type": "lab_result",
                "content": {
                    "test_type": "Complete Blood Count",
                    "hemoglobin": "14.2",
                    "white_blood_cells": "7500",
                    "platelets": "250000"
                },
                "notes": "Normal CBC results"
            }
        ]
        
        for record_info in record_data:
            record_id = str(uuid.uuid4())
            now = datetime.utcnow()
            
            # Add computed fields
            patient = store[_PATIENTS].get(record_info["patient_id"])
            provider_name = None
            if record_info.get("provider_id"):
                provider = store[_PROVIDERS].get(record_info["provider_id"])
                provider_name = f"{provider['first_name']} {provider['last_name']}" if provider else None
            
            medical_record = {
                "id": record_id,
                **record_info,
                "patient_name": f"{patient['first_name']} {patient['last_name']}" if patient else None,
                "provider_name": provider_name,
                "created_at": now,
                "updated_at": now,
            }
            store[_MEDICAL_RECORDS][record_id] = medical_record