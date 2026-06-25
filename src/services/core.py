import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    PatientCreate, PatientUpdate,
    ProviderCreate, ProviderUpdate,
    AppointmentCreate, AppointmentUpdate,
    MedicalRecordCreate, MedicalRecordUpdate,
)
from src.database import get_store


# Helper functions for sequential number generation
def _next_patient_number(store: dict[str, Any]) -> str:
    count = len(store["patients"])
    return f"PAT-{count + 1:06d}"


def _next_provider_number(store: dict[str, Any]) -> str:
    count = len(store["providers"])
    return f"PRV-{count + 1:06d}"


def _next_appointment_number(store: dict[str, Any]) -> str:
    count = len(store["appointments"])
    return f"APT-{count + 1:06d}"


def _next_record_number(store: dict[str, Any]) -> str:
    count = len(store["medical_records"])
    return f"MRD-{count + 1:06d}"


def _get_patient_name(store: dict[str, Any], patient_id: str) -> Optional[str]:
    patient = store["patients"].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}"
    return None


def _get_provider_name(store: dict[str, Any], provider_id: str) -> Optional[str]:
    provider = store["providers"].get(provider_id)
    if provider:
        return f"Dr. {provider['first_name']} {provider['last_name']}"
    return None


# Patient Functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    # Check email uniqueness if provided
    if data.email:
        for patient in store["patients"].values():
            if patient.get("email") == data.email:
                return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "patient_number": _next_patient_number(store),
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["patients"][record_id] = record
    return record


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store["patients"].get(patient_id)


