import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    PatientCreate, PatientUpdate,
    ProviderCreate, ProviderUpdate,
    AppointmentCreate, AppointmentUpdate,
    MedicalRecordCreate, MedicalRecordUpdate
)
from src.database import get_store


# Collection keys
PATIENTS = "patients"
PROVIDERS = "providers"
APPOINTMENTS = "appointments"
MEDICAL_RECORDS = "medical_records"


# Counters for sequential IDs
_counters: dict[str, int] = {
    "mrn": 0,
    "provider_id": 0,
    "appointment_number": 0,
    "record_number": 0,
}


def _next_mrn(store: dict[str, Any]) -> str:
    _counters["mrn"] = max(_counters["mrn"], len(store[PATIENTS]))
    _counters["mrn"] += 1
    return f"MRN-{_counters['mrn']:06d}"


def _next_provider_id(store: dict[str, Any]) -> str:
    _counters["provider_id"] = max(_counters["provider_id"], len(store[PROVIDERS]))
    _counters["provider_id"] += 1
    return f"PRV-{_counters['provider_id']:06d}"


def _next_appointment_number(store: dict[str, Any]) -> str:
    _counters["appointment_number"] = max(_counters["appointment_number"], len(store[APPOINTMENTS]))
    _counters["appointment_number"] += 1
    return f"APT-{_counters['appointment_number']:06d}"


def _next_record_number(store: dict[str, Any]) -> str:
    _counters["record_number"] = max(_counters["record_number"], len(store[MEDICAL_RECORDS]))
    _counters["record_number"] += 1
    return f"REC-{_counters['record_number']:06d}"


def _check_email_unique(store: dict[str, Any], collection: str, email: str, exclude_id: Optional[str] = None) -> bool:
    for record_id, record in store[collection].items():
        if record.get("email") == email and record_id != exclude_id:
            return False
    return True


def _check_appointment_conflict(store: dict[str, Any], provider_id: str, scheduled_at: datetime, duration_minutes: int, exclude_id: Optional[str] = None) -> bool:
    new_start = scheduled_at
    new_end = scheduled_at + timedelta(minutes=duration_minutes)
    
    for appt_id, appt in store[APPOINTMENTS].items():
        if appt_id == exclude_id:
            continue
        if appt.get("provider_id") != provider_id:
            continue
        if appt.get("status") in ["cancelled", "no_show"]:
            continue
        
        existing_start = appt.get("scheduled_at")
        if isinstance(existing_start, str):
            existing_start = datetime.fromisoformat(existing_start.replace("Z", "+00:00"))
        existing_end = existing_start + timedelta(minutes=appt.get("duration_minutes", 0))
        
        if new_start < existing_end and new_end > existing_start:
            return True
    
    return False


