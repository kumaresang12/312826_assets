import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    PatientCreate, PatientUpdate,
    ConsultationCreate, ConsultationUpdate,
    VitalsCreate,
    PrescriptionCreate, PrescriptionUpdate,
    MedicationCreate, MedicationUpdate
)


def _next_mrn(store: dict[str, Any]) -> str:
    count = len(store["patients"])
    return f"MRN-{count + 1:06d}"


def _next_consultation_number(store: dict[str, Any]) -> str:
    count = len(store["consultations"])
    return f"CON-{count + 1:06d}"


def _next_prescription_number(store: dict[str, Any]) -> str:
    count = len(store["prescriptions"])
    return f"RX-{count + 1:06d}"


def _get_patient_name(store: dict[str, Any], patient_id: str) -> Optional[str]:
    patient = store["patients"].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}"
    return None


def _get_medication_name(store: dict[str, Any], medication_id: str) -> Optional[str]:
    medication = store["medications"].get(medication_id)
    if medication:
        return medication["name"]
    return None


def _get_vitals_for_consultation(store: dict[str, Any], consultation_id: str) -> Optional[dict]:
    for vitals in store["vitals"].values():
        if vitals["consultation_id"] == consultation_id:
            return vitals
    return None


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
    store["patients"][record_id] = record
    return record


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store["patients"].get(patient_id)


