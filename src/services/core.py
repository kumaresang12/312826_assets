import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    PatientCreate, PatientUpdate,
    ProviderCreate, ProviderUpdate,
    AppointmentCreate, AppointmentUpdate,
    MedicalRecordCreate, MedicalRecordUpdate
)

PATIENTS = "patients"
PROVIDERS = "providers"
APPOINTMENTS = "appointments"
MEDICAL_RECORDS = "medical_records"

_mrn_counter = 0


def _next_mrn(store: dict[str, Any]) -> str:
    global _mrn_counter
    _mrn_counter = max(_mrn_counter, len(store[PATIENTS]))
    _mrn_counter += 1
    return f"MRN-{_mrn_counter:06d}"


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


def _check_email_unique_patient(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    for pid, patient in store[PATIENTS].items():
        if patient.get("email") == email and pid != exclude_id:
            return False
    return True


def _check_email_unique_provider(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    for pid, provider in store[PROVIDERS].items():
        if provider.get("email") == email and pid != exclude_id:
            return False
    return True


def _has_future_appointments_patient(store: dict[str, Any], patient_id: str) -> bool:
    now = datetime.utcnow()
    for appt in store[APPOINTMENTS].values():
        if appt.get("patient_id") == patient_id:
            appt_dt = appt.get("appointment_datetime")
            if isinstance(appt_dt, datetime) and appt_dt > now:
                if appt.get("status") not in ["cancelled", "completed", "no_show"]:
                    return True
    return False


def _has_future_appointments_provider(store: dict[str, Any], provider_id: str) -> bool:
    now = datetime.utcnow()
    for appt in store[APPOINTMENTS].values():
        if appt.get("provider_id") == provider_id:
            appt_dt = appt.get("appointment_datetime")
            if isinstance(appt_dt, datetime) and appt_dt > now:
                if appt.get("status") not in ["cancelled", "completed", "no_show"]:
                    return True
    return False


def _check_appointment_conflict(store: dict[str, Any], provider_id: str, start_dt: datetime, duration: int, exclude_id: Optional[str] = None) -> bool:
    end_dt = start_dt + timedelta(minutes=duration)
    for appt_id, appt in store[APPOINTMENTS].items():
        if appt_id == exclude_id:
            continue
        if appt.get("provider_id") != provider_id:
            continue
        if appt.get("status") in ["cancelled", "no_show"]:
            continue
        appt_start = appt.get("appointment_datetime")
        if not isinstance(appt_start, datetime):
            continue
        appt_end = appt_start + timedelta(minutes=appt.get("duration_minutes", 30))
        if start_dt < appt_end and end_dt > appt_start:
            return True
    return False


# Patient Functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    if not _check_email_unique_patient(store, data.email):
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


def get_patients(store: dict[str, Any], search: str = None, status: str = None,
                 gender: str = None, sort_by: str = "last_name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PATIENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("mrn", "").lower() or
            search_lower in i.get("phone", "").lower()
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
    record = store[PATIENTS].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data and update_data["email"] != record.get("email"):
        if not _check_email_unique_patient(store, update_data["email"], patient_id):
            return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        if field not in ["id", "mrn"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> Any:
    record = store[PATIENTS].get(patient_id)
    if not record:
        return False
    
    if _has_future_appointments_patient(store, patient_id):
        return {"error": "Cannot delete patient with future appointments"}
    
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True


# Provider Functions
def create_provider(store: dict[str, Any], data: ProviderCreate) -> dict:
    if not _check_email_unique_provider(store, data.email):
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


def get_provider(store: dict[str, Any], provider_id: str) -> Optional[dict]:
    return store[PROVIDERS].get(provider_id)


def get_providers(store: dict[str, Any], search: str = None, specialty: str = None,
                  status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PROVIDERS].values())
    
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
    
    items.sort(key=lambda i: i.get("last_name", ""))
    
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
    record = store[PROVIDERS].get(provider_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data and update_data["email"] != record.get("email"):
        if not _check_email_unique_provider(store, update_data["email"], provider_id):
            return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        if field != "id":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_provider(store: dict[str, Any], provider_id: str) -> Any:
    record = store[PROVIDERS].get(provider_id)
    if not record:
        return False
    
    if _has_future_appointments_provider(store, provider_id):
        return {"error": "Cannot delete provider with future appointments"}
    
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True


# Appointment Functions
def _enrich_appointment(store: dict[str, Any], appt: dict) -> dict:
    enriched = dict(appt)
    enriched["patient_name"] = _get_patient_name(store, appt.get("patient_id", ""))
    enriched["patient_mrn"] = _get_patient_mrn(store, appt.get("patient_id", ""))
    enriched["provider_name"] = _get_provider_name(store, appt.get("provider_id", ""))
    return enriched


def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    patient = store[PATIENTS].get(data.patient_id)
    if not patient:
        return {"error": "Patient not found"}
    if patient.get("status") != "active":
        return {"error": "Patient must be active to book appointments"}
    
    provider = store[PROVIDERS].get(data.provider_id)
    if not provider:
        return {"error": "Provider not found"}
    if provider.get("status") != "active":
        return {"error": "Provider must be active to accept appointments"}
    
    if _check_appointment_conflict(store, data.provider_id, data.appointment_datetime, data.duration_minutes):
        return {"error": "Appointment conflicts with existing appointment"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "scheduled",
        "created_at": now,
        "updated_at": now,
    }
    store[APPOINTMENTS][record_id] = record
    return _enrich_appointment(store, record)


def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    appt = store[APPOINTMENTS].get(appointment_id)
    if not appt:
        return None
    return _enrich_appointment(store, appt)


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
            items = [i for i in items if i.get("appointment_datetime") and i["appointment_datetime"].date() >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = datetime.strptime(date_to, "%Y-%m-%d").date()
            items = [i for i in items if i.get("appointment_datetime") and i["appointment_datetime"].date() <= to_date]
        except ValueError:
            pass
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_appointment(store, appt) for appt in paginated]
    
    return {
        "items": enriched,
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
    
    if "provider_id" in update_data:
        provider = store[PROVIDERS].get(update_data["provider_id"])
        if not provider:
            return {"error": "Provider not found"}
    
    new_provider = update_data.get("provider_id", record.get("provider_id"))
    new_datetime = update_data.get("appointment_datetime", record.get("appointment_datetime"))
    new_duration = update_data.get("duration_minutes", record.get("duration_minutes"))
    
    if "appointment_datetime" in update_data or "provider_id" in update_data:
        if _check_appointment_conflict(store, new_provider, new_datetime, new_duration, appointment_id):
            return {"error": "Appointment conflicts with existing appointment"}
    
    for field, value in update_data.items():
        if field not in ["id", "patient_id"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_appointment(store, record)


def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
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
        "in_progress": ["completed", "cancelled"],
        "completed": [],
        "cancelled": [],
        "no_show": []
    }
    
    if new_status not in valid_transitions.get(current_status, []) and new_status != current_status:
        return {"error": f"Invalid status transition from {current_status} to {new_status}"}
    
    record["status"] = new_status
    record["updated_at"] = datetime.utcnow()
    return _enrich_appointment(store, record)


# Medical Record Functions
def _enrich_medical_record(store: dict[str, Any], record: dict) -> dict:
    enriched = dict(record)
    enriched["patient_name"] = _get_patient_name(store, record.get("patient_id", ""))
    enriched["patient_mrn"] = _get_patient_mrn(store, record.get("patient_id", ""))
    enriched["provider_name"] = _get_provider_name(store, record.get("provider_id", ""))
    return enriched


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
    return _enrich_medical_record(store, record)


def get_medical_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store[MEDICAL_RECORDS].get(record_id)
    if not record:
        return None
    return _enrich_medical_record(store, record)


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
    items.sort(key=lambda i: i.get(sort_by) or date.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_medical_record(store, rec) for rec in paginated]
    
    return {
        "items": enriched,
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
        if field not in ["id", "patient_id", "provider_id", "appointment_id"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_medical_record(store, record)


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
    total_providers = len(providers)
    
    todays_appointments = sum(
        1 for a in appointments
        if a.get("appointment_datetime") and a["appointment_datetime"].date() == today
    )
    
    pending_appointments = sum(
        1 for a in appointments
        if a.get("appointment_datetime") and a["appointment_datetime"].date() == today
        and a.get("status") in ["scheduled", "confirmed"]
    )
    
    completed_today = sum(
        1 for a in appointments
        if a.get("appointment_datetime") and a["appointment_datetime"].date() == today
        and a.get("status") == "completed"
    )
    
    no_shows_today = sum(
        1 for a in appointments
        if a.get("appointment_datetime") and a["appointment_datetime"].date() == today
        and a.get("status") == "no_show"
    )
    
    return {
        "total_patients": total_patients,
        "active_patients": active_patients,
        "total_providers": total_providers,
        "todays_appointments": todays_appointments,
        "pending_appointments": pending_appointments,
        "completed_today": completed_today,
        "no_shows_today": no_shows_today
    }


def get_todays_appointments(store: dict[str, Any], limit: int = 10) -> dict:
    appointments = list(store[APPOINTMENTS].values())
    today = date.today()
    
    todays = [
        a for a in appointments
        if a.get("appointment_datetime") and a["appointment_datetime"].date() == today
    ]
    
    todays.sort(key=lambda a: a.get("appointment_datetime") or datetime.min)
    
    limited = todays[:limit]
    enriched = [_enrich_appointment(store, appt) for appt in limited]
    
    return {
        "items": enriched,
        "total": len(todays)
    }


# Seed Data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store[PATIENTS]:
        return
    
    # Create Providers
    provider1 = create_provider(store, ProviderCreate(
        first_name="Sarah",
        last_name="Johnson",
        specialty="Family Medicine",
        email="sarah.johnson@hospital.com",
        phone="555-0101",
        license_number="MD12345",
        npi_number="1234567890"
    ))
    
    provider2 = create_provider(store, ProviderCreate(
        first_name="Michael",
        last_name="Chen",
        specialty="Internal Medicine",
        email="michael.chen@hospital.com",
        phone="555-0102",
        license_number="MD12346",
        npi_number="1234567891"
    ))
    
    provider3 = create_provider(store, ProviderCreate(
        first_name="Emily",
        last_name="Rodriguez",
        specialty="Cardiology",
        email="emily.rodriguez@hospital.com",
        phone="555-0103",
        license_number="MD12347",
        npi_number="1234567892"
    ))
    
    # Create Patients
    patient1 = create_patient(store, PatientCreate(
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
        insurance_policy_number="BC123456",
        allergies="Penicillin"
    ))
    
    patient2 = create_patient(store, PatientCreate(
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
        insurance_provider="Aetna",
        insurance_policy_number="AE789012"
    ))
    
    patient3 = create_patient(store, PatientCreate(
        first_name="Robert",
        last_name="Williams",
        date_of_birth=date(1978, 11, 8),
        gender="male",
        phone="555-1004",
        email="robert.williams@email.com",
        address_street="789 Elm Blvd",
        address_city="Springfield",
        address_state="IL",
        address_zip="62703",
        allergies="Sulfa drugs, Latex"
    ))
    
    patient4 = create_patient(store, PatientCreate(
        first_name="Jennifer",
        last_name="Brown",
        date_of_birth=date(1995, 5, 30),
        gender="female",
        phone="555-1005",
        email="jennifer.brown@email.com",
        address_street="321 Pine Rd",
        address_city="Springfield",
        address_state="IL",
        address_zip="62704",
        insurance_provider="United Health",
        insurance_policy_number="UH456789"
    ))
    
    # Create Appointments
    today = date.today()
    
    appt1 = create_appointment(store, AppointmentCreate(
        patient_id=patient1["id"],
        provider_id=provider1["id"],
        appointment_datetime=datetime.combine(today, datetime.min.time().replace(hour=9, minute=0)),
        appointment_type="follow_up",
        duration_minutes=30,
        reason_for_visit="Follow-up for hypertension management"
    ))
    
    appt2 = create_appointment(store, AppointmentCreate(
        patient_id=patient2["id"],
        provider_id=provider1["id"],
        appointment_datetime=datetime.combine(today, datetime.min.time().replace(hour=10, minute=0)),
        appointment_type="annual_physical",
        duration_minutes=60,
        reason_for_visit="Annual wellness exam"
    ))
    
    appt3 = create_appointment(store, AppointmentCreate(
        patient_id=patient3["id"],
        provider_id=provider3["id"],
        appointment_datetime=datetime.combine(today, datetime.min.time().replace(hour=14, minute=30)),
        appointment_type="initial_visit",
        duration_minutes=45,
        reason_for_visit="Chest pain evaluation"
    ))
    
    appt4 = create_appointment(store, AppointmentCreate(
        patient_id=patient4["id"],
        provider_id=provider2["id"],
        appointment_datetime=datetime.combine(today + timedelta(days=1), datetime.min.time().replace(hour=11, minute=0)),
        appointment_type="telehealth",
        duration_minutes=30,
        reason_for_visit="Medication review"
    ))
    
    # Create Medical Records
    create_medical_record(store, MedicalRecordCreate(
        patient_id=patient1["id"],
        provider_id=provider1["id"],
        encounter_date=today - timedelta(days=30),
        record_type="office_visit",
        chief_complaint="Elevated blood pressure readings at home",
        subjective_notes="Patient reports BP readings averaging 145/92 over past 2 weeks",
        objective_notes="BP: 148/94, HR: 78, Weight: 185 lbs",
        assessment="Essential hypertension, uncontrolled",
        plan="Increase lisinopril to 20mg daily. Follow up in 4 weeks.",
        diagnosis_codes="I10",
        vitals_bp="148/94",
        vitals_pulse=78,
        vitals_weight=185.0
    ))
    
    create_medical_record(store, MedicalRecordCreate(
        patient_id=patient3["id"],
        provider_id=provider2["id"],
        encounter_date=today - timedelta(days=14),
        record_type="initial_evaluation",
        chief_complaint="Intermittent chest discomfort",
        subjective_notes="Patient describes occasional chest tightness with exertion",
        objective_notes="BP: 132/84, HR: 72, Lungs clear, Heart RRR no murmur",
        assessment="Chest pain, likely musculoskeletal. R/O cardiac etiology.",
        plan="Order stress test and lipid panel. Refer to cardiology.",
        diagnosis_codes="R07.9",
        vitals_bp="132/84",
        vitals_pulse=72,
        vitals_temp=98.6,
        vitals_weight=195.0,
        vitals_height=70.0
    ))
    
    create_medical_record(store, MedicalRecordCreate(
        patient_id=patient2["id"],
        provider_id=provider1["id"],
        encounter_date=today - timedelta(days=365),
        record_type="office_visit",
        chief_complaint="Annual physical exam",
        subjective_notes="Patient feels well, no concerns",
        objective_notes="General: Well-appearing. HEENT: Normal. Lungs: Clear",
        assessment="Healthy adult female. Due for routine screening.",
        plan="Order mammogram, Pap smear. Continue current medications.",
        diagnosis_codes="Z00.00",
        vitals_bp="118/76",
        vitals_pulse=68,
        vitals_temp=98.4,
        vitals_weight=140.0,
        vitals_height=64.0
    ))