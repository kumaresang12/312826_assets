import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from fastapi import HTTPException

from src.schemas import (
    PatientCreateRequest, PatientUpdateRequest,
    ProviderCreateRequest, ProviderUpdateRequest,
    AppointmentCreateRequest, AppointmentUpdateRequest,
    MedicalRecordCreateRequest, MedicalRecordUpdateRequest
)
from src.database import get_store

PATIENTS = "patients"
PROVIDERS = "providers"
APPOINTMENTS = "appointments"
MEDICAL_RECORDS = "medical_records"

_mrn_counter = 0


def _next_mrn(store: dict[str, Any]) -> str:
    global _mrn_counter
    _mrn_counter = len(store[PATIENTS]) + 1
    return f"MRN-{_mrn_counter:08d}"


# Patient functions
def create_patient(store: dict[str, Any], data: PatientCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    mrn = _next_mrn(store)
    
    record = {
        "id": record_id,
        "mrn": mrn,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "date_of_birth": data.date_of_birth,
        "gender": data.gender,
        "email": data.email,
        "phone": data.phone,
        "address_line1": data.address_line1,
        "address_line2": data.address_line2,
        "city": data.city,
        "state": data.state,
        "zip_code": data.zip_code,
        "insurance_provider": data.insurance_provider,
        "insurance_policy_number": data.insurance_policy_number,
        "insurance_group_number": data.insurance_group_number,
        "insurance_status": "pending",
        "emergency_contact_name": data.emergency_contact_name,
        "emergency_contact_phone": data.emergency_contact_phone,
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
    search: Optional[str] = None,
    status: Optional[str] = None,
    insurance_status: Optional[str] = None,
    sort_by: str = "last_name",
    order: str = "asc",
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
    
    if insurance_status:
        items = [i for i in items if i.get("insurance_status") == insurance_status]
    
    reverse = order == "desc"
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


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdateRequest) -> Optional[dict]:
    record = store[PATIENTS].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field != "mrn":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    record = store[PATIENTS].get(patient_id)
    if not record:
        return False
    
    today = date.today()
    future_appointments = [
        a for a in store[APPOINTMENTS].values()
        if a.get("patient_id") == patient_id
        and a.get("scheduled_at").date() >= today
        and a.get("status") not in ["cancelled", "completed", "no_show"]
    ]
    
    if future_appointments:
        raise HTTPException(status_code=400, detail="Cannot deactivate patient with future appointments")
    
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True


# Provider functions
def create_provider(store: dict[str, Any], data: ProviderCreateRequest) -> dict:
    if not data.npi.isdigit() or len(data.npi) != 10:
        raise HTTPException(status_code=400, detail="NPI must be exactly 10 numeric digits")
    
    existing_npi = [p for p in store[PROVIDERS].values() if p.get("npi") == data.npi]
    if existing_npi:
        raise HTTPException(status_code=400, detail="NPI already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "npi": data.npi,
        "specialty": data.specialty,
        "email": data.email,
        "phone": data.phone,
        "department": data.department,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[PROVIDERS][record_id] = record
    return record


def get_provider(store: dict[str, Any], provider_id: str) -> Optional[dict]:
    return store[PROVIDERS].get(provider_id)


def get_providers(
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
            or search_lower in i.get("npi", "").lower()
        ]
    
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


def update_provider(store: dict[str, Any], provider_id: str, data: ProviderUpdateRequest) -> Optional[dict]:
    record = store[PROVIDERS].get(provider_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field != "npi":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_provider(store: dict[str, Any], provider_id: str) -> bool:
    record = store[PROVIDERS].get(provider_id)
    if not record:
        return False
    
    today = date.today()
    future_appointments = [
        a for a in store[APPOINTMENTS].values()
        if a.get("provider_id") == provider_id
        and a.get("scheduled_at").date() >= today
        and a.get("status") not in ["cancelled", "completed", "no_show"]
    ]
    
    if future_appointments:
        raise HTTPException(status_code=400, detail="Cannot deactivate provider with future appointments")
    
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True


# Appointment functions
def _check_scheduling_conflict(
    store: dict[str, Any],
    provider_id: str,
    scheduled_at: datetime,
    duration_minutes: int,
    exclude_appointment_id: Optional[str] = None
) -> bool:
    end_time = scheduled_at + timedelta(minutes=duration_minutes)
    
    for appt in store[APPOINTMENTS].values():
        if appt.get("id") == exclude_appointment_id:
            continue
        if appt.get("provider_id") != provider_id:
            continue
        if appt.get("status") in ["cancelled", "no_show"]:
            continue
        
        appt_start = appt.get("scheduled_at")
        appt_end = appt_start + timedelta(minutes=appt.get("duration_minutes", 0))
        
        if not (end_time <= appt_start or scheduled_at >= appt_end):
            return True
    
    return False


def _enrich_appointment(store: dict[str, Any], appointment: dict) -> dict:
    patient = store[PATIENTS].get(appointment.get("patient_id"))
    provider = store[PROVIDERS].get(appointment.get("provider_id"))
    
    result = dict(appointment)
    if patient:
        result["patient_name"] = f"{patient.get('first_name', '')} {patient.get('last_name', '')}"
        result["patient_mrn"] = patient.get("mrn")
    else:
        result["patient_name"] = None
        result["patient_mrn"] = None
    
    if provider:
        result["provider_name"] = f"{provider.get('first_name', '')} {provider.get('last_name', '')}"
    else:
        result["provider_name"] = None
    
    return result


def create_appointment(store: dict[str, Any], data: AppointmentCreateRequest) -> dict:
    if not store[PATIENTS].get(data.patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    
    if not store[PROVIDERS].get(data.provider_id):
        raise HTTPException(status_code=404, detail="Provider not found")
    
    if _check_scheduling_conflict(store, data.provider_id, data.scheduled_at, data.duration_minutes):
        raise HTTPException(status_code=400, detail="Scheduling conflict detected")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "patient_id": data.patient_id,
        "provider_id": data.provider_id,
        "scheduled_at": data.scheduled_at,
        "duration_minutes": data.duration_minutes,
        "appointment_type": data.appointment_type,
        "status": "scheduled",
        "reason": data.reason,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[APPOINTMENTS][record_id] = record
    return _enrich_appointment(store, record)


def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    record = store[APPOINTMENTS].get(appointment_id)
    if not record:
        return None
    return _enrich_appointment(store, record)


def get_appointments(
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
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if provider_id:
        items = [i for i in items if i.get("provider_id") == provider_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if appointment_type:
        items = [i for i in items if i.get("appointment_type") == appointment_type]
    
    if date_from:
        items = [i for i in items if i.get("scheduled_at").date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("scheduled_at").date() <= date_to]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_appointment(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdateRequest) -> Optional[dict]:
    record = store[APPOINTMENTS].get(appointment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    scheduled_at = update_data.get("scheduled_at", record.get("scheduled_at"))
    duration_minutes = update_data.get("duration_minutes", record.get("duration_minutes"))
    
    if "scheduled_at" in update_data or "duration_minutes" in update_data:
        if _check_scheduling_conflict(store, record.get("provider_id"), scheduled_at, duration_minutes, appointment_id):
            raise HTTPException(status_code=400, detail="Scheduling conflict detected")
    
    for field, value in update_data.items():
        if field not in ["patient_id", "provider_id"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_appointment(store, record)


def cancel_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    record = store[APPOINTMENTS].get(appointment_id)
    if not record:
        return False
    
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    return True


# Medical Record functions
def _enrich_medical_record(store: dict[str, Any], record: dict) -> dict:
    patient = store[PATIENTS].get(record.get("patient_id"))
    provider = store[PROVIDERS].get(record.get("provider_id"))
    
    result = dict(record)
    if patient:
        result["patient_name"] = f"{patient.get('first_name', '')} {patient.get('last_name', '')}"
    else:
        result["patient_name"] = None
    
    if provider:
        result["provider_name"] = f"{provider.get('first_name', '')} {provider.get('last_name', '')}"
    else:
        result["provider_name"] = None
    
    return result


def create_medical_record(store: dict[str, Any], data: MedicalRecordCreateRequest) -> dict:
    if not store[PATIENTS].get(data.patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    
    if not store[PROVIDERS].get(data.provider_id):
        raise HTTPException(status_code=404, detail="Provider not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "patient_id": data.patient_id,
        "provider_id": data.provider_id,
        "record_type": data.record_type,
        "title": data.title,
        "description": data.description,
        "recorded_at": data.recorded_at if data.recorded_at else now,
        "icd_code": data.icd_code,
        "cpt_code": data.cpt_code,
        "value": data.value,
        "unit": data.unit,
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


def get_medical_records(
    store: dict[str, Any],
    patient_id: Optional[str] = None,
    provider_id: Optional[str] = None,
    record_type: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort_by: str = "recorded_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[MEDICAL_RECORDS].values())
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if provider_id:
        items = [i for i in items if i.get("provider_id") == provider_id]
    
    if record_type:
        items = [i for i in items if i.get("record_type") == record_type]
    
    if date_from:
        items = [i for i in items if i.get("recorded_at").date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("recorded_at").date() <= date_to]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_medical_record(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_medical_record(store: dict[str, Any], record_id: str, data: MedicalRecordUpdateRequest) -> Optional[dict]:
    record = store[MEDICAL_RECORDS].get(record_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field not in ["patient_id", "provider_id", "record_type"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_medical_record(store, record)


def delete_medical_record(store: dict[str, Any], record_id: str) -> bool:
    if record_id not in store[MEDICAL_RECORDS]:
        return False
    del store[MEDICAL_RECORDS][record_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    patients = list(store[PATIENTS].values())
    providers = list(store[PROVIDERS].values())
    appointments = list(store[APPOINTMENTS].values())
    
    today = date.today()
    
    total_patients = len(patients)
    active_patients = sum(1 for p in patients if p.get("status") == "active")
    
    total_providers = len(providers)
    active_providers = sum(1 for p in providers if p.get("status") == "active")
    
    today_appointments = sum(
        1 for a in appointments
        if a.get("scheduled_at").date() == today
    )
    
    pending_appointments = sum(
        1 for a in appointments
        if a.get("status") in ["scheduled", "confirmed"]
    )
    
    completed_today = sum(
        1 for a in appointments
        if a.get("scheduled_at").date() == today and a.get("status") == "completed"
    )
    
    no_shows_today = sum(
        1 for a in appointments
        if a.get("scheduled_at").date() == today and a.get("status") == "no_show"
    )
    
    return {
        "total_patients": total_patients,
        "active_patients": active_patients,
        "total_providers": total_providers,
        "active_providers": active_providers,
        "today_appointments": today_appointments,
        "pending_appointments": pending_appointments,
        "completed_today": completed_today,
        "no_shows_today": no_shows_today
    }


def get_today_appointments(store: dict[str, Any], limit: int = 10) -> dict:
    appointments = list(store[APPOINTMENTS].values())
    today = date.today()
    
    today_appts = [
        a for a in appointments
        if a.get("scheduled_at").date() == today
    ]
    
    today_appts.sort(key=lambda a: a.get("scheduled_at"))
    
    limited = today_appts[:limit]
    enriched = [_enrich_appointment(store, a) for a in limited]
    
    return {"items": enriched}


# Seed data function
def seed_data() -> None:
    store = get_store()
    
    if store[PATIENTS]:
        return
    
    # Create sample providers
    provider1_data = ProviderCreateRequest(
        first_name="Sarah",
        last_name="Johnson",
        npi="1234567890",
        specialty="Family Medicine",
        email="sarah.johnson@clinic.com",
        phone="555-0101",
        department="Primary Care"
    )
    provider1 = create_provider(store, provider1_data)
    
    provider2_data = ProviderCreateRequest(
        first_name="Michael",
        last_name="Chen",
        npi="2345678901",
        specialty="Cardiology",
        email="michael.chen@clinic.com",
        phone="555-0102",
        department="Cardiology"
    )
    provider2 = create_provider(store, provider2_data)
    
    provider3_data = ProviderCreateRequest(
        first_name="Emily",
        last_name="Rodriguez",
        npi="3456789012",
        specialty="Pediatrics",
        email="emily.rodriguez@clinic.com",
        phone="555-0103",
        department="Pediatrics"
    )
    provider3 = create_provider(store, provider3_data)
    
    # Create sample patients
    patient1_data = PatientCreateRequest(
        first_name="John",
        last_name="Smith",
        date_of_birth=date(1985, 3, 15),
        gender="male",
        email="john.smith@email.com",
        phone="555-1001",
        address_line1="123 Main Street",
        city="Springfield",
        state="IL",
        zip_code="62701",
        insurance_provider="Blue Cross",
        insurance_policy_number="BC123456",
        emergency_contact_name="Jane Smith",
        emergency_contact_phone="555-1002"
    )
    patient1 = create_patient(store, patient1_data)
    
    patient2_data = PatientCreateRequest(
        first_name="Maria",
        last_name="Garcia",
        date_of_birth=date(1990, 7, 22),
        gender="female",
        email="maria.garcia@email.com",
        phone="555-2001",
        address_line1="456 Oak Avenue",
        city="Springfield",
        state="IL",
        zip_code="62702",
        insurance_provider="Aetna",
        insurance_policy_number="AE789012",
        emergency_contact_name="Carlos Garcia",
        emergency_contact_phone="555-2002"
    )
    patient2 = create_patient(store, patient2_data)
    
    patient3_data = PatientCreateRequest(
        first_name="Robert",
        last_name="Williams",
        date_of_birth=date(1978, 11, 8),
        gender="male",
        email="robert.williams@email.com",
        phone="555-3001",
        address_line1="789 Elm Street",
        city="Springfield",
        state="IL",
        zip_code="62703",
        insurance_provider="United Health",
        insurance_policy_number="UH345678"
    )
    patient3 = create_patient(store, patient3_data)
    
    patient4_data = PatientCreateRequest(
        first_name="Lisa",
        last_name="Brown",
        date_of_birth=date(2015, 5, 30),
        gender="female",
        phone="555-4001",
        address_line1="321 Pine Road",
        city="Springfield",
        state="IL",
        zip_code="62704",
        emergency_contact_name="David Brown",
        emergency_contact_phone="555-4002"
    )
    patient4 = create_patient(store, patient4_data)
    
    # Create sample appointments
    today = date.today()
    
    appt1_data = AppointmentCreateRequest(
        patient_id=patient1["id"],
        provider_id=provider1["id"],
        scheduled_at=datetime.combine(today, datetime.min.time().replace(hour=9, minute=0)),
        duration_minutes=30,
        appointment_type="follow_up",
        reason="Blood pressure check"
    )
    create_appointment(store, appt1_data)
    
    appt2_data = AppointmentCreateRequest(
        patient_id=patient2["id"],
        provider_id=provider2["id"],
        scheduled_at=datetime.combine(today, datetime.min.time().replace(hour=10, minute=30)),
        duration_minutes=45,
        appointment_type="in_person",
        reason="Heart palpitations evaluation"
    )
    create_appointment(store, appt2_data)
    
    appt3_data = AppointmentCreateRequest(
        patient_id=patient4["id"],
        provider_id=provider3["id"],
        scheduled_at=datetime.combine(today, datetime.min.time().replace(hour=14, minute=0)),
        duration_minutes=30,
        appointment_type="new_patient",
        reason="Annual wellness check"
    )
    create_appointment(store, appt3_data)
    
    tomorrow = today + timedelta(days=1)
    appt4_data = AppointmentCreateRequest(
        patient_id=patient3["id"],
        provider_id=provider1["id"],
        scheduled_at=datetime.combine(tomorrow, datetime.min.time().replace(hour=11, minute=0)),
        duration_minutes=30,
        appointment_type="telehealth",
        reason="Medication review"
    )
    create_appointment(store, appt4_data)
    
    # Create sample medical records
    record1_data = MedicalRecordCreateRequest(
        patient_id=patient1["id"],
        provider_id=provider1["id"],
        record_type="observation",
        title="Blood Pressure Reading",
        description="BP: 130/85 mmHg. Slightly elevated, recommend lifestyle changes.",
        value="130/85",
        unit="mmHg",
        recorded_at=datetime.combine(today - timedelta(days=7), datetime.min.time().replace(hour=9, minute=30))
    )
    create_medical_record(store, record1_data)
    
    record2_data = MedicalRecordCreateRequest(
        patient_id=patient1["id"],
        provider_id=provider1["id"],
        record_type="medication",
        title="Lisinopril Prescription",
        description="Started on Lisinopril 10mg daily for hypertension management.",
        icd_code="I10",
        recorded_at=datetime.combine(today - timedelta(days=7), datetime.min.time().replace(hour=9, minute=45))
    )
    create_medical_record(store, record2_data)
    
    record3_data = MedicalRecordCreateRequest(
        patient_id=patient2["id"],
        provider_id=provider2["id"],
        record_type="lab_result",
        title="Lipid Panel Results",
        description="Total Cholesterol: 210, LDL: 130, HDL: 55, Triglycerides: 125",
        recorded_at=datetime.combine(today - timedelta(days=14), datetime.min.time().replace(hour=11, minute=0))
    )
    create_medical_record(store, record3_data)
    
    record4_data = MedicalRecordCreateRequest(
        patient_id=patient4["id"],
        provider_id=provider3["id"],
        record_type="clinical_note",
        title="Well Child Visit",
        description="8-year-old female presents for routine wellness check. Growth and development appropriate for age.",
        cpt_code="99393",
        recorded_at=datetime.combine(today - timedelta(days=30), datetime.min.time().replace(hour=14, minute=30))
    )
    create_medical_record(store, record4_data)