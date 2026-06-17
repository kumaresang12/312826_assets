import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    PatientCreate, PatientUpdate,
    ProviderCreate, ProviderUpdate,
    AppointmentCreate, AppointmentUpdate, AppointmentStatusUpdate,
    MedicalRecordCreate, MedicalRecordUpdate
)
from src.database import get_store

PATIENTS = "patients"
PROVIDERS = "providers"
APPOINTMENTS = "appointments"
MEDICAL_RECORDS = "medical_records"


def _next_mrn(store: dict[str, Any]) -> str:
    count = len(store[PATIENTS])
    return f"MRN-{count + 1:06d}"


def _get_patient_name(store: dict[str, Any], patient_id: str) -> Optional[str]:
    patient = store[PATIENTS].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}"
    return None


def _get_patient_mrn(store: dict[str, Any], patient_id: str) -> Optional[str]:
    patient = store[PATIENTS].get(patient_id)
    if patient:
        return patient.get("mrn")
    return None


def _get_provider_name(store: dict[str, Any], provider_id: str) -> Optional[str]:
    provider = store[PROVIDERS].get(provider_id)
    if provider:
        return f"{provider['first_name']} {provider['last_name']}"
    return None


def _enrich_appointment(store: dict[str, Any], appointment: dict) -> dict:
    appointment["patient_name"] = _get_patient_name(store, appointment["patient_id"])
    appointment["patient_mrn"] = _get_patient_mrn(store, appointment["patient_id"])
    appointment["provider_name"] = _get_provider_name(store, appointment["provider_id"])
    return appointment


def _enrich_medical_record(store: dict[str, Any], record: dict) -> dict:
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    record["patient_mrn"] = _get_patient_mrn(store, record["patient_id"])
    record["provider_name"] = _get_provider_name(store, record["provider_id"])
    return record


# Patient Functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    for patient in store[PATIENTS].values():
        if patient["email"].lower() == data.email.lower():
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