def get_patients(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    gender: str = None,
    sort_by: str = "last_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["patients"].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in str(i.get("email", "")).lower()
            or search_lower in str(i.get("phone", "")).lower()
        ]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Gender filter
    if gender:
        items = [i for i in items if i.get("gender") == gender]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "date_of_birth":
        items.sort(key=lambda i: i.get("date_of_birth") or date.min, reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("last_name", "").lower(), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store["patients"].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if being updated
    if "email" in update_data and update_data["email"]:
        for pid, patient in store["patients"].items():
            if pid != patient_id and patient.get("email") == update_data["email"]:
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> Any:
    if patient_id not in store["patients"]:
        return False
    
    # Check for appointments
    for appt in store["appointments"].values():
        if appt.get("patient_id") == patient_id:
            return {"error": "Cannot delete patient with existing appointments"}
    
    # Check for medical records
    for record in store["medical_records"].values():
        if record.get("patient_id") == patient_id:
            return {"error": "Cannot delete patient with existing medical records"}
    
    del store["patients"][patient_id]
    return True


# Provider Functions
def create_provider(store: dict[str, Any], data: ProviderCreate) -> dict:
    # Check license_number uniqueness
    for provider in store["providers"].values():
        if provider.get("license_number") == data.license_number:
            return {"error": "License number already exists"}
        if provider.get("email") == data.email:
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "provider_number": _next_provider_number(store),
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["providers"][record_id] = record
    return record


def get_provider(store: dict[str, Any], provider_id: str) -> Optional[dict]:
    return store["providers"].get(provider_id)


def get_providers(
    store: dict[str, Any],
    search: str = None,
    specialty: str = None,
    status: str = None,
    sort_by: str = "last_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["providers"].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("specialty", "").lower()
        ]
    
    # Specialty filter
    if specialty:
        items = [i for i in items if i.get("specialty") == specialty]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "specialty":
        items.sort(key=lambda i: i.get("specialty", "").lower(), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("last_name", "").lower(), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_provider(store: dict[str, Any], provider_id: str, data: ProviderUpdate) -> Optional[dict]:
    record = store["providers"].get(provider_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check uniqueness for license_number and email
    if "license_number" in update_data:
        for pid, provider in store["providers"].items():
            if pid != provider_id and provider.get("license_number") == update_data["license_number"]:
                return {"error": "License number already exists"}
    
    if "email" in update_data:
        for pid, provider in store["providers"].items():
            if pid != provider_id and provider.get("email") == update_data["email"]:
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_provider(store: dict[str, Any], provider_id: str) -> Any:
    if provider_id not in store["providers"]:
        return False
    
    # Check for appointments
    for appt in store["appointments"].values():
        if appt.get("provider_id") == provider_id:
            return {"error": "Cannot delete provider with existing appointments"}
    
    # Check for medical records
    for record in store["medical_records"].values():
        if record.get("provider_id") == provider_id:
            return {"error": "Cannot delete provider with existing medical records"}
    
    del store["providers"][provider_id]
    return True


# Appointment Functions
def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    # Validate patient exists
    if data.patient_id not in store["patients"]:
        return {"error": "Patient not found"}
    
    # Validate provider exists
    if data.provider_id not in store["providers"]:
        return {"error": "Provider not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "appointment_number": _next_appointment_number(store),
        **data.model_dump(),
        "status": "scheduled",
        "patient_name": _get_patient_name(store, data.patient_id),
        "provider_name": _get_provider_name(store, data.provider_id),
        "created_at": now,
        "updated_at": now,
    }
    store["appointments"][record_id] = record
    return record


def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    appointment = store["appointments"].get(appointment_id)
    if appointment:
        # Update names in case they changed
        appointment["patient_name"] = _get_patient_name(store, appointment["patient_id"])
        appointment["provider_name"] = _get_provider_name(store, appointment["provider_id"])
    return appointment


def get_appointments(
    store: dict[str, Any],
    patient_id: str = None,
    provider_id: str = None,
    status: str = None,
    date_from: str = None,
    date_to: str = None,
    sort_by: str = "scheduled_at",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["appointments"].values())
    
    # Update names
    for item in items:
        item["patient_name"] = _get_patient_name(store, item["patient_id"])
        item["provider_name"] = _get_provider_name(store, item["provider_id"])
    
    # Patient filter
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Provider filter
    if provider_id:
        items = [i for i in items if i.get("provider_id") == provider_id]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Date range filter
    if date_from:
        try:
            from_date = datetime.fromisoformat(date_from).date()
            items = [i for i in items if i.get("scheduled_at") and i["scheduled_at"].date() >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = datetime.fromisoformat(date_to).date()
            items = [i for i in items if i.get("scheduled_at") and i["scheduled_at"].date() <= to_date]
        except ValueError:
            pass
    
    # Sort
    reverse = order == "desc"
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("scheduled_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Optional[dict]:
    record = store["appointments"].get(appointment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    record["provider_name"] = _get_provider_name(store, record["provider_id"])
    return record


def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    if appointment_id not in store["appointments"]:
        return False
    
    # Set appointment_id to None on linked medical records
    for record in store["medical_records"].values():
        if record.get("appointment_id") == appointment_id:
            record["appointment_id"] = None
    
    del store["appointments"][appointment_id]
    return True


# Medical Record Functions
def create_medical_record(store: dict[str, Any], data: MedicalRecordCreate) -> dict:
    # Validate patient exists
    if data.patient_id not in store["patients"]:
        return {"error": "Patient not found"}
    
    # Validate provider exists
    if data.provider_id not in store["providers"]:
        return {"error": "Provider not found"}
    
    # Validate appointment if provided
    if data.appointment_id and data.appointment_id not in store["appointments"]:
        return {"error": "Appointment not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "record_number": _next_record_number(store),
        **data.model_dump(),
        "patient_name": _get_patient_name(store, data.patient_id),
        "provider_name": _get_provider_name(store, data.provider_id),
        "created_at": now,
        "updated_at": now,
    }
    store["medical_records"][record_id] = record
    return record


def get_medical_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store["medical_records"].get(record_id)
    if record:
        record["patient_name"] = _get_patient_name(store, record["patient_id"])
        record["provider_name"] = _get_provider_name(store, record["provider_id"])
    return record


def get_medical_records(
    store: dict[str, Any],
    patient_id: str = None,
    provider_id: str = None,
    record_type: str = None,
    date_from: str = None,
    date_to: str = None,
    sort_by: str = "record_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["medical_records"].values())
    
    # Update names
    for item in items:
        item["patient_name"] = _get_patient_name(store, item["patient_id"])
        item["provider_name"] = _get_provider_name(store, item["provider_id"])
    
    # Patient filter
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Provider filter
    if provider_id:
        items = [i for i in items if i.get("provider_id") == provider_id]
    
    # Record type filter
    if record_type:
        items = [i for i in items if i.get("record_type") == record_type]
    
    # Date range filter
    if date_from:
        try:
            from_date = date.fromisoformat(date_from)
            items = [i for i in items if i.get("record_date") and i["record_date"] >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = date.fromisoformat(date_to)
            items = [i for i in items if i.get("record_date") and i["record_date"] <= to_date]
        except ValueError:
            pass
    
    # Sort
    reverse = order == "desc"
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("record_date") or date.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_medical_record(store: dict[str, Any], record_id: str, data: MedicalRecordUpdate) -> Optional[dict]:
    record = store["medical_records"].get(record_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    record["provider_name"] = _get_provider_name(store, record["provider_id"])
    return record


def delete_medical_record(store: dict[str, Any], record_id: str) -> bool:
    if record_id not in store["medical_records"]:
        return False
    del store["medical_records"][record_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    patients = list(store["patients"].values())
    providers = list(store["providers"].values())
    appointments = list(store["appointments"].values())
    
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    week_end = week_start + timedelta(days=6)
    
    total_patients = len(patients)
    active_patients = sum(1 for p in patients if p.get("status") == "active")
    
    total_providers = len(providers)
    active_providers = sum(1 for p in providers if p.get("status") == "active")
    
    todays_appointments = sum(
        1 for a in appointments
        if a.get("scheduled_at") and a["scheduled_at"].date() == today
    )
    
    pending_appointments = sum(
        1 for a in appointments
        if a.get("status") in ["scheduled", "confirmed"]
    )
    
    completed_appointments_this_week = sum(
        1 for a in appointments
        if a.get("status") == "completed"
        and a.get("scheduled_at")
        and week_start <= a["scheduled_at"].date() <= week_end
    )
    
    cancelled_appointments_this_week = sum(
        1 for a in appointments
        if a.get("status") == "cancelled"
        and a.get("scheduled_at")
        and week_start <= a["scheduled_at"].date() <= week_end
    )
    
    return {
        "total_patients": total_patients,
        "active_patients": active_patients,
        "total_providers": total_providers,
        "active_providers": active_providers,
        "todays_appointments": todays_appointments,
        "pending_appointments": pending_appointments,
        "completed_appointments_this_week": completed_appointments_this_week,
        "cancelled_appointments_this_week": cancelled_appointments_this_week,
    }


def get_upcoming_appointments(store: dict[str, Any], limit: int = 5) -> dict:
    appointments = list(store["appointments"].values())
    now = datetime.utcnow()
    
    # Filter upcoming appointments
    upcoming = [
        a for a in appointments
        if a.get("scheduled_at") and a["scheduled_at"] > now
        and a.get("status") in ["scheduled", "confirmed", "checked_in"]
    ]
    
    # Update names
    for appt in upcoming:
        appt["patient_name"] = _get_patient_name(store, appt["patient_id"])
        appt["provider_name"] = _get_provider_name(store, appt["provider_id"])
    
    # Sort by scheduled_at ascending
    upcoming.sort(key=lambda a: a["scheduled_at"])
    
    return {"items": upcoming[:limit]}


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["patients"]:
        return  # Already seeded
    
    # Create sample patients
    patients_data = [
        PatientCreate(
            first_name="John",
            last_name="Smith",
            date_of_birth=date(1985, 3, 15),
            gender="male",
            phone="555-0101",
            email="john.smith@email.com",
            address="123 Main St, Springfield, IL 62701",
            emergency_contact_name="Jane Smith",
            emergency_contact_phone="555-0102",
            insurance_provider="Blue Cross Blue Shield",
            insurance_policy_number="BCBS-123456",
            allergies="Penicillin",
        ),
        PatientCreate(
            first_name="Emily",
            last_name="Johnson",
            date_of_birth=date(1990, 7, 22),
            gender="female",
            phone="555-0201",
            email="emily.johnson@email.com",
            address="456 Oak Ave, Springfield, IL 62702",
            emergency_contact_name="Robert Johnson",
            emergency_contact_phone="555-0202",
            insurance_provider="Aetna",
            insurance_policy_number="AET-789012",
        ),
        PatientCreate(
            first_name="Michael",
            last_name="Williams",
            date_of_birth=date(1978, 11, 8),
            gender="male",
            phone="555-0301",
            email="michael.williams@email.com",
            address="789 Pine Rd, Springfield, IL 62703",
            allergies="Sulfa drugs, Latex",
            notes="Diabetic - Type 2",
        ),
        PatientCreate(
            first_name="Sarah",
            last_name="Davis",
            date_of_birth=date(1995, 5, 30),
            gender="female",
            phone="555-0401",
            email="sarah.davis@email.com",
            address="321 Elm St, Springfield, IL 62704",
            insurance_provider="United Healthcare",
            insurance_policy_number="UHC-345678",
        ),
    ]
    
    patient_ids = []
    for patient_data in patients_data:
        patient = create_patient(store, patient_data)
        patient_ids.append(patient["id"])
    
    # Create sample providers
    providers_data = [
        ProviderCreate(
            first_name="Robert",
            last_name="Anderson",
            specialty="Internal Medicine",
            license_number="IL-MD-12345",
            email="dr.anderson@hospital.com",
            phone="555-1001",
            office_location="Building A, Room 101",
            consultation_fee=150.00,
            bio="Board-certified internist with 15 years of experience.",
        ),
        ProviderCreate(
            first_name="Jennifer",
            last_name="Martinez",
            specialty="Cardiology",
            license_number="IL-MD-23456",
            email="dr.martinez@hospital.com",
            phone="555-1002",
            office_location="Building B, Room 205",
            consultation_fee=200.00,
            bio="Specialist in cardiovascular diseases and preventive cardiology.",
        ),
        ProviderCreate(
            first_name="David",
            last_name="Thompson",
            specialty="Orthopedics",
            license_number="IL-MD-34567",
            email="dr.thompson@hospital.com",
            phone="555-1003",
            office_location="Building C, Room 110",
            consultation_fee=175.00,
            bio="Expert in sports medicine and joint replacement surgery.",
        ),
        ProviderCreate(
            first_name="Lisa",
            last_name="Chen",
            specialty="Pediatrics",
            license_number="IL-MD-45678",
            email="dr.chen@hospital.com",
            phone="555-1004",
            office_location="Building A, Room 302",
            consultation_fee=125.00,
            bio="Dedicated pediatrician with focus on child development.",
        ),
    ]
    
    provider_ids = []
    for provider_data in providers_data:
        provider = create_provider(store, provider_data)
        provider_ids.append(provider["id"])
    
    # Create sample appointments
    now = datetime.utcnow()
    appointments_data = [
        AppointmentCreate(
            patient_id=patient_ids[0],
            provider_id=provider_ids[0],
            scheduled_at=now + timedelta(days=1, hours=9),
            duration_minutes=30,
            appointment_type="consultation",
            reason="Annual physical examination",
        ),
        AppointmentCreate(
            patient_id=patient_ids[1],
            provider_id=provider_ids[1],
            scheduled_at=now + timedelta(days=2, hours=10),
            duration_minutes=45,
            appointment_type="follow_up",
            reason="Follow-up for heart palpitations",
        ),
        AppointmentCreate(
            patient_id=patient_ids[2],
            provider_id=provider_ids[2],
            scheduled_at=now + timedelta(days=3, hours=14),
            duration_minutes=60,
            appointment_type="procedure",
            reason="Knee examination and X-ray review",
        ),
        AppointmentCreate(
            patient_id=patient_ids[3],
            provider_id=provider_ids[0],
            scheduled_at=now + timedelta(days=1, hours=11),
            duration_minutes=30,
            appointment_type="checkup",
            reason="Routine checkup",
        ),
        AppointmentCreate(
            patient_id=patient_ids[0],
            provider_id=provider_ids[1],
            scheduled_at=now - timedelta(days=7),
            duration_minutes=45,
            appointment_type="consultation",
            reason="Cardiac evaluation",
        ),
    ]
    
    appointment_ids = []
    for appt_data in appointments_data:
        appt = create_appointment(store, appt_data)
        appointment_ids.append(appt["id"])
    
    # Mark past appointment as completed
    if appointment_ids:
        store["appointments"][appointment_ids[4]]["status"] = "completed"
    
    # Create sample medical records
    records_data = [
        MedicalRecordCreate(
            patient_id=patient_ids[0],
            provider_id=provider_ids[0],
            record_type="consultation",
            record_date=date.today() - timedelta(days=30),
            chief_complaint="Fatigue and mild headaches",
            diagnosis="Stress-related tension headaches",
            treatment_plan="Rest, stress management techniques, OTC pain relievers as needed",
            vital_signs="BP: 125/80, HR: 72, Temp: 98.6F",
            notes="Patient reports increased work stress. Recommend follow-up in 4 weeks.",
        ),
        MedicalRecordCreate(
            patient_id=patient_ids[0],
            provider_id=provider_ids[1],
            appointment_id=appointment_ids[4],
            record_type="diagnosis",
            record_date=date.today() - timedelta(days=7),
            chief_complaint="Occasional chest discomfort",
            diagnosis="Normal sinus rhythm, no cardiac abnormalities detected",
            treatment_plan="Continue monitoring, lifestyle modifications recommended",
            vital_signs="BP: 120/78, HR: 68, Temp: 98.4F",
            lab_results="ECG: Normal, Lipid panel: Total cholesterol 195, LDL 120, HDL 55",
        ),
        MedicalRecordCreate(
            patient_id=patient_ids[1],
            provider_id=provider_ids[1],
            record_type="vital_signs",
            record_date=date.today() - timedelta(days=14),
            vital_signs="BP: 118/75, HR: 70, Temp: 98.2F, SpO2: 99%",
            notes="Routine vital signs check. All within normal limits.",
        ),
        MedicalRecordCreate(
            patient_id=patient_ids[2],
            provider_id=provider_ids[2],
            record_type="prescription",
            record_date=date.today() - timedelta(days=21),
            chief_complaint="Knee pain after exercise",
            diagnosis="Mild osteoarthritis, left knee",
            medications="Ibuprofen 400mg TID with food, Glucosamine 1500mg daily",
            treatment_plan="Physical therapy 2x/week, ice application after activity",
        ),
        MedicalRecordCreate(
            patient_id=patient_ids[3],
            provider_id=provider_ids[0],
            record_type="lab_result",
            record_date=date.today() - timedelta(days=5),
            lab_results="CBC: WBC 6.5, RBC 4.8, Hgb 14.2, Hct 42%, PLT 250. CMP: All values within normal limits.",
            notes="Annual lab work results - all normal.",
        ),
    ]
    
    for record_data in records_data:
        create_medical_record(store, record_data)