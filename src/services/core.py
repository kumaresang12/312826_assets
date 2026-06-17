import uuid
import re
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    PatientCreate, PatientUpdate,
    ProviderCreate, ProviderUpdate,
    AppointmentCreate, AppointmentUpdate,
    MedicalRecordCreate, MedicalRecordUpdate
)

_PATIENTS = "patients"
_PROVIDERS = "providers"
_APPOINTMENTS = "appointments"
_MEDICAL_RECORDS = "medical_records"

# MRN counter
_mrn_counter = {"value": 0}


def _generate_mrn(store: dict[str, Any]) -> str:
    """Generate MRN in format MRN-NNNNNN"""
    existing_count = len(store[_PATIENTS])
    _mrn_counter["value"] = max(_mrn_counter["value"], existing_count) + 1
    return f"MRN-{_mrn_counter['value']:06d}"


def _validate_email(email: str) -> bool:
    """Basic email validation"""
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return bool(re.match(pattern, email))


def _check_email_unique_patient(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    """Check if email is unique among patients"""
    for patient_id, patient in store[_PATIENTS].items():
        if patient.get("email") == email and patient_id != exclude_id:
            return False
    return True


def _check_email_unique_provider(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    """Check if email is unique among providers"""
    for provider_id, provider in store[_PROVIDERS].items():
        if provider.get("email") == email and provider_id != exclude_id:
            return False
    return True


def _check_license_unique(store: dict[str, Any], license_number: str, exclude_id: Optional[str] = None) -> bool:
    """Check if license number is unique"""
    if not license_number:
        return True
    for provider_id, provider in store[_PROVIDERS].items():
        if provider.get("license_number") == license_number and provider_id != exclude_id:
            return False
    return True


def _check_npi_unique(store: dict[str, Any], npi_number: str, exclude_id: Optional[str] = None) -> bool:
    """Check if NPI number is unique"""
    if not npi_number:
        return True
    for provider_id, provider in store[_PROVIDERS].items():
        if provider.get("npi_number") == npi_number and provider_id != exclude_id:
            return False
    return True


def _get_patient_details(store: dict[str, Any], patient_id: str) -> dict:
    """Get patient name and MRN"""
    patient = store[_PATIENTS].get(patient_id)
    if patient:
        return {
            "patient_name": f"{patient['first_name']} {patient['last_name']}",
            "patient_mrn": patient["mrn"]
        }
    return {"patient_name": None, "patient_mrn": None}


def _get_provider_details(store: dict[str, Any], provider_id: str) -> dict:
    """Get provider name"""
    provider = store[_PROVIDERS].get(provider_id)
    if provider:
        return {"provider_name": f"{provider['first_name']} {provider['last_name']}"}
    return {"provider_name": None}


def _check_appointment_conflict(store: dict[str, Any], provider_id: str, 
                                 appointment_datetime: datetime, duration_minutes: int,
                                 exclude_id: Optional[str] = None) -> bool:
    """Check for scheduling conflicts"""
    new_start = appointment_datetime
    new_end = appointment_datetime + timedelta(minutes=duration_minutes)
    
    for appt_id, appt in store[_APPOINTMENTS].items():
        if appt_id == exclude_id:
            continue
        if appt.get("provider_id") != provider_id:
            continue
        if appt.get("status") in ["cancelled", "no_show"]:
            continue
        
        existing_start = appt["appointment_datetime"]
        if isinstance(existing_start, str):
            existing_start = datetime.fromisoformat(existing_start.replace("Z", "+00:00"))
        existing_end = existing_start + timedelta(minutes=appt["duration_minutes"])
        
        if new_start < existing_end and new_end > existing_start:
            return True
    return False


# Patient Functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    if not _validate_email(data.email):
        return {"error": "Invalid email format"}
    
    if not _check_email_unique_patient(store, data.email):
        return {"error": "Email already exists"}
    
    if data.date_of_birth >= date.today():
        return {"error": "Date of birth must be in the past"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    mrn = _generate_mrn(store)
    
    record = {
        "id": record_id,
        "mrn": mrn,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    store[_PATIENTS][record_id] = record
    return record


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[_PATIENTS].get(patient_id)


def get_patients(store: dict[str, Any], search: str = None, gender: str = None,
                 status: str = None, sort_by: str = "last_name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PATIENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("mrn", "").lower() or
            search_lower in i.get("phone", "").lower()
        )]
    
    if gender:
        items = [i for i in items if i.get("gender") == gender]
    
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


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store[_PATIENTS].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != record.get("email"):
        if not _validate_email(update_data["email"]):
            return {"error": "Invalid email format"}
        if not _check_email_unique_patient(store, update_data["email"], patient_id):
            return {"error": "Email already exists"}
    
    if "date_of_birth" in update_data and update_data["date_of_birth"] >= date.today():
        return {"error": "Date of birth must be in the past"}
    
    for field, value in update_data.items():
        if field != "mrn":  # MRN is immutable
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    record = store[_PATIENTS].get(patient_id)
    if not record:
        return False
    
    # Check for active appointments
    for appt in store[_APPOINTMENTS].values():
        if appt.get("patient_id") == patient_id and appt.get("status") not in ["cancelled", "completed", "no_show"]:
            return False
    
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True


# Provider Functions
def create_provider(store: dict[str, Any], data: ProviderCreate) -> dict:
    if not _validate_email(data.email):
        return {"error": "Invalid email format"}
    
    if not _check_email_unique_provider(store, data.email):
        return {"error": "Email already exists"}
    
    if data.license_number and not _check_license_unique(store, data.license_number):
        return {"error": "License number already exists"}
    
    if data.npi_number and not _check_npi_unique(store, data.npi_number):
        return {"error": "NPI number already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    store[_PROVIDERS][record_id] = record
    return record


def get_provider(store: dict[str, Any], provider_id: str) -> Optional[dict]:
    return store[_PROVIDERS].get(provider_id)


def get_providers(store: dict[str, Any], search: str = None, specialty: str = None,
                  status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PROVIDERS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("specialty", "").lower()
        )]
    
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


def update_provider(store: dict[str, Any], provider_id: str, data: ProviderUpdate) -> Optional[dict]:
    record = store[_PROVIDERS].get(provider_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != record.get("email"):
        if not _validate_email(update_data["email"]):
            return {"error": "Invalid email format"}
        if not _check_email_unique_provider(store, update_data["email"], provider_id):
            return {"error": "Email already exists"}
    
    if "license_number" in update_data and update_data["license_number"] != record.get("license_number"):
        if not _check_license_unique(store, update_data["license_number"], provider_id):
            return {"error": "License number already exists"}
    
    if "npi_number" in update_data and update_data["npi_number"] != record.get("npi_number"):
        if not _check_npi_unique(store, update_data["npi_number"], provider_id):
            return {"error": "NPI number already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_provider(store: dict[str, Any], provider_id: str) -> bool:
    record = store[_PROVIDERS].get(provider_id)
    if not record:
        return False
    
    # Check for future appointments
    now = datetime.utcnow()
    for appt in store[_APPOINTMENTS].values():
        if appt.get("provider_id") == provider_id:
            appt_dt = appt["appointment_datetime"]
            if isinstance(appt_dt, str):
                appt_dt = datetime.fromisoformat(appt_dt.replace("Z", "+00:00"))
            if appt_dt > now and appt.get("status") not in ["cancelled", "completed", "no_show"]:
                return False
    
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True


# Appointment Functions
def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    # Validate patient exists
    patient = store[_PATIENTS].get(data.patient_id)
    if not patient:
        return {"error": "Patient not found"}
    
    # Validate provider exists and is active
    provider = store[_PROVIDERS].get(data.provider_id)
    if not provider:
        return {"error": "Provider not found"}
    if provider.get("status") != "active":
        return {"error": "Provider not found or inactive"}
    
    # Validate appointment is in future
    if data.appointment_datetime <= datetime.utcnow():
        return {"error": "Appointment datetime must be in the future"}
    
    # Check for conflicts
    if _check_appointment_conflict(store, data.provider_id, data.appointment_datetime, data.duration_minutes):
        return {"error": "Scheduling conflict with existing appointment"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    patient_details = _get_patient_details(store, data.patient_id)
    provider_details = _get_provider_details(store, data.provider_id)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        **patient_details,
        **provider_details,
        "status": "scheduled",
        "created_at": now,
        "updated_at": now
    }
    store[_APPOINTMENTS][record_id] = record
    return record


def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    record = store[_APPOINTMENTS].get(appointment_id)
    if record:
        patient_details = _get_patient_details(store, record.get("patient_id"))
        provider_details = _get_provider_details(store, record.get("provider_id"))
        return {**record, **patient_details, **provider_details}
    return None


def get_appointments(store: dict[str, Any], patient_id: str = None, provider_id: str = None,
                     status: str = None, date_from: date = None, date_to: date = None,
                     sort_by: str = "appointment_datetime", order: str = "asc",
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_APPOINTMENTS].values())
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if provider_id:
        items = [i for i in items if i.get("provider_id") == provider_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from:
        items = [i for i in items if (
            i.get("appointment_datetime") and
            (i["appointment_datetime"].date() if isinstance(i["appointment_datetime"], datetime) 
             else datetime.fromisoformat(str(i["appointment_datetime"]).replace("Z", "+00:00")).date()) >= date_from
        )]
    
    if date_to:
        items = [i for i in items if (
            i.get("appointment_datetime") and
            (i["appointment_datetime"].date() if isinstance(i["appointment_datetime"], datetime)
             else datetime.fromisoformat(str(i["appointment_datetime"]).replace("Z", "+00:00")).date()) <= date_to
        )]
    
    # Add patient and provider details
    for item in items:
        patient_details = _get_patient_details(store, item.get("patient_id"))
        provider_details = _get_provider_details(store, item.get("provider_id"))
        item.update(patient_details)
        item.update(provider_details)
    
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
    record = store[_APPOINTMENTS].get(appointment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate provider if changed
    if "provider_id" in update_data and update_data["provider_id"] != record.get("provider_id"):
        provider = store[_PROVIDERS].get(update_data["provider_id"])
        if not provider or provider.get("status") != "active":
            return {"error": "Provider not found or inactive"}
    
    # Check for conflicts if datetime or provider changed
    provider_id = update_data.get("provider_id", record.get("provider_id"))
    appt_datetime = update_data.get("appointment_datetime", record.get("appointment_datetime"))
    duration = update_data.get("duration_minutes", record.get("duration_minutes"))
    
    if "appointment_datetime" in update_data or "provider_id" in update_data:
        if _check_appointment_conflict(store, provider_id, appt_datetime, duration, appointment_id):
            return {"error": "Scheduling conflict with existing appointment"}
    
    for field, value in update_data.items():
        if field != "patient_id":  # patient_id is immutable
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Update patient/provider details
    patient_details = _get_patient_details(store, record.get("patient_id"))
    provider_details = _get_provider_details(store, record.get("provider_id"))
    record.update(patient_details)
    record.update(provider_details)
    
    return record


def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    record = store[_APPOINTMENTS].get(appointment_id)
    if not record:
        return False
    
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    return True


# Medical Record Functions
def create_medical_record(store: dict[str, Any], data: MedicalRecordCreate) -> dict:
    # Validate patient exists
    patient = store[_PATIENTS].get(data.patient_id)
    if not patient:
        return {"error": "Patient not found"}
    
    # Validate provider exists
    provider = store[_PROVIDERS].get(data.provider_id)
    if not provider:
        return {"error": "Provider not found"}
    
    # Validate record date is not in future
    if data.record_date > date.today():
        return {"error": "Record date cannot be in the future"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    patient_details = _get_patient_details(store, data.patient_id)
    provider_details = _get_provider_details(store, data.provider_id)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        **patient_details,
        **provider_details,
        "created_at": now,
        "updated_at": now
    }
    store[_MEDICAL_RECORDS][record_id] = record
    return record


def get_medical_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store[_MEDICAL_RECORDS].get(record_id)
    if record:
        patient_details = _get_patient_details(store, record.get("patient_id"))
        provider_details = _get_provider_details(store, record.get("provider_id"))
        return {**record, **patient_details, **provider_details}
    return None


def get_medical_records(store: dict[str, Any], patient_id: str = None, provider_id: str = None,
                        record_type: str = None, date_from: date = None, date_to: date = None,
                        sort_by: str = "record_date", order: str = "desc",
                        page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_MEDICAL_RECORDS].values())
    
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
    
    # Add patient and provider details
    for item in items:
        patient_details = _get_patient_details(store, item.get("patient_id"))
        provider_details = _get_provider_details(store, item.get("provider_id"))
        item.update(patient_details)
        item.update(provider_details)
    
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


def update_medical_record(store: dict[str, Any], record_id: str, data: MedicalRecordUpdate) -> Optional[dict]:
    record = store[_MEDICAL_RECORDS].get(record_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "record_date" in update_data and update_data["record_date"] > date.today():
        return {"error": "Record date cannot be in the future"}
    
    for field, value in update_data.items():
        if field != "patient_id":  # patient_id is immutable
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Update patient/provider details
    patient_details = _get_patient_details(store, record.get("patient_id"))
    provider_details = _get_provider_details(store, record.get("provider_id"))
    record.update(patient_details)
    record.update(provider_details)
    
    return record


def delete_medical_record(store: dict[str, Any], record_id: str) -> bool:
    if record_id not in store[_MEDICAL_RECORDS]:
        return False
    del store[_MEDICAL_RECORDS][record_id]
    return True


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_PATIENTS]:
        return  # Already seeded
    
    # Create providers first
    from src.schemas import ProviderCreate
    providers_data = [
        ProviderCreate(
            first_name="Sarah",
            last_name="Johnson",
            specialty="Internal Medicine",
            email="sarah.johnson@hospital.com",
            phone="555-0101",
            license_number="MD12345",
            npi_number="1234567890"
        ),
        ProviderCreate(
            first_name="Michael",
            last_name="Chen",
            specialty="Cardiology",
            email="michael.chen@hospital.com",
            phone="555-0102",
            license_number="MD12346",
            npi_number="1234567891"
        ),
        ProviderCreate(
            first_name="Emily",
            last_name="Rodriguez",
            specialty="Pediatrics",
            email="emily.rodriguez@hospital.com",
            phone="555-0103",
            license_number="MD12347",
            npi_number="1234567892"
        ),
        ProviderCreate(
            first_name="David",
            last_name="Williams",
            specialty="Orthopedics",
            email="david.williams@hospital.com",
            phone="555-0104",
            license_number="MD12348",
            npi_number="1234567893"
        )
    ]
    
    provider_ids = []
    for provider_data in providers_data:
        result = create_provider(store, provider_data)
        provider_ids.append(result["id"])
    
    # Create patients
    from src.schemas import PatientCreate
    patients_data = [
        PatientCreate(
            first_name="John",
            last_name="Smith",
            date_of_birth=date(1985, 3, 15),
            gender="male",
            phone="555-1001",
            email="john.smith@email.com",
            address_street="123 Main St",
            address_city="Springfield",
            address_state="IL",
            address_zip="62701",
            emergency_contact_name="Jane Smith",
            emergency_contact_phone="555-1002",
            insurance_provider="Blue Cross",
            insurance_policy_number="BC123456"
        ),
        PatientCreate(
            first_name="Maria",
            last_name="Garcia",
            date_of_birth=date(1990, 7, 22),
            gender="female",
            phone="555-1003",
            email="maria.garcia@email.com",
            address_street="456 Oak Ave",
            address_city="Springfield",
            address_state="IL",
            address_zip="62702",
            emergency_contact_name="Carlos Garcia",
            emergency_contact_phone="555-1004",
            insurance_provider="Aetna",
            insurance_policy_number="AE789012"
        ),
        PatientCreate(
            first_name="Robert",
            last_name="Brown",
            date_of_birth=date(1978, 11, 8),
            gender="male",
            phone="555-1005",
            email="robert.brown@email.com",
            address_street="789 Elm Dr",
            address_city="Springfield",
            address_state="IL",
            address_zip="62703",
            insurance_provider="United Health",
            insurance_policy_number="UH345678"
        ),
        PatientCreate(
            first_name="Lisa",
            last_name="Anderson",
            date_of_birth=date(1995, 5, 30),
            gender="female",
            phone="555-1006",
            email="lisa.anderson@email.com",
            address_street="321 Pine Ln",
            address_city="Springfield",
            address_state="IL",
            address_zip="62704",
            emergency_contact_name="Tom Anderson",
            emergency_contact_phone="555-1007"
        )
    ]
    
    patient_ids = []
    for patient_data in patients_data:
        result = create_patient(store, patient_data)
        patient_ids.append(result["id"])
    
    # Create appointments
    from src.schemas import AppointmentCreate
    now = datetime.utcnow()
    appointments_data = [
        AppointmentCreate(
            patient_id=patient_ids[0],
            provider_id=provider_ids[0],
            appointment_datetime=now + timedelta(days=7, hours=9),
            duration_minutes=30,
            appointment_type="consultation",
            reason="Annual checkup",
            notes="First visit for the year"
        ),
        AppointmentCreate(
            patient_id=patient_ids[1],
            provider_id=provider_ids[1],
            appointment_datetime=now + timedelta(days=3, hours=14),
            duration_minutes=45,
            appointment_type="follow_up",
            reason="Heart palpitations follow-up"
        ),
        AppointmentCreate(
            patient_id=patient_ids[2],
            provider_id=provider_ids[3],
            appointment_datetime=now + timedelta(days=10, hours=10),
            duration_minutes=60,
            appointment_type="procedure",
            reason="Knee examination"
        ),
        AppointmentCreate(
            patient_id=patient_ids[3],
            provider_id=provider_ids[0],
            appointment_datetime=now + timedelta(days=5, hours=11),
            duration_minutes=30,
            appointment_type="urgent",
            reason="Persistent headache"
        )
    ]
    
    appointment_ids = []
    for appt_data in appointments_data:
        result = create_appointment(store, appt_data)
        if "id" in result:
            appointment_ids.append(result["id"])
    
    # Create medical records
    from src.schemas import MedicalRecordCreate
    records_data = [
        MedicalRecordCreate(
            patient_id=patient_ids[0],
            provider_id=provider_ids[0],
            record_type="clinical_note",
            record_date=date.today() - timedelta(days=30),
            chief_complaint="Routine checkup",
            diagnosis="Healthy adult male",
            diagnosis_code="Z00.00",
            vital_signs="BP: 120/80, HR: 72, Temp: 98.6F",
            notes="Patient in good health, recommended annual flu shot"
        ),
        MedicalRecordCreate(
            patient_id=patient_ids[1],
            provider_id=provider_ids[1],
            record_type="lab_result",
            record_date=date.today() - timedelta(days=14),
            chief_complaint="Fatigue and palpitations",
            diagnosis="Iron deficiency anemia",
            diagnosis_code="D50.9",
            lab_results="Hemoglobin: 10.5 g/dL, Ferritin: 12 ng/mL",
            treatment_plan="Iron supplementation 325mg daily",
            medications="Ferrous sulfate 325mg"
        ),
        MedicalRecordCreate(
            patient_id=patient_ids[2],
            provider_id=provider_ids[3],
            record_type="imaging",
            record_date=date.today() - timedelta(days=7),
            chief_complaint="Knee pain after fall",
            diagnosis="Knee contusion",
            diagnosis_code="S80.00",
            notes="X-ray shows no fracture, soft tissue swelling present",
            treatment_plan="RICE protocol, follow up in 2 weeks"
        ),
        MedicalRecordCreate(
            patient_id=patient_ids[0],
            provider_id=provider_ids[0],
            record_type="prescription",
            record_date=date.today() - timedelta(days=60),
            diagnosis="Seasonal allergies",
            diagnosis_code="J30.1",
            medications="Cetirizine 10mg daily as needed",
            allergies="None known"
        )
    ]
    
    for record_data in records_data:
        create_medical_record(store, record_data)