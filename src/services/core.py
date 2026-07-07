import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import PatientCreate, PatientUpdate, ClinicalNoteCreate, ClinicalNoteUpdate, ProviderCreate, ProviderUpdate
from src.database import get_store

_PATIENTS = "patients"
_CLINICAL_NOTES = "clinical_notes"
_PROVIDERS = "providers"

def _next_mrn(store: dict[str, Any]) -> str:
    count = len(store[_PATIENTS])
    return f"MRN-{count + 1:03d}"

def _calculate_age(birth_date: date) -> int:
    today = date.today()
    return today.year - birth_date.year - ((today.month, today.day) < (birth_date.month, birth_date.day))

def _get_provider_name(store: dict[str, Any], provider_id: str) -> Optional[str]:
    if not provider_id:
        return None
    provider = store[_PROVIDERS].get(provider_id)
    if not provider:
        return None
    return f"{provider['first_name']} {provider['last_name']}"

def _get_patient_name(store: dict[str, Any], patient_id: str) -> Optional[str]:
    if not patient_id:
        return None
    patient = store[_PATIENTS].get(patient_id)
    if not patient:
        return None
    return f"{patient['first_name']} {patient['last_name']}"

def _count_patient_assignments(store: dict[str, Any], provider_id: str) -> int:
    return sum(1 for p in store[_PATIENTS].values() if p.get("primary_provider_id") == provider_id)

# Patient functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    # Validate primary provider exists if provided
    if data.primary_provider_id:
        provider = store[_PROVIDERS].get(data.primary_provider_id)
        if not provider or provider.get("status") != "active":
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Primary provider not found or inactive")
    
    # Validate date of birth
    if data.date_of_birth > date.today():
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Date of birth cannot be in the future")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "mrn": _next_mrn(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed fields
    record["age"] = _calculate_age(data.date_of_birth)
    record["primary_provider_name"] = _get_provider_name(store, data.primary_provider_id)
    
    store[_PATIENTS][record_id] = record
    return record

def get_patients(store: dict[str, Any], search: str = None, status: str = None, 
                provider_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PATIENTS].values())
    
    # Add computed fields
    for item in items:
        item["age"] = _calculate_age(item["date_of_birth"])
        item["primary_provider_name"] = _get_provider_name(store, item.get("primary_provider_id"))
    
    # Search by name or MRN
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("mrn", "").lower()
        )]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by provider
    if provider_id:
        items = [i for i in items if i.get("primary_provider_id") == provider_id]
    
    # Sort by last name
    items.sort(key=lambda i: i.get("last_name", "").lower())
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "patients": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size
    }

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    patient = store[_PATIENTS].get(patient_id)
    if not patient:
        return None
    
    # Add computed fields
    patient["age"] = _calculate_age(patient["date_of_birth"])
    patient["primary_provider_name"] = _get_provider_name(store, patient.get("primary_provider_id"))
    
    return patient

def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    patient = store[_PATIENTS].get(patient_id)
    if not patient:
        return None
    
    # Validate primary provider if being updated
    update_data = data.model_dump(exclude_unset=True)
    if "primary_provider_id" in update_data and update_data["primary_provider_id"]:
        provider = store[_PROVIDERS].get(update_data["primary_provider_id"])
        if not provider or provider.get("status") != "active":
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Primary provider not found or inactive")
    
    # Validate date of birth if being updated
    if "date_of_birth" in update_data and update_data["date_of_birth"] > date.today():
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Date of birth cannot be in the future")
    
    # Update fields
    for field, value in update_data.items():
        patient[field] = value
    
    patient["updated_at"] = datetime.utcnow()
    
    # Update computed fields
    patient["age"] = _calculate_age(patient["date_of_birth"])
    patient["primary_provider_name"] = _get_provider_name(store, patient.get("primary_provider_id"))
    
    return patient

