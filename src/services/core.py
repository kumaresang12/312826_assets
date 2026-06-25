import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    PatientCreate, PatientUpdate,
    DoctorCreate, DoctorUpdate,
    AppointmentCreate, AppointmentUpdate
)
from src.database import get_store

_PATIENTS = "patients"
_DOCTORS = "doctors"
_APPOINTMENTS = "appointments"


def _next_mrn(store: dict[str, Any]) -> str:
    count = len(store[_PATIENTS])
    return f"MRN-{count + 1:06d}"


def _get_patient_name(store: dict[str, Any], patient_id: str) -> str:
    patient = store[_PATIENTS].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}"
    return ""


def _get_doctor_name(store: dict[str, Any], doctor_id: str) -> str:
    doctor = store[_DOCTORS].get(doctor_id)
    if doctor:
        return f"{doctor['first_name']} {doctor['last_name']}"
    return ""


def _enrich_appointment(store: dict[str, Any], appointment: dict) -> dict:
    enriched = appointment.copy()
    enriched["patient_name"] = _get_patient_name(store, appointment["patient_id"])
    enriched["doctor_name"] = _get_doctor_name(store, appointment["doctor_id"])
    return enriched


# Patient Functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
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
    store[_PATIENTS][record_id] = record
    return record


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[_PATIENTS].get(patient_id)


