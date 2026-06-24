"""Core business logic and data operations."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    PatientCreate, PatientUpdate,
    DoctorCreate, DoctorUpdate,
    AppointmentCreate, AppointmentUpdate,
    MedicalRecordCreate, MedicalRecordUpdate,
)
from src.database import get_store


# Collection keys
PATIENTS = "patients"
DOCTORS = "doctors"
APPOINTMENTS = "appointments"
MEDICAL_RECORDS = "medical_records"


def _next_mrn(store: dict[str, Any]) -> str:
    """Generate next MRN as MRN-NNNNNN."""
    count = len(store[PATIENTS])
    return f"MRN-{count + 1:06d}"


def _next_employee_id(store: dict[str, Any]) -> str:
    """Generate next employee ID as DOC-NNNN."""
    count = len(store[DOCTORS])
    return f"DOC-{count + 1:04d}"


def _next_appointment_number(store: dict[str, Any]) -> str:
    """Generate next appointment number as APT-NNNNNN."""
    count = len(store[APPOINTMENTS])
    return f"APT-{count + 1:06d}"


def _next_record_number(store: dict[str, Any]) -> str:
    """Generate next record number as REC-NNNNNN."""
    count = len(store[MEDICAL_RECORDS])
    return f"REC-{count + 1:06d}"


def _get_patient_name(store: dict[str, Any], patient_id: str) -> str:
    """Get patient full name."""
    patient = store[PATIENTS].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}"
    return ""


def _get_doctor_name(store: dict[str, Any], doctor_id: str) -> str:
    """Get doctor full name with Dr. prefix."""
    doctor = store[DOCTORS].get(doctor_id)
    if doctor:
        return f"Dr. {doctor['first_name']} {doctor['last_name']}"
    return ""


# Patient Functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    """Create a new patient."""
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
    """Get patient by ID."""
    return store[PATIENTS].get(patient_id)


def get_patients(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    gender: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get patients with filtering, sorting, and pagination."""
    items = list(store[PATIENTS].values())

    # Search by name or MRN
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("mrn", "").lower()
        ]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by gender
    if gender:
        items = [i for i in items if i.get("gender") == gender]

    # Sort
    reverse = (order == "desc")
    if sort_by == "last_name":
        items.sort(key=lambda i: i.get("last_name", "").lower(), reverse=reverse)
    elif sort_by == "date_of_birth":
        items.sort(key=lambda i: i.get("date_of_birth") or date.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)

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
    """Update patient information."""
    record = store[PATIENTS].get(patient_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "mrn":  # MRN is immutable
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    """Delete patient."""
    if patient_id not in store[PATIENTS]:
        return False
    del store[PATIENTS][patient_id]
    return True


# Doctor Functions
def create_doctor(store: dict[str, Any], data: DoctorCreate) -> dict:
    """Create a new doctor."""
    # Check email uniqueness
    for doc in store[DOCTORS].values():
        if doc.get("email", "").lower() == data.email.lower():
            return {"error": "Email already exists"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "employee_id": _next_employee_id(store),
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[DOCTORS][record_id] = record
    return record


def get_doctor(store: dict[str, Any], doctor_id: str) -> Optional[dict]:
    """Get doctor by ID."""
    return store[DOCTORS].get(doctor_id)


def get_doctors(
    store: dict[str, Any],
    search: Optional[str] = None,
    department: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "last_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get doctors with filtering, sorting, and pagination."""
    items = list(store[DOCTORS].values())

    # Search by name or employee ID
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("employee_id", "").lower()
        ]

    # Filter by department
    if department:
        items = [i for i in items if i.get("department") == department]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    if sort_by == "last_name":
        items.sort(key=lambda i: i.get("last_name", "").lower(), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)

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


def update_doctor(store: dict[str, Any], doctor_id: str, data: DoctorUpdate) -> Optional[dict]:
    """Update doctor information."""
    record = store[DOCTORS].get(doctor_id)
    if not record:
        return None

    # Check email uniqueness if changing
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data:
        for doc_id, doc in store[DOCTORS].items():
            if doc_id != doctor_id and doc.get("email", "").lower() == update_data["email"].lower():
                return {"error": "Email already exists"}

    for field, value in update_data.items():
        if field != "employee_id":  # employee_id is immutable
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_doctor(store: dict[str, Any], doctor_id: str) -> bool:
    """Delete doctor."""
    if doctor_id not in store[DOCTORS]:
        return False
    del store[DOCTORS][doctor_id]
    return True


# Appointment Functions
def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    """Create a new appointment."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "appointment_number": _next_appointment_number(store),
        **data.model_dump(),
        "patient_name": _get_patient_name(store, data.patient_id),
        "doctor_name": _get_doctor_name(store, data.doctor_id),
        "status": "scheduled",
        "created_at": now,
        "updated_at": now,
    }
    store[APPOINTMENTS][record_id] = record
    return record


def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    """Get appointment by ID with names populated."""
    record = store[APPOINTMENTS].get(appointment_id)
    if record:
        record["patient_name"] = _get_patient_name(store, record["patient_id"])
        record["doctor_name"] = _get_doctor_name(store, record["doctor_id"])
    return record


def get_appointments(
    store: dict[str, Any],
    patient_id: Optional[str] = None,
    doctor_id: Optional[str] = None,
    status: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort_by: str = "scheduled_at",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get appointments with filtering, sorting, and pagination."""
    items = list(store[APPOINTMENTS].values())

    # Populate names
    for item in items:
        item["patient_name"] = _get_patient_name(store, item["patient_id"])
        item["doctor_name"] = _get_doctor_name(store, item["doctor_id"])

    # Filter by patient
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]

    # Filter by doctor
    if doctor_id:
        items = [i for i in items if i.get("doctor_id") == doctor_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by date range
    if date_from:
        items = [i for i in items if i.get("scheduled_at") and i["scheduled_at"].date() >= date_from]

    if date_to:
        items = [i for i in items if i.get("scheduled_at") and i["scheduled_at"].date() <= date_to]

    # Sort
    reverse = (order == "desc")
    if sort_by == "scheduled_at":
        items.sort(key=lambda i: i.get("scheduled_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)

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
    """Update appointment."""
    record = store[APPOINTMENTS].get(appointment_id)
    if not record:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "patient_id":  # patient_id is immutable
            record[field] = value

    # Update doctor name if doctor changed
    if "doctor_id" in data.model_dump(exclude_unset=True):
        record["doctor_name"] = _get_doctor_name(store, record["doctor_id"])

    record["updated_at"] = datetime.utcnow()
    return record


def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    """Delete appointment."""
    if appointment_id not in store[APPOINTMENTS]:
        return False
    del store[APPOINTMENTS][appointment_id]
    return True


# Medical Record Functions
def create_medical_record(store: dict[str, Any], data: MedicalRecordCreate) -> dict:
    """Create a new medical record."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "record_number": _next_record_number(store),
        **data.model_dump(),
        "patient_name": _get_patient_name(store, data.patient_id),
        "doctor_name": _get_doctor_name(store, data.doctor_id),
        "created_at": now,
        "updated_at": now,
    }
    store[MEDICAL_RECORDS][record_id] = record
    return record


def get_medical_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    """Get medical record by ID with names populated."""
    record = store[MEDICAL_RECORDS].get(record_id)
    if record:
        record["patient_name"] = _get_patient_name(store, record["patient_id"])
        record["doctor_name"] = _get_doctor_name(store, record["doctor_id"])
    return record


def get_medical_records(
    store: dict[str, Any],
    patient_id: Optional[str] = None,
    doctor_id: Optional[str] = None,
    record_type: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort_by: str = "record_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get medical records with filtering, sorting, and pagination."""
    items = list(store[MEDICAL_RECORDS].values())

    # Populate names
    for item in items:
        item["patient_name"] = _get_patient_name(store, item["patient_id"])
        item["doctor_name"] = _get_doctor_name(store, item["doctor_id"])

    # Filter by patient
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]

    # Filter by doctor
    if doctor_id:
        items = [i for i in items if i.get("doctor_id") == doctor_id]

    # Filter by record type
    if record_type:
        items = [i for i in items if i.get("record_type") == record_type]

    # Filter by date range
    if date_from:
        items = [i for i in items if i.get("record_date") and i["record_date"] >= date_from]

    if date_to:
        items = [i for i in items if i.get("record_date") and i["record_date"] <= date_to]

    # Sort
    reverse = (order == "desc")
    if sort_by == "record_date":
        items.sort(key=lambda i: i.get("record_date") or date.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)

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
    """Update medical record."""
    record = store[MEDICAL_RECORDS].get(record_id)
    if not record:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["patient_id", "doctor_id"]:  # patient_id and doctor_id are immutable
            record[field] = value

    record["updated_at"] = datetime.utcnow()
    return record


def delete_medical_record(store: dict[str, Any], record_id: str) -> bool:
    """Delete medical record."""
    if record_id not in store[MEDICAL_RECORDS]:
        return False
    del store[MEDICAL_RECORDS][record_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    patients = list(store[PATIENTS].values())
    doctors = list(store[DOCTORS].values())
    appointments = list(store[APPOINTMENTS].values())
    records = list(store[MEDICAL_RECORDS].values())

    today = date.today()
    seven_days_ago = today - timedelta(days=7)

    # Count patients
    total_patients = len(patients)
    active_patients = sum(1 for p in patients if p.get("status") == "active")

    # Count doctors
    total_doctors = len(doctors)
    active_doctors = sum(1 for d in doctors if d.get("status") == "active")

    # Count appointments
    appointments_today = sum(
        1 for a in appointments
        if a.get("scheduled_at") and a["scheduled_at"].date() == today
    )
    appointments_scheduled = sum(
        1 for a in appointments
        if a.get("status") == "scheduled"
    )
    appointments_completed_today = sum(
        1 for a in appointments
        if a.get("status") == "completed"
        and a.get("scheduled_at")
        and a["scheduled_at"].date() == today
    )

    # Count recent records (last 7 days)
    recent_records = sum(
        1 for r in records
        if r.get("record_date") and r["record_date"] >= seven_days_ago
    )

    return {
        "total_patients": total_patients,
        "active_patients": active_patients,
        "total_doctors": total_doctors,
        "active_doctors": active_doctors,
        "appointments_today": appointments_today,
        "appointments_scheduled": appointments_scheduled,
        "appointments_completed_today": appointments_completed_today,
        "recent_records": recent_records,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    # Seed patients
    if not store[PATIENTS]:
        patients_data = [
            PatientCreate(
                first_name="John",
                last_name="Smith",
                date_of_birth=date(1985, 3, 15),
                gender="male",
                phone_number="555-0101",
                email="john.smith@email.com",
                address="123 Main Street, Springfield",
                blood_type="A+",
                insurance_provider="Blue Cross",
                insurance_policy_number="BC123456",
            ),
            PatientCreate(
                first_name="Sarah",
                last_name="Johnson",
                date_of_birth=date(1990, 7, 22),
                gender="female",
                phone_number="555-0102",
                email="sarah.johnson@email.com",
                address="456 Oak Avenue, Springfield",
                blood_type="O-",
                allergies="Penicillin",
                emergency_contact_name="Mike Johnson",
                emergency_contact_phone="555-0199",
            ),
            PatientCreate(
                first_name="Michael",
                last_name="Williams",
                date_of_birth=date(1978, 11, 8),
                gender="male",
                phone_number="555-0103",
                email="m.williams@email.com",
                address="789 Elm Street, Springfield",
                blood_type="B+",
                insurance_provider="Aetna",
                insurance_policy_number="AE789012",
            ),
            PatientCreate(
                first_name="Emily",
                last_name="Brown",
                date_of_birth=date(1995, 5, 30),
                gender="female",
                phone_number="555-0104",
                email="emily.brown@email.com",
                address="321 Pine Road, Springfield",
                blood_type="AB+",
            ),
        ]
        patient_ids = []
        for pdata in patients_data:
            result = create_patient(store, pdata)
            patient_ids.append(result["id"])

    # Seed doctors
    if not store[DOCTORS]:
        doctors_data = [
            DoctorCreate(
                first_name="Robert",
                last_name="Chen",
                department="cardiology",
                specialization="Interventional Cardiology",
                phone_number="555-0201",
                email="dr.chen@hospital.com",
                license_number="MD12345",
                years_of_experience=15,
            ),
            DoctorCreate(
                first_name="Lisa",
                last_name="Martinez",
                department="neurology",
                specialization="Clinical Neurology",
                phone_number="555-0202",
                email="dr.martinez@hospital.com",
                license_number="MD23456",
                years_of_experience=12,
            ),
            DoctorCreate(
                first_name="James",
                last_name="Wilson",
                department="orthopedics",
                specialization="Sports Medicine",
                phone_number="555-0203",
                email="dr.wilson@hospital.com",
                license_number="MD34567",
                years_of_experience=20,
            ),
            DoctorCreate(
                first_name="Amanda",
                last_name="Taylor",
                department="pediatrics",
                specialization="General Pediatrics",
                phone_number="555-0204",
                email="dr.taylor@hospital.com",
                license_number="MD45678",
                years_of_experience=8,
            ),
            DoctorCreate(
                first_name="David",
                last_name="Anderson",
                department="general_medicine",
                specialization="Internal Medicine",
                phone_number="555-0205",
                email="dr.anderson@hospital.com",
                license_number="MD56789",
                years_of_experience=10,
            ),
        ]
        doctor_ids = []
        for ddata in doctors_data:
            result = create_doctor(store, ddata)
            doctor_ids.append(result["id"])

    # Get IDs for relationships
    patient_ids = list(store[PATIENTS].keys())
    doctor_ids = list(store[DOCTORS].keys())

    # Seed appointments
    if not store[APPOINTMENTS] and patient_ids and doctor_ids:
        today = date.today()
        appointments_data = [
            AppointmentCreate(
                patient_id=patient_ids[0],
                doctor_id=doctor_ids[0],
                scheduled_at=datetime.combine(today, datetime.min.time().replace(hour=9, minute=0)),
                appointment_type="consultation",
                duration_minutes=30,
                reason="Annual heart checkup",
            ),
            AppointmentCreate(
                patient_id=patient_ids[1],
                doctor_id=doctor_ids[1],
                scheduled_at=datetime.combine(today, datetime.min.time().replace(hour=10, minute=30)),
                appointment_type="follow_up",
                duration_minutes=45,
                reason="Migraine follow-up",
            ),
            AppointmentCreate(
                patient_id=patient_ids[2],
                doctor_id=doctor_ids[2],
                scheduled_at=datetime.combine(today + timedelta(days=1), datetime.min.time().replace(hour=14, minute=0)),
                appointment_type="procedure",
                duration_minutes=60,
                reason="Knee examination",
            ),
            AppointmentCreate(
                patient_id=patient_ids[3],
                doctor_id=doctor_ids[4],
                scheduled_at=datetime.combine(today + timedelta(days=2), datetime.min.time().replace(hour=11, minute=0)),
                appointment_type="routine_checkup",
                duration_minutes=30,
                reason="General health checkup",
            ),
        ]
        appointment_ids = []
        for adata in appointments_data:
            result = create_appointment(store, adata)
            appointment_ids.append(result["id"])

    # Get appointment IDs
    appointment_ids = list(store[APPOINTMENTS].keys())

    # Seed medical records
    if not store[MEDICAL_RECORDS] and patient_ids and doctor_ids:
        today = date.today()
        records_data = [
            MedicalRecordCreate(
                patient_id=patient_ids[0],
                doctor_id=doctor_ids[0],
                appointment_id=appointment_ids[0] if appointment_ids else None,
                record_type="consultation",
                record_date=today - timedelta(days=30),
                title="Initial Cardiac Consultation",
                description="Patient presented for routine cardiac evaluation",
                diagnosis="Mild hypertension",
                treatment="Lifestyle modifications recommended",
                medications="Lisinopril 10mg daily",
                follow_up_instructions="Return in 3 months for follow-up",
            ),
            MedicalRecordCreate(
                patient_id=patient_ids[1],
                doctor_id=doctor_ids[1],
                record_type="diagnosis",
                record_date=today - timedelta(days=14),
                title="Migraine Diagnosis",
                description="Patient reports recurring severe headaches",
                diagnosis="Chronic migraine with aura",
                treatment="Preventive medication prescribed",
                medications="Topiramate 25mg twice daily",
            ),
            MedicalRecordCreate(
                patient_id=patient_ids[0],
                doctor_id=doctor_ids[4],
                record_type="lab_result",
                record_date=today - timedelta(days=7),
                title="Complete Blood Count Results",
                description="Routine blood work",
                diagnosis="All values within normal range",
            ),
            MedicalRecordCreate(
                patient_id=patient_ids[2],
                doctor_id=doctor_ids[2],
                record_type="prescription",
                record_date=today - timedelta(days=3),
                title="Pain Management Prescription",
                description="Prescription for knee pain management",
                medications="Ibuprofen 400mg as needed, max 3 times daily",
                follow_up_instructions="Ice and elevate knee, avoid strenuous activity",
            ),
        ]
        for rdata in records_data:
            create_medical_record(store, rdata)