def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    if patient_id not in store[_PATIENTS]:
        return False
    
    # Soft delete by setting status to inactive
    patient = store[_PATIENTS][patient_id]
    patient["status"] = "inactive"
    patient["updated_at"] = datetime.utcnow()
    
    # Delete associated clinical notes
    notes_to_delete = [note_id for note_id, note in store[_CLINICAL_NOTES].items() 
                      if note.get("patient_id") == patient_id]
    for note_id in notes_to_delete:
        del store[_CLINICAL_NOTES][note_id]
    
    return True

# Clinical Notes functions
def create_clinical_note(store: dict[str, Any], data: ClinicalNoteCreate) -> dict:
    # Validate patient exists
    patient = store[_PATIENTS].get(data.patient_id)
    if not patient:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate provider exists
    provider = store[_PROVIDERS].get(data.provider_id)
    if not provider:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Provider not found")
    
    # Check if patient is active
    if patient.get("status") != "active":
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Cannot create notes for inactive patients")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed fields
    record["patient_name"] = _get_patient_name(store, data.patient_id)
    record["provider_name"] = _get_provider_name(store, data.provider_id)
    
    store[_CLINICAL_NOTES][record_id] = record
    return record

def get_clinical_notes(store: dict[str, Any], patient_id: str = None, provider_id: str = None,
                      note_type: str = None, date_from: str = None, date_to: str = None,
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CLINICAL_NOTES].values())
    
    # Add computed fields
    for item in items:
        item["patient_name"] = _get_patient_name(store, item.get("patient_id"))
        item["provider_name"] = _get_provider_name(store, item.get("provider_id"))
    
    # Filter by patient
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by provider
    if provider_id:
        items = [i for i in items if i.get("provider_id") == provider_id]
    
    # Filter by note type
    if note_type:
        items = [i for i in items if i.get("note_type") == note_type]
    
    # Filter by date range
    if date_from:
        try:
            from_date = datetime.strptime(date_from, "%Y-%m-%d").date()
            items = [i for i in items if i.get("created_at") and i["created_at"].date() >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = datetime.strptime(date_to, "%Y-%m-%d").date()
            items = [i for i in items if i.get("created_at") and i["created_at"].date() <= to_date]
        except ValueError:
            pass
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "notes": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size
    }

def get_clinical_note(store: dict[str, Any], note_id: str) -> Optional[dict]:
    note = store[_CLINICAL_NOTES].get(note_id)
    if not note:
        return None
    
    # Add computed fields
    note["patient_name"] = _get_patient_name(store, note.get("patient_id"))
    note["provider_name"] = _get_provider_name(store, note.get("provider_id"))
    
    return note

def update_clinical_note(store: dict[str, Any], note_id: str, data: ClinicalNoteUpdate) -> Optional[dict]:
    note = store[_CLINICAL_NOTES].get(note_id)
    if not note:
        return None
    
    # Update fields (patient_id and provider_id are immutable)
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        note[field] = value
    
    note["updated_at"] = datetime.utcnow()
    
    # Update computed fields
    note["patient_name"] = _get_patient_name(store, note.get("patient_id"))
    note["provider_name"] = _get_provider_name(store, note.get("provider_id"))
    
    return note

def delete_clinical_note(store: dict[str, Any], note_id: str) -> bool:
    if note_id not in store[_CLINICAL_NOTES]:
        return False
    del store[_CLINICAL_NOTES][note_id]
    return True

# Provider functions
def create_provider(store: dict[str, Any], data: ProviderCreate) -> dict:
    # Validate unique license number
    for provider in store[_PROVIDERS].values():
        if provider.get("license_number") == data.license_number:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="License number already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed fields
    record["full_name"] = f"{data.first_name} {data.last_name}"
    record["patient_count"] = 0
    
    store[_PROVIDERS][record_id] = record
    return record

def get_providers(store: dict[str, Any], search: str = None, specialty: str = None,
                 status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PROVIDERS].values())
    
    # Add computed fields
    for item in items:
        item["full_name"] = f"{item['first_name']} {item['last_name']}"
        item["patient_count"] = _count_patient_assignments(store, item["id"])
    
    # Search by name or specialty
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("specialty", "").lower()
        )]
    
    # Filter by specialty
    if specialty:
        items = [i for i in items if i.get("specialty") == specialty]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by last name
    items.sort(key=lambda i: i.get("last_name", "").lower())
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "providers": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size
    }