def get_patients(store: dict[str, Any], search: str = None, status: str = None,
                 sort_by: str = "last_name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["patients"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("first_name", "").lower()
                 or search_lower in i.get("last_name", "").lower()
                 or search_lower in i.get("mrn", "").lower()]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = (order == "desc")
    items.sort(key=lambda i: str(i.get(sort_by) or ""), reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store["patients"].get(patient_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["mrn", "date_of_birth"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    if patient_id not in store["patients"]:
        return False

    consultations_to_delete = [cid for cid, c in store["consultations"].items() if c["patient_id"] == patient_id]
    for cid in consultations_to_delete:
        vitals_to_delete = [vid for vid, v in store["vitals"].items() if v["consultation_id"] == cid]
        for vid in vitals_to_delete:
            del store["vitals"][vid]
        del store["consultations"][cid]

    prescriptions_to_delete = [pid for pid, p in store["prescriptions"].items() if p["patient_id"] == patient_id]
    for pid in prescriptions_to_delete:
        del store["prescriptions"][pid]

    del store["patients"][patient_id]
    return True


def get_patient_summary(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    patient = store["patients"].get(patient_id)
    if not patient:
        return None

    consultations = [c for c in store["consultations"].values() if c["patient_id"] == patient_id]
    consultations.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    recent_consultations = consultations[:5]

    for c in recent_consultations:
        c["patient_name"] = _get_patient_name(store, c["patient_id"])
        c["vitals"] = _get_vitals_for_consultation(store, c["id"])

    prescriptions = [p for p in store["prescriptions"].values() if p["patient_id"] == patient_id and p["status"] == "active"]
    for p in prescriptions:
        p["patient_name"] = _get_patient_name(store, p["patient_id"])
        p["medication_name"] = _get_medication_name(store, p["medication_id"])

    active_medications_count = len(prescriptions)

    return {
        "patient": patient,
        "active_medications_count": active_medications_count,
        "recent_consultations": recent_consultations,
        "active_prescriptions": prescriptions
    }


# Consultation Functions
def create_consultation(store: dict[str, Any], data: ConsultationCreate) -> Optional[dict]:
    if data.patient_id not in store["patients"]:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "consultation_number": _next_consultation_number(store),
        **data.model_dump(),
        "status": "scheduled",
        "created_at": now,
        "updated_at": now,
    }
    store["consultations"][record_id] = record
    record["patient_name"] = _get_patient_name(store, data.patient_id)
    record["vitals"] = None
    return record


def get_consultation(store: dict[str, Any], consultation_id: str) -> Optional[dict]:
    record = store["consultations"].get(consultation_id)
    if not record:
        return None
    result = dict(record)
    result["patient_name"] = _get_patient_name(store, record["patient_id"])
    result["vitals"] = _get_vitals_for_consultation(store, consultation_id)
    return result


def get_consultations(store: dict[str, Any], patient_id: str = None, doctor_id: str = None,
                      status: str = None, visit_type: str = None,
                      date_from: str = None, date_to: str = None,
                      sort_by: str = "scheduled_at", order: str = "desc",
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["consultations"].values())

    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    if visit_type:
        items = [i for i in items if i.get("visit_type") == visit_type]

    if date_from:
        try:
            from_date = datetime.fromisoformat(date_from.replace("Z", "+00:00")).date() if "T" in date_from else date.fromisoformat(date_from)
            items = [i for i in items if i.get("scheduled_at") and (i["scheduled_at"].date() if isinstance(i["scheduled_at"], datetime) else i["scheduled_at"]) >= from_date]
        except ValueError:
            pass

    if date_to:
        try:
            to_date = datetime.fromisoformat(date_to.replace("Z", "+00:00")).date() if "T" in date_to else date.fromisoformat(date_to)
            items = [i for i in items if i.get("scheduled_at") and (i["scheduled_at"].date() if isinstance(i["scheduled_at"], datetime) else i["scheduled_at"]) <= to_date]
        except ValueError:
            pass

    for i in items:
        i["patient_name"] = _get_patient_name(store, i["patient_id"])
        i["vitals"] = _get_vitals_for_consultation(store, i["id"])

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_consultation(store: dict[str, Any], consultation_id: str, data: ConsultationUpdate) -> Optional[dict]:
    record = store["consultations"].get(consultation_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["patient_id", "consultation_number"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    result = dict(record)
    result["patient_name"] = _get_patient_name(store, record["patient_id"])
    result["vitals"] = _get_vitals_for_consultation(store, consultation_id)
    return result


def delete_consultation(store: dict[str, Any], consultation_id: str) -> bool:
    if consultation_id not in store["consultations"]:
        return False

    vitals_to_delete = [vid for vid, v in store["vitals"].items() if v["consultation_id"] == consultation_id]
    for vid in vitals_to_delete:
        del store["vitals"][vid]

    del store["consultations"][consultation_id]
    return True


# Vitals Functions
def add_vitals(store: dict[str, Any], consultation_id: str, data: VitalsCreate) -> Optional[dict]:
    if consultation_id not in store["consultations"]:
        return None

    existing_vitals = None
    for vid, v in list(store["vitals"].items()):
        if v["consultation_id"] == consultation_id:
            existing_vitals = vid
            break

    if existing_vitals:
        del store["vitals"][existing_vitals]

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "consultation_id": consultation_id,
        **data.model_dump(),
        "recorded_at": now,
    }
    store["vitals"][record_id] = record
    return record


# Prescription Functions
def create_prescription(store: dict[str, Any], data: PrescriptionCreate) -> Optional[dict]:
    if data.patient_id not in store["patients"]:
        return None
    if data.medication_id not in store["medications"]:
        return None
    if data.consultation_id and data.consultation_id not in store["consultations"]:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "prescription_number": _next_prescription_number(store),
        **data.model_dump(),
        "status": "active",
        "refills_remaining": data.refills,
        "created_at": now,
        "updated_at": now,
    }
    store["prescriptions"][record_id] = record

    result = dict(record)
    result["patient_name"] = _get_patient_name(store, data.patient_id)
    result["medication_name"] = _get_medication_name(store, data.medication_id)
    return result


def get_prescription(store: dict[str, Any], prescription_id: str) -> Optional[dict]:
    record = store["prescriptions"].get(prescription_id)
    if not record:
        return None
    result = dict(record)
    result["patient_name"] = _get_patient_name(store, record["patient_id"])
    result["medication_name"] = _get_medication_name(store, record["medication_id"])
    return result


def get_prescriptions(store: dict[str, Any], patient_id: str = None, consultation_id: str = None,
                      status: str = None, search: str = None,
                      sort_by: str = "created_at", order: str = "desc",
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["prescriptions"].values())

    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]

    if consultation_id:
        items = [i for i in items if i.get("consultation_id") == consultation_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    if search:
        search_lower = search.lower()
        filtered = []
        for i in items:
            med_name = _get_medication_name(store, i["medication_id"]) or ""
            if search_lower in med_name.lower():
                filtered.append(i)
        items = filtered

    for i in items:
        i["patient_name"] = _get_patient_name(store, i["patient_id"])
        i["medication_name"] = _get_medication_name(store, i["medication_id"])

    reverse = (order == "desc")
    if sort_by == "medication_name":
        items.sort(key=lambda i: i.get("medication_name") or "", reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_prescription(store: dict[str, Any], prescription_id: str, data: PrescriptionUpdate) -> Optional[dict]:
    record = store["prescriptions"].get(prescription_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["patient_id", "medication_id", "consultation_id", "prescription_number"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    result = dict(record)
    result["patient_name"] = _get_patient_name(store, record["patient_id"])
    result["medication_name"] = _get_medication_name(store, record["medication_id"])
    return result


def delete_prescription(store: dict[str, Any], prescription_id: str) -> bool:
    if prescription_id not in store["prescriptions"]:
        return False
    del store["prescriptions"][prescription_id]
    return True


# Medication Functions
def create_medication(store: dict[str, Any], data: MedicationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store["medications"][record_id] = record
    return record


def get_medication(store: dict[str, Any], medication_id: str) -> Optional[dict]:
    return store["medications"].get(medication_id)


def get_medications(store: dict[str, Any], search: str = None, category: str = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = [i for i in store["medications"].values() if i.get("is_active", True)]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()
                 or search_lower in i.get("generic_name", "").lower()]

    if category:
        items = [i for i in items if i.get("category") == category]

    items.sort(key=lambda i: i.get("name") or "", reverse=False)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_medication(store: dict[str, Any], medication_id: str, data: MedicationUpdate) -> Optional[dict]:
    record = store["medications"].get(medication_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_medication(store: dict[str, Any], medication_id: str) -> bool:
    if medication_id not in store["medications"]:
        return False
    store["medications"][medication_id]["is_active"] = False
    store["medications"][medication_id]["updated_at"] = datetime.utcnow()
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    patients = list(store["patients"].values())
    consultations = list(store["consultations"].values())
    prescriptions = list(store["prescriptions"].values())

    total_patients = len(patients)
    active_patients = len([p for p in patients if p.get("status") == "active"])

    today = date.today()
    week_start = today - timedelta(days=today.weekday())

    consultations_today = 0
    consultations_this_week = 0
    pending_consultations = 0

    for c in consultations:
        scheduled = c.get("scheduled_at")
        if scheduled:
            sched_date = scheduled.date() if isinstance(scheduled, datetime) else scheduled
            if sched_date == today:
                consultations_today += 1
            if sched_date >= week_start:
                consultations_this_week += 1
        if c.get("status") == "scheduled":
            pending_consultations += 1

    active_prescriptions = len([p for p in prescriptions if p.get("status") == "active"])

    recent_consultations = sorted(consultations, key=lambda x: x.get("created_at") or datetime.min, reverse=True)[:5]
    for c in recent_consultations:
        c["patient_name"] = _get_patient_name(store, c["patient_id"])
        c["vitals"] = _get_vitals_for_consultation(store, c["id"])

    return {
        "total_patients": total_patients,
        "active_patients": active_patients,
        "consultations_today": consultations_today,
        "consultations_this_week": consultations_this_week,
        "pending_consultations": pending_consultations,
        "active_prescriptions": active_prescriptions,
        "recent_consultations": recent_consultations
    }


def seed_data() -> None:
    from src.database import get_store
    store = get_store()

    if store["patients"]:
        return

    # Create medications first
    med1 = create_medication(store, MedicationCreate(
        name="Lisinopril",
        generic_name="Lisinopril",
        category="Antihypertensive",
        form="tablet",
        strength="10mg",
        manufacturer="Merck",
        contraindications="Pregnancy, angioedema history",
        side_effects="Dry cough, dizziness, headache",
        interactions="NSAIDs, potassium supplements"
    ))

    med2 = create_medication(store, MedicationCreate(
        name="Metformin",
        generic_name="Metformin HCl",
        category="Antidiabetic",
        form="tablet",
        strength="500mg",
        manufacturer="Bristol-Myers Squibb",
        contraindications="Renal impairment, metabolic acidosis",
        side_effects="Nausea, diarrhea, stomach upset",
        interactions="Contrast dye, alcohol"
    ))

    med3 = create_medication(store, MedicationCreate(
        name="Amoxicillin",
        generic_name="Amoxicillin",
        category="Antibiotic",
        form="capsule",
        strength="500mg",
        manufacturer="GlaxoSmithKline",
        contraindications="Penicillin allergy",
        side_effects="Rash, diarrhea, nausea",
        interactions="Methotrexate, warfarin"
    ))

    med4 = create_medication(store, MedicationCreate(
        name="Omeprazole",
        generic_name="Omeprazole",
        category="Proton Pump Inhibitor",
        form="capsule",
        strength="20mg",
        manufacturer="AstraZeneca",
        contraindications="Rilpivirine use",
        side_effects="Headache, abdominal pain",
        interactions="Clopidogrel, methotrexate"
    ))

    # Create patients
    patient1 = create_patient(store, PatientCreate(
        first_name="John",
        last_name="Smith",
        date_of_birth=date(1985, 3, 15),
        gender="male",
        phone="555-123-4567",
        email="john.smith@email.com",
        address="123 Main Street, Boston, MA 02101",
        allergies="Penicillin",
        medical_conditions="Hypertension, Type 2 Diabetes",
        emergency_contact_name="Jane Smith",
        emergency_contact_phone="555-123-4568"
    ))

    patient2 = create_patient(store, PatientCreate(
        first_name="Emily",
        last_name="Johnson",
        date_of_birth=date(1992, 7, 22),
        gender="female",
        phone="555-234-5678",
        email="emily.johnson@email.com",
        address="456 Oak Avenue, Cambridge, MA 02139",
        allergies=None,
        medical_conditions="Asthma",
        emergency_contact_name="Robert Johnson",
        emergency_contact_phone="555-234-5679"
    ))

    patient3 = create_patient(store, PatientCreate(
        first_name="Michael",
        last_name="Williams",
        date_of_birth=date(1970, 11, 8),
        gender="male",
        phone="555-345-6789",
        email="michael.w@email.com",
        address="789 Pine Road, Brookline, MA 02445",
        allergies="Sulfa drugs, Latex",
        medical_conditions="GERD, Arthritis",
        emergency_contact_name="Susan Williams",
        emergency_contact_phone="555-345-6790"
    ))

    patient4 = create_patient(store, PatientCreate(
        first_name="Sarah",
        last_name="Davis",
        date_of_birth=date(1988, 5, 30),
        gender="female",
        phone="555-456-7890",
        email="sarah.davis@email.com",
        address="321 Elm Street, Somerville, MA 02143",
        allergies=None,
        medical_conditions=None,
        emergency_contact_name="Tom Davis",
        emergency_contact_phone="555-456-7891"
    ))

    # Create consultations
    today = datetime.utcnow()

    consultation1_data = ConsultationCreate(
        patient_id=patient1["id"],
        visit_type="follow_up",
        chief_complaint="Blood pressure check and diabetes management",
        scheduled_at=today - timedelta(days=7),
        subjective_notes="Patient reports occasional headaches and fatigue",
        objective_notes="BP: 138/88, Blood glucose: 142 mg/dL",
        assessment="Hypertension partially controlled, diabetes needs adjustment",
        plan="Increase Lisinopril to 20mg, continue Metformin, follow up in 4 weeks",
        diagnosis_codes="I10, E11.9"
    )
    consultation1 = create_consultation(store, consultation1_data)
    if consultation1:
        store["consultations"][consultation1["id"]]["status"] = "completed"
        add_vitals(store, consultation1["id"], VitalsCreate(
            blood_pressure_systolic=138,
            blood_pressure_diastolic=88,
            heart_rate=76,
            temperature=98.6,
            oxygen_saturation=98,
            weight=185.5,
            height=70.0,
            respiratory_rate=16
        ))

    consultation2_data = ConsultationCreate(
        patient_id=patient2["id"],
        visit_type="urgent",
        chief_complaint="Persistent cough and difficulty breathing",
        scheduled_at=today - timedelta(days=2),
        subjective_notes="Patient reports worsening cough for 5 days, using rescue inhaler more frequently",
        objective_notes="Wheezing present bilaterally, O2 sat 95%",
        assessment="Asthma exacerbation",
        plan="Prescribe prednisone burst, increase maintenance inhaler, follow up in 1 week",
        diagnosis_codes="J45.21"
    )
    consultation2 = create_consultation(store, consultation2_data)
    if consultation2:
        store["consultations"][consultation2["id"]]["status"] = "completed"
        add_vitals(store, consultation2["id"], VitalsCreate(
            blood_pressure_systolic=118,
            blood_pressure_diastolic=75,
            heart_rate=88,
            temperature=98.4,
            oxygen_saturation=95,
            weight=135.0,
            height=64.0,
            respiratory_rate=20
        ))

    consultation3_data = ConsultationCreate(
        patient_id=patient3["id"],
        visit_type="routine",
        chief_complaint="Annual physical examination",
        scheduled_at=today + timedelta(days=3),
        subjective_notes=None,
        objective_notes=None,
        assessment=None,
        plan=None,
        diagnosis_codes=None
    )
    create_consultation(store, consultation3_data)

    consultation4_data = ConsultationCreate(
        patient_id=patient4["id"],
        visit_type="new_patient",
        chief_complaint="New patient registration and initial assessment",
        scheduled_at=today + timedelta(days=1),
        subjective_notes=None,
        objective_notes=None,
        assessment=None,
        plan=None,
        diagnosis_codes=None
    )
    create_consultation(store, consultation4_data)

    consultation5_data = ConsultationCreate(
        patient_id=patient1["id"],
        visit_type="follow_up",
        chief_complaint="4-week follow up for blood pressure",
        scheduled_at=today + timedelta(days=14),
        subjective_notes=None,
        objective_notes=None,
        assessment=None,
        plan=None,
        diagnosis_codes=None
    )
    create_consultation(store, consultation5_data)

    # Create prescriptions
    create_prescription(store, PrescriptionCreate(
        patient_id=patient1["id"],
        consultation_id=consultation1["id"] if consultation1 else None,
        medication_id=med1["id"],
        dosage="20mg",
        frequency="Once daily",
        quantity=30,
        refills=3,
        instructions="Take in the morning with or without food",
        start_date=today.date() - timedelta(days=7),
        end_date=today.date() + timedelta(days=83)
    ))

    create_prescription(store, PrescriptionCreate(
        patient_id=patient1["id"],
        medication_id=med2["id"],
        dosage="500mg",
        frequency="Twice daily with meals",
        quantity=60,
        refills=5,
        instructions="Take with breakfast and dinner",
        start_date=today.date() - timedelta(days=30),
        end_date=today.date() + timedelta(days=60)
    ))

    create_prescription(store, PrescriptionCreate(
        patient_id=patient3["id"],
        medication_id=med4["id"],
        dosage="20mg",
        frequency="Once daily before breakfast",
        quantity=30,
        refills=2,
        instructions="Take 30 minutes before eating",
        start_date=today.date() - timedelta(days=14),
        end_date=today.date() + timedelta(days=76)
    ))

    create_prescription(store, PrescriptionCreate(
        patient_id=patient2["id"],
        consultation_id=consultation2["id"] if consultation2 else None,
        medication_id=med3["id"],
        dosage="500mg",
        frequency="Three times daily",
        quantity=21,
        refills=0,
        instructions="Take with food every 8 hours",
        start_date=today.date() - timedelta(days=2),
        end_date=today.date() + timedelta(days=5)
    ))