def get_patients(store: dict[str, Any], search: str = None, status: str = None,
                 gender: str = None, sort_by: str = "last_name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PATIENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("mrn", "").lower() or
                 search_lower in i.get("phone", "").lower()]
    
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


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[PATIENTS].get(patient_id)


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store[PATIENTS].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data:
        for pid, patient in store[PATIENTS].items():
            if pid != patient_id and patient["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    record = store[PATIENTS].get(patient_id)
    if not record:
        return None
    
    today = date.today()
    for appointment in store[APPOINTMENTS].values():
        if appointment["patient_id"] == patient_id:
            appt_date = appointment["appointment_datetime"]
            if isinstance(appt_date, datetime):
                appt_date = appt_date.date()
            if appt_date >= today and appointment["status"] in ["scheduled", "confirmed"]:
                return {"error": "Cannot delete patient with future scheduled appointments"}
    
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return record


# Provider Functions
def create_provider(store: dict[str, Any], data: ProviderCreate) -> dict:
    if len(data.npi) != 10 or not data.npi.isdigit():
        return {"error": "NPI must be exactly 10 digits"}
    
    for provider in store[PROVIDERS].values():
        if provider["npi"] == data.npi:
            return {"error": "NPI already exists"}
        if provider["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[PROVIDERS][record_id] = record
    return record


def get_providers(store: dict[str, Any], search: str = None, specialty: str = None,
                  status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PROVIDERS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("npi", "").lower()]
    
    if specialty:
        items = [i for i in items if i.get("specialty") == specialty]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("last_name") or "")
    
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


def get_provider(store: dict[str, Any], provider_id: str) -> Optional[dict]:
    return store[PROVIDERS].get(provider_id)


def update_provider(store: dict[str, Any], provider_id: str, data: ProviderUpdate) -> Optional[dict]:
    record = store[PROVIDERS].get(provider_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "npi" in update_data:
        if len(update_data["npi"]) != 10 or not update_data["npi"].isdigit():
            return {"error": "NPI must be exactly 10 digits"}
        for pid, provider in store[PROVIDERS].items():
            if pid != provider_id and provider["npi"] == update_data["npi"]:
                return {"error": "NPI already exists"}
    
    if "email" in update_data:
        for pid, provider in store[PROVIDERS].items():
            if pid != provider_id and provider["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_provider(store: dict[str, Any], provider_id: str) -> Optional[dict]:
    record = store[PROVIDERS].get(provider_id)
    if not record:
        return None
    
    today = date.today()
    for appointment in store[APPOINTMENTS].values():
        if appointment["provider_id"] == provider_id:
            appt_date = appointment["appointment_datetime"]
            if isinstance(appt_date, datetime):
                appt_date = appt_date.date()
            if appt_date >= today and appointment["status"] in ["scheduled", "confirmed"]:
                return {"error": "Cannot delete provider with future scheduled appointments"}
    
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return record


# Appointment Functions
def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    patient = store[PATIENTS].get(data.patient_id)
    if not patient:
        return {"error": "Patient not found"}
    if patient.get("status") != "active":
        return {"error": "Cannot create appointment for inactive patient"}
    
    provider = store[PROVIDERS].get(data.provider_id)
    if not provider:
        return {"error": "Provider not found"}
    if provider.get("status") != "active":
        return {"error": "Cannot create appointment with inactive provider"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "scheduled",
        "cancellation_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store[APPOINTMENTS][record_id] = record
    return _enrich_appointment(store, record.copy())


def get_appointments(store: dict[str, Any], patient_id: str = None, provider_id: str = None,
                     status: str = None, date_from: str = None, date_to: str = None,
                     appointment_type: str = None, sort_by: str = "appointment_datetime",
                     order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[APPOINTMENTS].values())
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if provider_id:
        items = [i for i in items if i.get("provider_id") == provider_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if appointment_type:
        items = [i for i in items if i.get("appointment_type") == appointment_type]
    
    if date_from:
        try:
            from_date = datetime.strptime(date_from, "%Y-%m-%d").date()
            items = [i for i in items if i.get("appointment_datetime") and 
                     (i["appointment_datetime"].date() if isinstance(i["appointment_datetime"], datetime) 
                      else i["appointment_datetime"]) >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = datetime.strptime(date_to, "%Y-%m-%d").date()
            items = [i for i in items if i.get("appointment_datetime") and 
                     (i["appointment_datetime"].date() if isinstance(i["appointment_datetime"], datetime) 
                      else i["appointment_datetime"]) <= to_date]
        except ValueError:
            pass
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_appointment(store, i.copy()) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    record = store[APPOINTMENTS].get(appointment_id)
    if record:
        return _enrich_appointment(store, record.copy())
    return None


def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Optional[dict]:
    record = store[APPOINTMENTS].get(appointment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "provider_id" in update_data:
        provider = store[PROVIDERS].get(update_data["provider_id"])
        if not provider:
            return {"error": "Provider not found"}
        if provider.get("status") != "active":
            return {"error": "Cannot assign appointment to inactive provider"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_appointment(store, record.copy())


def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    record = store[APPOINTMENTS].get(appointment_id)
    if not record:
        return False
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    return True


def update_appointment_status(store: dict[str, Any], appointment_id: str, 
                              data: AppointmentStatusUpdate) -> Optional[dict]:
    record = store[APPOINTMENTS].get(appointment_id)
    if not record:
        return None
    
    if data.status == "cancelled" and not data.cancellation_reason:
        return {"error": "Cancellation reason is required when cancelling an appointment"}
    
    record["status"] = data.status
    if data.cancellation_reason:
        record["cancellation_reason"] = data.cancellation_reason
    record["updated_at"] = datetime.utcnow()
    return _enrich_appointment(store, record.copy())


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
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[MEDICAL_RECORDS][record_id] = record
    return _enrich_medical_record(store, record.copy())


def get_medical_records(store: dict[str, Any], patient_id: str = None, provider_id: str = None,
                        record_type: str = None, date_from: str = None, date_to: str = None,
                        sort_by: str = "encounter_date", order: str = "desc",
                        page: int = 1, page_size: int = 20) -> dict:
    items = list(store[MEDICAL_RECORDS].values())
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if provider_id:
        items = [i for i in items if i.get("provider_id") == provider_id]
    
    if record_type:
        items = [i for i in items if i.get("record_type") == record_type]
    
    if date_from:
        try:
            from_date = datetime.strptime(date_from, "%Y-%m-%d").date()
            items = [i for i in items if i.get("encounter_date") and i["encounter_date"] >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = datetime.strptime(date_to, "%Y-%m-%d").date()
            items = [i for i in items if i.get("encounter_date") and i["encounter_date"] <= to_date]
        except ValueError:
            pass
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_medical_record(store, i.copy()) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_medical_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store[MEDICAL_RECORDS].get(record_id)
    if record:
        return _enrich_medical_record(store, record.copy())
    return None


def update_medical_record(store: dict[str, Any], record_id: str, data: MedicalRecordUpdate) -> Optional[dict]:
    record = store[MEDICAL_RECORDS].get(record_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_medical_record(store, record.copy())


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
    records = list(store[MEDICAL_RECORDS].values())
    
    today = date.today()
    first_of_month = today.replace(day=1)
    
    todays_appointments = [
        a for a in appointments
        if a.get("appointment_datetime") and
        (a["appointment_datetime"].date() if isinstance(a["appointment_datetime"], datetime) 
         else a["appointment_datetime"]) == today
    ]
    
    return {
        "total_patients": len(patients),
        "active_patients": len([p for p in patients if p.get("status") == "active"]),
        "total_providers": len([p for p in providers if p.get("status") == "active"]),
        "todays_appointments": len(todays_appointments),
        "pending_appointments": len([a for a in todays_appointments if a.get("status") in ["scheduled", "confirmed"]]),
        "completed_today": len([a for a in todays_appointments if a.get("status") == "completed"]),
        "no_shows_today": len([a for a in todays_appointments if a.get("status") == "no_show"]),
        "total_records_this_month": len([
            r for r in records
            if r.get("encounter_date") and r["encounter_date"] >= first_of_month
        ])
    }


def get_todays_appointments(store: dict[str, Any], limit: int = 10) -> dict:
    appointments = list(store[APPOINTMENTS].values())
    today = date.today()
    
    todays = [
        a for a in appointments
        if a.get("appointment_datetime") and
        (a["appointment_datetime"].date() if isinstance(a["appointment_datetime"], datetime) 
         else a["appointment_datetime"]) == today
    ]
    
    todays.sort(key=lambda a: a.get("appointment_datetime") or "")
    
    limited = todays[:limit]
    enriched = [_enrich_appointment(store, a.copy()) for a in limited]
    
    return {
        "items": enriched,
        "total": len(todays)
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[PATIENTS]:
        return
    
    now = datetime.utcnow()
    today = date.today()
    
    # Create Patients
    patient1_id = str(uuid.uuid4())
    store[PATIENTS][patient1_id] = {
        "id": patient1_id,
        "mrn": "MRN-000001",
        "first_name": "John",
        "last_name": "Smith",
        "date_of_birth": date(1985, 3, 15),
        "gender": "male",
        "phone": "555-123-4567",
        "email": "john.smith@email.com",
        "address_line1": "123 Main St",
        "address_line2": "Apt 4B",
        "city": "Springfield",
        "state": "IL",
        "zip_code": "62701",
        "emergency_contact_name": "Jane Smith",
        "emergency_contact_phone": "555-123-4568",
        "insurance_provider": "Blue Cross Blue Shield",
        "insurance_policy_number": "BCBS123456789",
        "allergies": "Penicillin, Sulfa drugs",
        "status": "active",
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=5),
    }
    
    patient2_id = str(uuid.uuid4())
    store[PATIENTS][patient2_id] = {
        "id": patient2_id,
        "mrn": "MRN-000002",
        "first_name": "Maria",
        "last_name": "Garcia",
        "date_of_birth": date(1992, 7, 22),
        "gender": "female",
        "phone": "555-234-5678",
        "email": "maria.garcia@email.com",
        "address_line1": "456 Oak Ave",
        "address_line2": None,
        "city": "Springfield",
        "state": "IL",
        "zip_code": "62702",
        "emergency_contact_name": "Carlos Garcia",
        "emergency_contact_phone": "555-234-5679",
        "insurance_provider": "Aetna",
        "insurance_policy_number": "AET987654321",
        "allergies": None,
        "status": "active",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=10),
    }
    
    patient3_id = str(uuid.uuid4())
    store[PATIENTS][patient3_id] = {
        "id": patient3_id,
        "mrn": "MRN-000003",
        "first_name": "Robert",
        "last_name": "Johnson",
        "date_of_birth": date(1978, 11, 8),
        "gender": "male",
        "phone": "555-345-6789",
        "email": "robert.johnson@email.com",
        "address_line1": "789 Pine St",
        "address_line2": "Suite 200",
        "city": "Springfield",
        "state": "IL",
        "zip_code": "62703",
        "emergency_contact_name": "Linda Johnson",
        "emergency_contact_phone": "555-345-6780",
        "insurance_provider": "United Healthcare",
        "insurance_policy_number": "UHC456789012",
        "allergies": "Latex, Ibuprofen",
        "status": "active",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=2),
    }
    
    patient4_id = str(uuid.uuid4())
    store[PATIENTS][patient4_id] = {
        "id": patient4_id,
        "mrn": "MRN-000004",
        "first_name": "Emily",
        "last_name": "Chen",
        "date_of_birth": date(1988, 5, 30),
        "gender": "female",
        "phone": "555-456-7890",
        "email": "emily.chen@email.com",
        "address_line1": "321 Elm St",
        "address_line2": None,
        "city": "Springfield",
        "state": "IL",
        "zip_code": "62704",
        "emergency_contact_name": "Michael Chen",
        "emergency_contact_phone": "555-456-7891",
        "insurance_provider": "Cigna",
        "insurance_policy_number": "CIG789012345",
        "allergies": "Shellfish",
        "status": "active",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=1),
    }
    
    # Create Providers
    provider1_id = str(uuid.uuid4())
    store[PROVIDERS][provider1_id] = {
        "id": provider1_id,
        "first_name": "Sarah",
        "last_name": "Williams",
        "specialty": "Internal Medicine",
        "npi": "1234567890",
        "email": "sarah.williams@hospital.com",
        "phone": "555-100-0001",
        "department": "Primary Care",
        "status": "active",
        "created_at": now - timedelta(days=365),
        "updated_at": now - timedelta(days=30),
    }
    
    provider2_id = str(uuid.uuid4())
    store[PROVIDERS][provider2_id] = {
        "id": provider2_id,
        "first_name": "Michael",
        "last_name": "Brown",
        "specialty": "Cardiology",
        "npi": "2345678901",
        "email": "michael.brown@hospital.com",
        "phone": "555-100-0002",
        "department": "Cardiology",
        "status": "active",
        "created_at": now - timedelta(days=300),
        "updated_at": now - timedelta(days=15),
    }
    
    provider3_id = str(uuid.uuid4())
    store[PROVIDERS][provider3_id] = {
        "id": provider3_id,
        "first_name": "Jennifer",
        "last_name": "Davis",
        "specialty": "Family Medicine",
        "npi": "3456789012",
        "email": "jennifer.davis@hospital.com",
        "phone": "555-100-0003",
        "department": "Family Medicine",
        "status": "active",
        "created_at": now - timedelta(days=200),
        "updated_at": now - timedelta(days=7),
    }
    
    provider4_id = str(uuid.uuid4())
    store[PROVIDERS][provider4_id] = {
        "id": provider4_id,
        "first_name": "David",
        "last_name": "Martinez",
        "specialty": "Orthopedics",
        "npi": "4567890123",
        "email": "david.martinez@hospital.com",
        "phone": "555-100-0004",
        "department": "Orthopedics",
        "status": "on_leave",
        "created_at": now - timedelta(days=150),
        "updated_at": now - timedelta(days=3),
    }
    
    # Create Appointments
    appt1_id = str(uuid.uuid4())
    store[APPOINTMENTS][appt1_id] = {
        "id": appt1_id,
        "patient_id": patient1_id,
        "provider_id": provider1_id,
        "appointment_datetime": datetime.combine(today, datetime.min.time().replace(hour=9, minute=0)),
        "duration_minutes": 30,
        "appointment_type": "follow_up",
        "status": "scheduled",
        "reason_for_visit": "Blood pressure check",
        "notes": None,
        "cancellation_reason": None,
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=7),
    }
    
    appt2_id = str(uuid.uuid4())
    store[APPOINTMENTS][appt2_id] = {
        "id": appt2_id,
        "patient_id": patient2_id,
        "provider_id": provider2_id,
        "appointment_datetime": datetime.combine(today, datetime.min.time().replace(hour=10, minute=30)),
        "duration_minutes": 45,
        "appointment_type": "new_patient",
        "status": "confirmed",
        "reason_for_visit": "Cardiac evaluation",
        "notes": "Patient referred by PCP",
        "cancellation_reason": None,
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=2),
    }
    
    appt3_id = str(uuid.uuid4())
    store[APPOINTMENTS][appt3_id] = {
        "id": appt3_id,
        "patient_id": patient3_id,
        "provider_id": provider3_id,
        "appointment_datetime": datetime.combine(today, datetime.min.time().replace(hour=14, minute=0)),
        "duration_minutes": 30,
        "appointment_type": "routine",
        "status": "scheduled",
        "reason_for_visit": "Annual physical",
        "notes": None,
        "cancellation_reason": None,
        "created_at": now - timedelta(days=21),
        "updated_at": now - timedelta(days=21),
    }
    
    appt4_id = str(uuid.uuid4())
    store[APPOINTMENTS][appt4_id] = {
        "id": appt4_id,
        "patient_id": patient4_id,
        "provider_id": provider1_id,
        "appointment_datetime": datetime.combine(today + timedelta(days=3), datetime.min.time().replace(hour=11, minute=0)),
        "duration_minutes": 30,
        "appointment_type": "telehealth",
        "status": "scheduled",
        "reason_for_visit": "Medication review",
        "notes": "Virtual visit",
        "cancellation_reason": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    
    appt5_id = str(uuid.uuid4())
    store[APPOINTMENTS][appt5_id] = {
        "id": appt5_id,
        "patient_id": patient1_id,
        "provider_id": provider2_id,
        "appointment_datetime": datetime.combine(today - timedelta(days=7), datetime.min.time().replace(hour=15, minute=0)),
        "duration_minutes": 60,
        "appointment_type": "procedure",
        "status": "completed",
        "reason_for_visit": "Stress test",
        "notes": "Test completed successfully",
        "cancellation_reason": None,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=7),
    }
    
    # Create Medical Records
    record1_id = str(uuid.uuid4())
    store[MEDICAL_RECORDS][record1_id] = {
        "id": record1_id,
        "patient_id": patient1_id,
        "provider_id": provider1_id,
        "appointment_id": appt5_id,
        "encounter_date": today - timedelta(days=7),
        "record_type": "office_visit",
        "chief_complaint": "Routine follow-up for hypertension management",
        "subjective_notes": "Patient reports good compliance with medications. No headaches, dizziness, or chest pain.",
        "objective_notes": "Alert and oriented. Cardiovascular exam normal. No edema.",
        "assessment": "Essential hypertension, well-controlled",
        "plan": "Continue current medications. Return in 3 months.",
        "diagnosis_codes": "I10",
        "vitals_blood_pressure": "128/82",
        "vitals_heart_rate": 72,
        "vitals_temperature": 98.6,
        "vitals_weight": 185.5,
        "vitals_height": 70.0,
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=7),
    }
    
    record2_id = str(uuid.uuid4())
    store[MEDICAL_RECORDS][record2_id] = {
        "id": record2_id,
        "patient_id": patient2_id,
        "provider_id": provider3_id,
        "appointment_id": None,
        "encounter_date": today - timedelta(days=14),
        "record_type": "initial_evaluation",
        "chief_complaint": "New patient visit for general health evaluation",
        "subjective_notes": "28-year-old female presents for establishment of care. No significant past medical history.",
        "objective_notes": "General appearance healthy. All systems reviewed and within normal limits.",
        "assessment": "Healthy adult, establish care",
        "plan": "Routine lab work ordered. Schedule follow-up after results.",
        "diagnosis_codes": "Z00.00",
        "vitals_blood_pressure": "118/74",
        "vitals_heart_rate": 68,
        "vitals_temperature": 98.4,
        "vitals_weight": 142.0,
        "vitals_height": 64.0,
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=14),
    }
    
    record3_id = str(uuid.uuid4())
    store[MEDICAL_RECORDS][record3_id] = {
        "id": record3_id,
        "patient_id": patient3_id,
        "provider_id": provider2_id,
        "appointment_id": None,
        "encounter_date": today - timedelta(days=5),
        "record_type": "lab_result",
        "chief_complaint": "Lab results review",
        "subjective_notes": None,
        "objective_notes": "Lipid panel results: Total cholesterol 215, LDL 140, HDL 45, Triglycerides 150",
        "assessment": "Hyperlipidemia",
        "plan": "Discuss lifestyle modifications. Consider statin therapy at follow-up.",
        "diagnosis_codes": "E78.5",
        "vitals_blood_pressure": None,
        "vitals_heart_rate": None,
        "vitals_temperature": None,
        "vitals_weight": None,
        "vitals_height": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    
    record4_id = str(uuid.uuid4())
    store[MEDICAL_RECORDS][record4_id] = {
        "id": record4_id,
        "patient_id": patient1_id,
        "provider_id": provider2_id,
        "appointment_id": appt5_id,
        "encounter_date": today - timedelta(days=7),
        "record_type": "procedure",
        "chief_complaint": "Cardiac stress test",
        "subjective_notes": "Patient tolerated procedure well. No chest pain or shortness of breath during exercise.",
        "objective_notes": "Exercise stress test completed per protocol. Achieved 95% of maximum predicted heart rate.",
        "assessment": "Normal exercise stress test",
        "plan": "No further cardiac workup needed at this time. Continue current management.",
        "diagnosis_codes": "R00.0",
        "vitals_blood_pressure": "140/88",
        "vitals_heart_rate": 156,
        "vitals_temperature": None,
        "vitals_weight": None,
        "vitals_height": None,
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=7),
    }