def get_provider(store: dict[str, Any], provider_id: str) -> Optional[dict]:
    provider = store[_PROVIDERS].get(provider_id)
    if not provider:
        return None
    
    # Add computed fields
    provider["full_name"] = f"{provider['first_name']} {provider['last_name']}"
    provider["patient_count"] = _count_patient_assignments(store, provider_id)
    
    return provider

def update_provider(store: dict[str, Any], provider_id: str, data: ProviderUpdate) -> Optional[dict]:
    provider = store[_PROVIDERS].get(provider_id)
    if not provider:
        return None
    
    # Update fields (license_number is immutable)
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field != "license_number":  # License number is immutable
            provider[field] = value
    
    provider["updated_at"] = datetime.utcnow()
    
    # Update computed fields
    provider["full_name"] = f"{provider['first_name']} {provider['last_name']}"
    provider["patient_count"] = _count_patient_assignments(store, provider_id)
    
    return provider

def delete_provider(store: dict[str, Any], provider_id: str) -> bool:
    if provider_id not in store[_PROVIDERS]:
        return False
    
    # Set status to inactive instead of hard delete
    provider = store[_PROVIDERS][provider_id]
    provider["status"] = "inactive"
    provider["updated_at"] = datetime.utcnow()
    
    # Remove primary provider reference from all patients
    for patient in store[_PATIENTS].values():
        if patient.get("primary_provider_id") == provider_id:
            patient["primary_provider_id"] = None
            patient["primary_provider_name"] = None
            patient["updated_at"] = datetime.utcnow()
    
    return True

# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    patients = list(store[_PATIENTS].values())
    notes = list(store[_CLINICAL_NOTES].values())
    providers = list(store[_PROVIDERS].values())
    
    # Calculate stats
    total_patients = len(patients)
    active_patients = sum(1 for p in patients if p.get("status") == "active")
    active_providers = sum(1 for p in providers if p.get("status") == "active")
    
    # Notes created today
    today = date.today()
    notes_today = sum(
        1 for note in notes 
        if note.get("created_at") and note["created_at"].date() == today
    )
    
    # Recent notes (last 5)
    recent_notes = sorted(notes, key=lambda n: n.get("created_at") or datetime.min, reverse=True)[:5]
    for note in recent_notes:
        note["patient_name"] = _get_patient_name(store, note.get("patient_id"))
        note["provider_name"] = _get_provider_name(store, note.get("provider_id"))
    
    # Recent patients (last 5)
    recent_patients = sorted(patients, key=lambda p: p.get("created_at") or datetime.min, reverse=True)[:5]
    for patient in recent_patients:
        patient["age"] = _calculate_age(patient["date_of_birth"])
        patient["primary_provider_name"] = _get_provider_name(store, patient.get("primary_provider_id"))
    
    return {
        "total_patients": total_patients,
        "active_patients": active_patients,
        "notes_today": notes_today,
        "active_providers": active_providers,
        "recent_notes": recent_notes,
        "recent_patients": recent_patients
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Only seed if collections are empty
    if store[_PROVIDERS] or store[_PATIENTS] or store[_CLINICAL_NOTES]:
        return
    
    # Create providers first
    providers_data = [
        {
            "first_name": "Sarah", "last_name": "Johnson",
            "specialty": "cardiology", "license_number": "MD123456",
            "phone": "+1-555-0101", "email": "sarah.johnson@alphahealth.com",
            "department": "Cardiology", "status": "active"
        },
        {
            "first_name": "Michael", "last_name": "Chen",
            "specialty": "neurology", "license_number": "MD789012",
            "phone": "+1-555-0102", "email": "michael.chen@alphahealth.com",
            "department": "Neurology", "status": "active"
        },
        {
            "first_name": "Emily", "last_name": "Davis",
            "specialty": "pediatrics", "license_number": "MD345678",
            "phone": "+1-555-0103", "email": "emily.davis@alphahealth.com",
            "department": "Pediatrics", "status": "active"
        },
        {
            "first_name": "Robert", "last_name": "Wilson",
            "specialty": "internal_medicine", "license_number": "MD901234",
            "phone": "+1-555-0104", "email": "robert.wilson@alphahealth.com",
            "department": "Internal Medicine", "status": "active"
        }
    ]
    
    created_providers = []
    for provider_data in providers_data:
        from src.schemas import ProviderCreate
        provider = create_provider(store, ProviderCreate(**provider_data))
        created_providers.append(provider)
    
    # Create patients
    patients_data = [
        {
            "first_name": "John", "last_name": "Smith",
            "date_of_birth": date(1980, 3, 15),
            "gender": "male", "phone": "+1-555-1001",
            "email": "john.smith@email.com",
            "address": "123 Main St, Anytown, ST 12345",
            "primary_provider_id": created_providers[0]["id"],
            "status": "active"
        },
        {
            "first_name": "Maria", "last_name": "Garcia",
            "date_of_birth": date(1975, 7, 22),
            "gender": "female", "phone": "+1-555-1002",
            "email": "maria.garcia@email.com",
            "address": "456 Oak Ave, Somewhere, ST 67890",
            "primary_provider_id": created_providers[1]["id"],
            "status": "active"
        },
        {
            "first_name": "David", "last_name": "Thompson",
            "date_of_birth": date(1990, 12, 8),
            "gender": "male", "phone": "+1-555-1003",
            "address": "789 Pine Rd, Elsewhere, ST 54321",
            "primary_provider_id": created_providers[2]["id"],
            "status": "active"
        },
        {
            "first_name": "Lisa", "last_name": "Brown",
            "date_of_birth": date(1985, 5, 30),
            "gender": "female", "phone": "+1-555-1004",
            "email": "lisa.brown@email.com",
            "insurance_info": "Blue Cross Blue Shield - Policy #987654321",
            "primary_provider_id": created_providers[3]["id"],
            "status": "active"
        }
    ]
    
    created_patients = []
    for patient_data in patients_data:
        from src.schemas import PatientCreate
        patient = create_patient(store, PatientCreate(**patient_data))
        created_patients.append(patient)
    
    # Create clinical notes
    notes_data = [
        {
            "patient_id": created_patients[0]["id"],
            "provider_id": created_providers[0]["id"],
            "note_type": "progress",
            "content": "Patient reports chest pain on exertion. EKG shows normal sinus rhythm. Recommended stress test.",
            "diagnosis": "Chest pain, rule out coronary artery disease",
            "treatment_plan": "Schedule cardiac stress test, continue current medications"
        },
        {
            "patient_id": created_patients[1]["id"],
            "provider_id": created_providers[1]["id"],
            "note_type": "consultation",
            "content": "Neurological consultation for headaches. Patient reports severe migraines 3x per week.",
            "diagnosis": "Chronic migraines",
            "treatment_plan": "Start prophylactic medication, lifestyle modifications"
        },
        {
            "patient_id": created_patients[2]["id"],
            "provider_id": created_providers[2]["id"],
            "note_type": "progress",
            "content": "Well-child visit. Growth and development appropriate for age. All vaccines up to date.",
            "diagnosis": "Healthy child, routine care",
            "treatment_plan": "Continue regular checkups, maintain current vaccination schedule"
        },
        {
            "patient_id": created_patients[0]["id"],
            "provider_id": created_providers[0]["id"],
            "note_type": "progress",
            "content": "Follow-up visit. Stress test results normal. Patient's chest pain likely musculoskeletal.",
            "diagnosis": "Chest wall pain, rule out cardiac causes - negative",
            "treatment_plan": "Physical therapy referral, NSAIDs as needed"
        }
    ]
    
    for note_data in notes_data:
        from src.schemas import ClinicalNoteCreate
        create_clinical_note(store, ClinicalNoteCreate(**note_data))