def list_patients(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "last_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_PATIENTS].values())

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

    reverse = (order == "desc")
    if sort_by == "date_of_birth":
        items.sort(key=lambda i: i.get(sort_by) or date.min, reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by, "") or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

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
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "mrn":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    if patient_id not in store[_PATIENTS]:
        return False
    del store[_PATIENTS][patient_id]
    appointments_to_delete = [
        aid for aid, a in store[_APPOINTMENTS].items()
        if a.get("patient_id") == patient_id
    ]
    for aid in appointments_to_delete:
        del store[_APPOINTMENTS][aid]
    return True


# Doctor Functions
def create_doctor(store: dict[str, Any], data: DoctorCreate) -> dict:
    data_dict = data.model_dump()
    if data_dict.get("license_number"):
        for doc in store[_DOCTORS].values():
            if doc.get("license_number") == data_dict["license_number"]:
                return {"error": "License number already exists"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data_dict,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCTORS][record_id] = record
    return record


def get_doctor(store: dict[str, Any], doctor_id: str) -> Optional[dict]:
    return store[_DOCTORS].get(doctor_id)


def list_doctors(
    store: dict[str, Any],
    search: str = None,
    specialty: str = None,
    status: str = None,
    sort_by: str = "last_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_DOCTORS].values())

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

    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by, "") or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_doctor(store: dict[str, Any], doctor_id: str, data: DoctorUpdate) -> Optional[dict]:
    record = store[_DOCTORS].get(doctor_id)
    if not record:
        return None

    data_dict = data.model_dump(exclude_unset=True)
    if "license_number" in data_dict and data_dict["license_number"]:
        for did, doc in store[_DOCTORS].items():
            if did != doctor_id and doc.get("license_number") == data_dict["license_number"]:
                return {"error": "License number already exists"}

    for field, value in data_dict.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_doctor(store: dict[str, Any], doctor_id: str) -> bool:
    if doctor_id not in store[_DOCTORS]:
        return False
    del store[_DOCTORS][doctor_id]
    appointments_to_delete = [
        aid for aid, a in store[_APPOINTMENTS].items()
        if a.get("doctor_id") == doctor_id
    ]
    for aid in appointments_to_delete:
        del store[_APPOINTMENTS][aid]
    return True


# Appointment Functions
def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    data_dict = data.model_dump()

    if data_dict["patient_id"] not in store[_PATIENTS]:
        return {"error": "Patient not found", "code": 404}

    if data_dict["doctor_id"] not in store[_DOCTORS]:
        return {"error": "Doctor not found", "code": 404}

    doctor = store[_DOCTORS][data_dict["doctor_id"]]
    if doctor.get("status") in ["inactive", "on_leave"]:
        return {"error": f"Doctor is {doctor.get('status')} and cannot accept appointments"}

    if data_dict["appointment_datetime"] < datetime.utcnow():
        return {"error": "Appointment datetime must be in the future"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data_dict,
        "status": "scheduled",
        "created_at": now,
        "updated_at": now,
    }
    store[_APPOINTMENTS][record_id] = record
    return _enrich_appointment(store, record)


def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    appointment = store[_APPOINTMENTS].get(appointment_id)
    if not appointment:
        return None
    return _enrich_appointment(store, appointment)


def list_appointments(
    store: dict[str, Any],
    patient_id: str = None,
    doctor_id: str = None,
    status: str = None,
    date_from: date = None,
    date_to: date = None,
    sort_by: str = "appointment_datetime",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_APPOINTMENTS].values())

    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]

    if doctor_id:
        items = [i for i in items if i.get("doctor_id") == doctor_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    if date_from:
        items = [i for i in items if i.get("appointment_datetime").date() >= date_from]

    if date_to:
        items = [i for i in items if i.get("appointment_datetime").date() <= date_to]

    reverse = (order == "desc")
    if sort_by in ["appointment_datetime", "created_at"]:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by, "") or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    enriched = [_enrich_appointment(store, a) for a in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Optional[dict]:
    record = store[_APPOINTMENTS].get(appointment_id)
    if not record:
        return None

    data_dict = data.model_dump(exclude_unset=True)

    if "doctor_id" in data_dict:
        if data_dict["doctor_id"] not in store[_DOCTORS]:
            return {"error": "Doctor not found", "code": 404}

    if "status" in data_dict:
        current_status = record.get("status")
        new_status = data_dict["status"]
        if current_status in ["completed", "cancelled"] and new_status == "scheduled":
            return {"error": "Cannot change status from completed/cancelled back to scheduled"}

    for field, value in data_dict.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_appointment(store, record)


def update_appointment_status(store: dict[str, Any], appointment_id: str, status: str) -> Optional[dict]:
    record = store[_APPOINTMENTS].get(appointment_id)
    if not record:
        return None

    current_status = record.get("status")
    if current_status in ["completed", "cancelled"] and status == "scheduled":
        return {"error": "Cannot change status from completed/cancelled back to scheduled"}

    record["status"] = status
    record["updated_at"] = datetime.utcnow()
    return _enrich_appointment(store, record)


def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    if appointment_id not in store[_APPOINTMENTS]:
        return False
    del store[_APPOINTMENTS][appointment_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    patients = list(store[_PATIENTS].values())
    doctors = list(store[_DOCTORS].values())
    appointments = list(store[_APPOINTMENTS].values())

    today = date.today()

    todays_appointments = [
        a for a in appointments
        if a.get("appointment_datetime").date() == today
    ]

    return {
        "total_patients": len(patients),
        "active_patients": sum(1 for p in patients if p.get("status") == "active"),
        "total_doctors": len(doctors),
        "active_doctors": sum(1 for d in doctors if d.get("status") == "active"),
        "todays_appointments": len(todays_appointments),
        "pending_appointments": sum(1 for a in appointments if a.get("status") in ["scheduled", "confirmed"]),
        "completed_appointments_today": sum(1 for a in todays_appointments if a.get("status") == "completed"),
        "cancelled_appointments_today": sum(1 for a in todays_appointments if a.get("status") == "cancelled"),
    }


def get_upcoming_appointments(store: dict[str, Any], limit: int = 5) -> dict:
    appointments = list(store[_APPOINTMENTS].values())
    today = date.today()

    upcoming = [
        a for a in appointments
        if a.get("appointment_datetime").date() == today
        and a.get("status") in ["scheduled", "confirmed", "in_progress"]
    ]

    upcoming.sort(key=lambda a: a.get("appointment_datetime"))
    limited = upcoming[:limit]

    enriched = [_enrich_appointment(store, a) for a in limited]

    return {"items": enriched}


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_PATIENTS]:
        return

    today = date.today()
    now = datetime.utcnow()

    # Create patients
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
            insurance_provider="BlueCross",
            insurance_policy_number="BC123456",
            allergies="Penicillin",
            medical_notes="History of hypertension"
        ),
        PatientCreate(
            first_name="Emily",
            last_name="Johnson",
            date_of_birth=date(1990, 7, 22),
            gender="female",
            phone="555-0201",
            email="emily.johnson@email.com",
            address="456 Oak Ave, Springfield, IL 62702",
            emergency_contact_name="Michael Johnson",
            emergency_contact_phone="555-0202",
            insurance_provider="Aetna",
            insurance_policy_number="AE789012"
        ),
        PatientCreate(
            first_name="Robert",
            last_name="Williams",
            date_of_birth=date(1978, 11, 8),
            gender="male",
            phone="555-0301",
            email="robert.williams@email.com",
            address="789 Pine Rd, Springfield, IL 62703",
            allergies="Sulfa drugs, Latex"
        ),
        PatientCreate(
            first_name="Sarah",
            last_name="Davis",
            date_of_birth=date(1995, 5, 30),
            gender="female",
            phone="555-0401",
            address="321 Elm St, Springfield, IL 62704",
            insurance_provider="UnitedHealth",
            insurance_policy_number="UH345678"
        ),
    ]

    created_patients = []
    for patient_data in patients_data:
        created_patients.append(create_patient(store, patient_data))

    # Create doctors
    doctors_data = [
        DoctorCreate(
            first_name="Michael",
            last_name="Chen",
            specialty="Internal Medicine",
            license_number="MD-12345",
            phone="555-1001",
            email="dr.chen@medclinic.com",
            consultation_fee=150.00,
            bio="Board-certified internist with 15 years of experience"
        ),
        DoctorCreate(
            first_name="Jennifer",
            last_name="Martinez",
            specialty="Cardiology",
            license_number="MD-23456",
            phone="555-1002",
            email="dr.martinez@medclinic.com",
            consultation_fee=200.00,
            bio="Specializes in preventive cardiology and heart failure management"
        ),
        DoctorCreate(
            first_name="David",
            last_name="Thompson",
            specialty="Dermatology",
            license_number="MD-34567",
            phone="555-1003",
            email="dr.thompson@medclinic.com",
            consultation_fee=175.00,
            bio="Expert in medical and cosmetic dermatology"
        ),
        DoctorCreate(
            first_name="Lisa",
            last_name="Anderson",
            specialty="Pediatrics",
            license_number="MD-45678",
            phone="555-1004",
            email="dr.anderson@medclinic.com",
            consultation_fee=125.00,
            bio="Dedicated to providing comprehensive care for children"
        ),
    ]

    created_doctors = []
    for doctor_data in doctors_data:
        created_doctors.append(create_doctor(store, doctor_data))

    # Create appointments
    appointments_data = [
        AppointmentCreate(
            patient_id=created_patients[0]["id"],
            doctor_id=created_doctors[0]["id"],
            appointment_datetime=datetime.combine(today, datetime.min.time().replace(hour=9, minute=0)) + timedelta(hours=10),
            duration_minutes=30,
            appointment_type="consultation",
            reason="Annual physical examination"
        ),
        AppointmentCreate(
            patient_id=created_patients[1]["id"],
            doctor_id=created_doctors[1]["id"],
            appointment_datetime=datetime.combine(today, datetime.min.time().replace(hour=10, minute=30)) + timedelta(hours=10),
            duration_minutes=45,
            appointment_type="follow_up",
            reason="Follow-up for cardiac evaluation"
        ),
        AppointmentCreate(
            patient_id=created_patients[2]["id"],
            doctor_id=created_doctors[2]["id"],
            appointment_datetime=datetime.combine(today + timedelta(days=1), datetime.min.time().replace(hour=14, minute=0)),
            duration_minutes=30,
            appointment_type="consultation",
            reason="Skin rash evaluation"
        ),
        AppointmentCreate(
            patient_id=created_patients[3]["id"],
            doctor_id=created_doctors[0]["id"],
            appointment_datetime=datetime.combine(today + timedelta(days=2), datetime.min.time().replace(hour=11, minute=0)),
            duration_minutes=30,
            appointment_type="telemedicine",
            reason="General health consultation"
        ),
        AppointmentCreate(
            patient_id=created_patients[0]["id"],
            doctor_id=created_doctors[1]["id"],
            appointment_datetime=datetime.combine(today + timedelta(days=7), datetime.min.time().replace(hour=15, minute=30)),
            duration_minutes=60,
            appointment_type="procedure",
            reason="Stress test",
            notes="Patient should fast for 4 hours before"
        ),
    ]

    for appointment_data in appointments_data:
        create_appointment(store, appointment_data)