def _get_patient_info(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    patient = store[PATIENTS].get(patient_id)
    if patient:
        return {
            "patient_name": f"{patient['first_name']} {patient['last_name']}",
            "patient_mrn": patient["mrn"]
        }
    return None


def _get_provider_info(store: dict[str, Any], provider_id: str) -> Optional[dict]:
    provider = store[PROVIDERS].get(provider_id)
    if provider:
        return {
            "provider_name": f"{provider['first_name']} {provider['last_name']}"
        }
    return None


# Patient Functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    if not _check_email_unique(store, PATIENTS, data.email):
        return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "mrn": _next_mrn(store),
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    store[PATIENTS][record_id] = record
    return record


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[PATIENTS].get(patient_id)


def list_patients(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    insurance_provider: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[PATIENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("mrn", "").lower()
            or search_lower in i.get("phone", "").lower()
        ]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if insurance_provider:
        items = [i for i in items if i.get("insurance_provider") == insurance_provider]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store[PATIENTS].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != record.get("email"):
        if not _check_email_unique(store, PATIENTS, update_data["email"], patient_id):
            return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        if field != "mrn":
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    record = store[PATIENTS].get(patient_id)
    if not record:
        return False
    
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True


# Provider Functions
def create_provider(store: dict[str, Any], data: ProviderCreate) -> dict:
    if not _check_email_unique(store, PROVIDERS, data.email):
        return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "provider_id": _next_provider_id(store),
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    store[PROVIDERS][record_id] = record
    return record


def get_provider(store: dict[str, Any], provider_id: str) -> Optional[dict]:
    return store[PROVIDERS].get(provider_id)


def list_providers(
    store: dict[str, Any],
    search: Optional[str] = None,
    specialty: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[PROVIDERS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("specialty", "").lower()
        ]
    
    if specialty:
        items = [i for i in items if i.get("specialty") == specialty]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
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


def update_provider(store: dict[str, Any], provider_id: str, data: ProviderUpdate) -> Optional[dict]:
    record = store[PROVIDERS].get(provider_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != record.get("email"):
        if not _check_email_unique(store, PROVIDERS, update_data["email"], provider_id):
            return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        if field != "provider_id":
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_provider(store: dict[str, Any], provider_id: str) -> bool:
    record = store[PROVIDERS].get(provider_id)
    if not record:
        return False
    
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True


# Appointment Functions
def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    patient = store[PATIENTS].get(data.patient_id)
    if not patient:
        return {"error": "Patient not found"}
    
    provider = store[PROVIDERS].get(data.provider_id)
    if not provider:
        return {"error": "Provider not found"}
    
    if _check_appointment_conflict(store, data.provider_id, data.scheduled_at, data.duration_minutes):
        return {"error": "Scheduling conflict: provider has an overlapping appointment"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "appointment_number": _next_appointment_number(store),
        **data.model_dump(),
        "patient_name": f"{patient['first_name']} {patient['last_name']}",
        "patient_mrn": patient["mrn"],
        "provider_name": f"{provider['first_name']} {provider['last_name']}",
        "status": "scheduled",
        "created_at": now,
        "updated_at": now,
    }
    
    store[APPOINTMENTS][record_id] = record
    return record


def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    appt = store[APPOINTMENTS].get(appointment_id)
    if appt:
        patient_info = _get_patient_info(store, appt.get("patient_id"))
        provider_info = _get_provider_info(store, appt.get("provider_id"))
        if patient_info:
            appt["patient_name"] = patient_info["patient_name"]
            appt["patient_mrn"] = patient_info["patient_mrn"]
        if provider_info:
            appt["provider_name"] = provider_info["provider_name"]
    return appt


def list_appointments(
    store: dict[str, Any],
    patient_id: Optional[str] = None,
    provider_id: Optional[str] = None,
    status: Optional[str] = None,
    appointment_type: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort_by: str = "scheduled_at",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[APPOINTMENTS].values())
    
    for item in items:
        patient_info = _get_patient_info(store, item.get("patient_id"))
        provider_info = _get_provider_info(store, item.get("provider_id"))
        if patient_info:
            item["patient_name"] = patient_info["patient_name"]
            item["patient_mrn"] = patient_info["patient_mrn"]
        if provider_info:
            item["provider_name"] = provider_info["provider_name"]
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if provider_id:
        items = [i for i in items if i.get("provider_id") == provider_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if appointment_type:
        items = [i for i in items if i.get("appointment_type") == appointment_type]
    
    if date_from:
        items = [
            i for i in items
            if i.get("scheduled_at") and (
                i["scheduled_at"].date() if isinstance(i["scheduled_at"], datetime) else datetime.fromisoformat(str(i["scheduled_at"]).replace("Z", "+00:00")).date()
            ) >= date_from
        ]
    
    if date_to:
        items = [
            i for i in items
            if i.get("scheduled_at") and (
                i["scheduled_at"].date() if isinstance(i["scheduled_at"], datetime) else datetime.fromisoformat(str(i["scheduled_at"]).replace("Z", "+00:00")).date()
            ) <= date_to
        ]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Optional[dict]:
    record = store[APPOINTMENTS].get(appointment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "provider_id" in update_data:
        provider = store[PROVIDERS].get(update_data["provider_id"])
        if not provider:
            return {"error": "Provider not found"}
        record["provider_name"] = f"{provider['first_name']} {provider['last_name']}"
    
    scheduled_at = update_data.get("scheduled_at", record.get("scheduled_at"))
    duration_minutes = update_data.get("duration_minutes", record.get("duration_minutes"))
    provider_id = update_data.get("provider_id", record.get("provider_id"))
    
    if "scheduled_at" in update_data or "duration_minutes" in update_data or "provider_id" in update_data:
        if _check_appointment_conflict(store, provider_id, scheduled_at, duration_minutes, appointment_id):
            return {"error": "Scheduling conflict: provider has an overlapping appointment"}
    
    for field, value in update_data.items():
        if field not in ["appointment_number", "patient_id"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def cancel_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    record = store[APPOINTMENTS].get(appointment_id)
    if not record:
        return False
    
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    return True


def update_appointment_status(store: dict[str, Any], appointment_id: str, new_status: str) -> Optional[dict]:
    record = store[APPOINTMENTS].get(appointment_id)
    if not record:
        return None
    
    current_status = record.get("status")
    
    valid_transitions = {
        "scheduled": ["confirmed", "cancelled", "no_show"],
        "confirmed": ["checked_in", "cancelled", "no_show"],
        "checked_in": ["in_progress", "cancelled", "no_show"],
        "in_progress": ["completed", "cancelled", "no_show"],
        "completed": [],
        "cancelled": [],
        "no_show": [],
    }
    
    if new_status not in valid_transitions.get(current_status, []) and new_status != current_status:
        if new_status not in ["cancelled", "no_show"]:
            return {"error": f"Invalid status transition from {current_status} to {new_status}"}
    
    record["status"] = new_status
    record["updated_at"] = datetime.utcnow()
    
    patient_info = _get_patient_info(store, record.get("patient_id"))
    provider_info = _get_provider_info(store, record.get("provider_id"))
    if patient_info:
        record["patient_name"] = patient_info["patient_name"]
        record["patient_mrn"] = patient_info["patient_mrn"]
    if provider_info:
        record["provider_name"] = provider_info["provider_name"]
    
    return record


# Medical Record Functions
def create_medical_record(store: dict[str, Any], data: MedicalRecordCreate) -> dict:
    patient = store[PATIENTS].get(data.patient_id)
    if not patient:
        return {"error": "Patient not found"}
    
    provider = store[PROVIDERS].get(data.provider_id)
    if not provider:
        return {"error": "Provider not found"}
    
    if data.appointment_id:
        appointment = store[APPOINTMENTS].get(data.appointment_id)
        if not appointment:
            return {"error": "Appointment not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "record_number": _next_record_number(store),
        **data.model_dump(),
        "patient_name": f"{patient['first_name']} {patient['last_name']}",
        "patient_mrn": patient["mrn"],
        "provider_name": f"{provider['first_name']} {provider['last_name']}",
        "created_at": now,
        "updated_at": now,
    }
    
    store[MEDICAL_RECORDS][record_id] = record
    return record


def get_medical_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store[MEDICAL_RECORDS].get(record_id)
    if record:
        patient_info = _get_patient_info(store, record.get("patient_id"))
        provider_info = _get_provider_info(store, record.get("provider_id"))
        if patient_info:
            record["patient_name"] = patient_info["patient_name"]
            record["patient_mrn"] = patient_info["patient_mrn"]
        if provider_info:
            record["provider_name"] = provider_info["provider_name"]
    return record


def list_medical_records(
    store: dict[str, Any],
    patient_id: Optional[str] = None,
    provider_id: Optional[str] = None,
    record_type: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort_by: str = "record_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[MEDICAL_RECORDS].values())
    
    for item in items:
        patient_info = _get_patient_info(store, item.get("patient_id"))
        provider_info = _get_provider_info(store, item.get("provider_id"))
        if patient_info:
            item["patient_name"] = patient_info["patient_name"]
            item["patient_mrn"] = patient_info["patient_mrn"]
        if provider_info:
            item["provider_name"] = provider_info["provider_name"]
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if provider_id:
        items = [i for i in items if i.get("provider_id") == provider_id]
    
    if record_type:
        items = [i for i in items if i.get("record_type") == record_type]
    
    if date_from:
        items = [i for i in items if i.get("record_date") and i["record_date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("record_date") and i["record_date"] <= date_to]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_medical_record(store: dict[str, Any], record_id: str, data: MedicalRecordUpdate) -> Optional[dict]:
    record = store[MEDICAL_RECORDS].get(record_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if field not in ["record_number", "patient_id"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_medical_record(store: dict[str, Any], record_id: str) -> bool:
    if record_id not in store[MEDICAL_RECORDS]:
        return False
    del store[MEDICAL_RECORDS][record_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    patients = list(store[PATIENTS].values())
    providers = list(store[PROVIDERS].values())
    appointments = list(store[APPOINTMENTS].values())
    
    today = date.today()
    
    total_patients = len(patients)
    active_patients = sum(1 for p in patients if p.get("status") == "active")
    total_providers = len([p for p in providers if p.get("status") == "active"])
    
    todays_appointments = 0
    pending_appointments = 0
    completed_appointments_today = 0
    
    for appt in appointments:
        scheduled_at = appt.get("scheduled_at")
        if isinstance(scheduled_at, datetime):
            appt_date = scheduled_at.date()
        elif isinstance(scheduled_at, str):
            appt_date = datetime.fromisoformat(scheduled_at.replace("Z", "+00:00")).date()
        else:
            continue
        
        if appt_date == today:
            todays_appointments += 1
            if appt.get("status") == "completed":
                completed_appointments_today += 1
        
        if appt.get("status") in ["scheduled", "confirmed"]:
            pending_appointments += 1
    
    return {
        "total_patients": total_patients,
        "active_patients": active_patients,
        "total_providers": total_providers,
        "todays_appointments": todays_appointments,
        "pending_appointments": pending_appointments,
        "completed_appointments_today": completed_appointments_today
    }


def get_todays_appointments(store: dict[str, Any], limit: int = 10) -> dict:
    appointments = list(store[APPOINTMENTS].values())
    today = date.today()
    
    todays = []
    for appt in appointments:
        scheduled_at = appt.get("scheduled_at")
        if isinstance(scheduled_at, datetime):
            appt_date = scheduled_at.date()
        elif isinstance(scheduled_at, str):
            appt_date = datetime.fromisoformat(scheduled_at.replace("Z", "+00:00")).date()
        else:
            continue
        
        if appt_date == today:
            patient_info = _get_patient_info(store, appt.get("patient_id"))
            provider_info = _get_provider_info(store, appt.get("provider_id"))
            if patient_info:
                appt["patient_name"] = patient_info["patient_name"]
                appt["patient_mrn"] = patient_info["patient_mrn"]
            if provider_info:
                appt["provider_name"] = provider_info["provider_name"]
            todays.append(appt)
    
    todays.sort(key=lambda x: x.get("scheduled_at") or "")
    
    return {"items": todays[:limit]}


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[PATIENTS]:
        return
    
    from src.schemas import PatientCreate, ProviderCreate, AppointmentCreate, MedicalRecordCreate
    
    # Create patients
    patients_data = [
        PatientCreate(
            first_name="John",
            last_name="Smith",
            date_of_birth=date(1985, 3, 15),
            gender="male",
            phone="555-123-4567",
            email="john.smith@email.com",
            address_line1="123 Main Street",
            city="Springfield",
            state="IL",
            zip_code="62701",
            insurance_provider="Blue Cross",
            insurance_policy_number="BC123456",
            emergency_contact_name="Jane Smith",
            emergency_contact_phone="555-123-4568"
        ),
        PatientCreate(
            first_name="Emily",
            last_name="Johnson",
            date_of_birth=date(1990, 7, 22),
            gender="female",
            phone="555-234-5678",
            email="emily.johnson@email.com",
            address_line1="456 Oak Avenue",
            city="Springfield",
            state="IL",
            zip_code="62702",
            insurance_provider="Aetna",
            insurance_policy_number="AE789012",
            emergency_contact_name="Michael Johnson",
            emergency_contact_phone="555-234-5679"
        ),
        PatientCreate(
            first_name="Robert",
            last_name="Williams",
            date_of_birth=date(1978, 11, 8),
            gender="male",
            phone="555-345-6789",
            email="robert.williams@email.com",
            address_line1="789 Pine Road",
            city="Springfield",
            state="IL",
            zip_code="62703",
            insurance_provider="United Health",
            insurance_policy_number="UH345678"
        ),
        PatientCreate(
            first_name="Sarah",
            last_name="Davis",
            date_of_birth=date(1995, 1, 30),
            gender="female",
            phone="555-456-7890",
            email="sarah.davis@email.com",
            address_line1="321 Elm Street",
            city="Springfield",
            state="IL",
            zip_code="62704",
            insurance_provider="Cigna",
            insurance_policy_number="CG901234"
        ),
    ]
    
    patient_ids = []
    for patient_data in patients_data:
        result = create_patient(store, patient_data)
        patient_ids.append(result["id"])
    
    # Create providers
    providers_data = [
        ProviderCreate(
            first_name="Dr. Michael",
            last_name="Chen",
            specialty="Internal Medicine",
            email="dr.chen@hospital.com",
            phone="555-111-2222",
            npi_number="1234567890",
            license_number="MD12345",
            department="General Medicine"
        ),
        ProviderCreate(
            first_name="Dr. Lisa",
            last_name="Rodriguez",
            specialty="Cardiology",
            email="dr.rodriguez@hospital.com",
            phone="555-222-3333",
            npi_number="2345678901",
            license_number="MD23456",
            department="Cardiology"
        ),
        ProviderCreate(
            first_name="Dr. James",
            last_name="Wilson",
            specialty="Orthopedics",
            email="dr.wilson@hospital.com",
            phone="555-333-4444",
            npi_number="3456789012",
            license_number="MD34567",
            department="Orthopedics"
        ),
    ]
    
    provider_ids = []
    for provider_data in providers_data:
        result = create_provider(store, provider_data)
        provider_ids.append(result["id"])
    
    # Create appointments
    today = datetime.now().replace(hour=9, minute=0, second=0, microsecond=0)
    
    appointments_data = [
        AppointmentCreate(
            patient_id=patient_ids[0],
            provider_id=provider_ids[0],
            scheduled_at=today + timedelta(hours=1),
            duration_minutes=30,
            appointment_type="in_person",
            reason="Annual physical examination",
            notes="Patient requested early morning appointment"
        ),
        AppointmentCreate(
            patient_id=patient_ids[1],
            provider_id=provider_ids[1],
            scheduled_at=today + timedelta(hours=2),
            duration_minutes=45,
            appointment_type="in_person",
            reason="Follow-up cardiology consultation",
            notes="Review recent ECG results"
        ),
        AppointmentCreate(
            patient_id=patient_ids[2],
            provider_id=provider_ids[2],
            scheduled_at=today + timedelta(hours=3),
            duration_minutes=60,
            appointment_type="in_person",
            reason="Knee pain evaluation",
            notes="Patient reports chronic knee pain"
        ),
        AppointmentCreate(
            patient_id=patient_ids[3],
            provider_id=provider_ids[0],
            scheduled_at=today + timedelta(days=1, hours=2),
            duration_minutes=30,
            appointment_type="telehealth",
            reason="General health consultation",
            notes="Virtual visit requested"
        ),
    ]
    
    appointment_ids = []
    for appt_data in appointments_data:
        result = create_appointment(store, appt_data)
        if "id" in result:
            appointment_ids.append(result["id"])
    
    # Create medical records
    records_data = [
        MedicalRecordCreate(
            patient_id=patient_ids[0],
            provider_id=provider_ids[0],
            record_type="observation",
            record_date=date.today() - timedelta(days=30),
            title="Blood Pressure Reading",
            description="Blood pressure measured at 120/80 mmHg. Within normal range.",
            lab_results="BP: 120/80 mmHg"
        ),
        MedicalRecordCreate(
            patient_id=patient_ids[0],
            provider_id=provider_ids[0],
            record_type="medication",
            record_date=date.today() - timedelta(days=30),
            title="Lisinopril Prescription",
            description="Prescribed for blood pressure management",
            medication_name="Lisinopril",
            dosage="10mg once daily"
        ),
        MedicalRecordCreate(
            patient_id=patient_ids[1],
            provider_id=provider_ids[1],
            record_type="condition",
            record_date=date.today() - timedelta(days=60),
            title="Hypertension Diagnosis",
            description="Patient diagnosed with essential hypertension",
            diagnosis_code="I10"
        ),
        MedicalRecordCreate(
            patient_id=patient_ids[2],
            provider_id=provider_ids[2],
            record_type="procedure",
            record_date=date.today() - timedelta(days=14),
            title="Knee X-Ray",
            description="X-ray of left knee to evaluate pain",
            procedure_code="73560",
            lab_results="Mild osteoarthritis observed"
        ),
        MedicalRecordCreate(
            patient_id=patient_ids[3],
            provider_id=provider_ids[0],
            record_type="note",
            record_date=date.today() - timedelta(days=7),
            title="General Health Note",
            description="Patient reports feeling well. No current concerns."
        ),
    ]
    
    for record_data in records_data:
        create_medical_record(store, record_data)