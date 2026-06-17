import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import (
    PatientCreate, PatientUpdate, TriageUpdate,
    BedCreate, BedUpdate,
    MedicationOrderCreate, MedicationOrderUpdate, AdministerMedicationRequest,
    HandoffCreate, HandoffUpdate
)

_mrn_counter = 0


def _next_mrn(store: dict[str, Any]) -> str:
    global _mrn_counter
    _mrn_counter = len(store["patients"]) + 1
    return f"MRN-{_mrn_counter:06d}"


# Patient Functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "mrn": _next_mrn(store),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "date_of_birth": data.date_of_birth,
        "gender": data.gender or "unknown",
        "chief_complaint": data.chief_complaint,
        "allergies": data.allergies,
        "triage_level": data.triage_level if data.triage_level is not None else 3,
        "triage_notes": None,
        "status": "waiting",
        "heart_rate": data.heart_rate,
        "blood_pressure_systolic": data.blood_pressure_systolic,
        "blood_pressure_diastolic": data.blood_pressure_diastolic,
        "temperature": data.temperature,
        "respiratory_rate": data.respiratory_rate,
        "oxygen_saturation": data.oxygen_saturation,
        "bed_id": None,
        "bed_number": None,
        "arrival_time": now,
        "created_at": now,
        "updated_at": now,
    }
    store["patients"][record_id] = record
    return record


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    patient = store["patients"].get(patient_id)
    if not patient:
        return None
    result = patient.copy()
    if patient.get("bed_id"):
        bed = store["beds"].get(patient["bed_id"])
        if bed:
            result["bed_number"] = bed["bed_number"]
    return result


def get_patients(store: dict[str, Any], search: str = None, triage_level: int = None,
                 status: str = None, sort_by: str = "arrival_time", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["patients"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("first_name", "").lower()
                 or search_lower in i.get("last_name", "").lower()
                 or search_lower in i.get("mrn", "").lower()]

    if triage_level is not None:
        items = [i for i in items if i.get("triage_level") == triage_level]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = (order == "desc")
    if sort_by == "arrival_time":
        items.sort(key=lambda i: i.get("arrival_time") or datetime.min, reverse=reverse)
    elif sort_by == "triage_level":
        items.sort(key=lambda i: i.get("triage_level") or 999, reverse=reverse)
    elif sort_by == "last_name":
        items.sort(key=lambda i: i.get("last_name", "").lower(), reverse=reverse)

    for item in items:
        if item.get("bed_id"):
            bed = store["beds"].get(item["bed_id"])
            if bed:
                item["bed_number"] = bed["bed_number"]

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
    record = store["patients"].get(patient_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["mrn", "arrival_time"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    if record.get("bed_id"):
        bed = store["beds"].get(record["bed_id"])
        if bed:
            record["bed_number"] = bed["bed_number"]
    return record


def update_patient_triage(store: dict[str, Any], patient_id: str, data: TriageUpdate) -> Optional[dict]:
    record = store["patients"].get(patient_id)
    if not record:
        return None
    record["triage_level"] = data.triage_level
    if data.triage_notes is not None:
        record["triage_notes"] = data.triage_notes
    if data.heart_rate is not None:
        record["heart_rate"] = data.heart_rate
    if data.blood_pressure_systolic is not None:
        record["blood_pressure_systolic"] = data.blood_pressure_systolic
    if data.blood_pressure_diastolic is not None:
        record["blood_pressure_diastolic"] = data.blood_pressure_diastolic
    if data.temperature is not None:
        record["temperature"] = data.temperature
    if data.respiratory_rate is not None:
        record["respiratory_rate"] = data.respiratory_rate
    if data.oxygen_saturation is not None:
        record["oxygen_saturation"] = data.oxygen_saturation
    record["updated_at"] = datetime.utcnow()
    if record.get("bed_id"):
        bed = store["beds"].get(record["bed_id"])
        if bed:
            record["bed_number"] = bed["bed_number"]
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    if patient_id not in store["patients"]:
        return False
    patient = store["patients"][patient_id]
    if patient.get("bed_id"):
        bed = store["beds"].get(patient["bed_id"])
        if bed:
            bed["patient_id"] = None
            bed["status"] = "cleaning"
            bed["occupied_since"] = None
            bed["updated_at"] = datetime.utcnow()
    medication_ids_to_delete = [mid for mid, m in store["medication_orders"].items() if m.get("patient_id") == patient_id]
    for mid in medication_ids_to_delete:
        del store["medication_orders"][mid]
    handoff_ids_to_delete = [hid for hid, h in store["handoffs"].items() if h.get("patient_id") == patient_id]
    for hid in handoff_ids_to_delete:
        del store["handoffs"][hid]
    del store["patients"][patient_id]
    return True


# Bed Functions
def create_bed(store: dict[str, Any], data: BedCreate) -> Optional[dict]:
    for bed in store["beds"].values():
        if bed["bed_number"] == data.bed_number:
            return None
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "bed_number": data.bed_number,
        "zone": data.zone,
        "bed_type": data.bed_type,
        "status": "available",
        "patient_id": None,
        "patient_name": None,
        "patient_triage_level": None,
        "occupied_since": None,
        "created_at": now,
        "updated_at": now,
    }
    store["beds"][record_id] = record
    return record


def get_bed(store: dict[str, Any], bed_id: str) -> Optional[dict]:
    bed = store["beds"].get(bed_id)
    if not bed:
        return None
    result = bed.copy()
    if bed.get("patient_id"):
        patient = store["patients"].get(bed["patient_id"])
        if patient:
            result["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
            result["patient_triage_level"] = patient.get("triage_level")
    return result


def get_beds(store: dict[str, Any], status: str = None, bed_type: str = None,
             zone: str = None, page: int = 1, page_size: int = 50) -> dict:
    items = list(store["beds"].values())

    if status:
        items = [i for i in items if i.get("status") == status]

    if bed_type:
        items = [i for i in items if i.get("bed_type") == bed_type]

    if zone:
        items = [i for i in items if i.get("zone") == zone]

    for item in items:
        if item.get("patient_id"):
            patient = store["patients"].get(item["patient_id"])
            if patient:
                item["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
                item["patient_triage_level"] = patient.get("triage_level")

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


def update_bed(store: dict[str, Any], bed_id: str, data: BedUpdate) -> Optional[dict]:
    record = store["beds"].get(bed_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "bed_number":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    if record.get("patient_id"):
        patient = store["patients"].get(record["patient_id"])
        if patient:
            record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
            record["patient_triage_level"] = patient.get("triage_level")
    return record


def delete_bed(store: dict[str, Any], bed_id: str) -> str:
    if bed_id not in store["beds"]:
        return "not_found"
    bed = store["beds"][bed_id]
    if bed.get("status") != "available":
        return "occupied"
    del store["beds"][bed_id]
    return "success"


def assign_patient_to_bed(store: dict[str, Any], bed_id: str, patient_id: str):
    bed = store["beds"].get(bed_id)
    if not bed:
        return "bed_not_found"
    patient = store["patients"].get(patient_id)
    if not patient:
        return "patient_not_found"
    if bed.get("status") != "available":
        return "bed_not_available"
    if patient.get("bed_id"):
        return "patient_already_assigned"

    now = datetime.utcnow()
    bed["patient_id"] = patient_id
    bed["status"] = "occupied"
    bed["occupied_since"] = now
    bed["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    bed["patient_triage_level"] = patient.get("triage_level")
    bed["updated_at"] = now

    patient["bed_id"] = bed_id
    patient["bed_number"] = bed["bed_number"]
    patient["status"] = "in_treatment"
    patient["updated_at"] = now

    return bed


def release_bed(store: dict[str, Any], bed_id: str):
    bed = store["beds"].get(bed_id)
    if not bed:
        return "not_found"
    if bed.get("status") != "occupied":
        return "not_occupied"

    now = datetime.utcnow()
    patient_id = bed.get("patient_id")
    if patient_id:
        patient = store["patients"].get(patient_id)
        if patient:
            patient["bed_id"] = None
            patient["bed_number"] = None
            patient["updated_at"] = now

    bed["patient_id"] = None
    bed["status"] = "cleaning"
    bed["occupied_since"] = None
    bed["patient_name"] = None
    bed["patient_triage_level"] = None
    bed["updated_at"] = now

    return bed


# Medication Functions
def create_medication_order(store: dict[str, Any], data: MedicationOrderCreate):
    patient = store["patients"].get(data.patient_id)
    if not patient:
        return "patient_not_found"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "patient_id": data.patient_id,
        "patient_name": f"{patient['first_name']} {patient['last_name']}",
        "medication_name": data.medication_name,
        "dosage": data.dosage,
        "route": data.route,
        "frequency": data.frequency,
        "ordered_by": data.ordered_by,
        "instructions": data.instructions,
        "status": "pending",
        "administered_by": None,
        "administered_at": None,
        "barcode_verified": None,
        "created_at": now,
        "updated_at": now,
    }
    store["medication_orders"][record_id] = record
    return record


def get_medication_order(store: dict[str, Any], medication_id: str) -> Optional[dict]:
    med = store["medication_orders"].get(medication_id)
    if not med:
        return None
    result = med.copy()
    patient = store["patients"].get(med["patient_id"])
    if patient:
        result["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    return result


def get_medication_orders(store: dict[str, Any], patient_id: str = None, status: str = None,
                          search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["medication_orders"].values())

    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("medication_name", "").lower()]

    for item in items:
        patient = store["patients"].get(item["patient_id"])
        if patient:
            item["patient_name"] = f"{patient['first_name']} {patient['last_name']}"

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


def update_medication_order(store: dict[str, Any], medication_id: str, data: MedicationOrderUpdate) -> Optional[dict]:
    record = store["medication_orders"].get(medication_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["medication_name", "patient_id", "ordered_by"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    patient = store["patients"].get(record["patient_id"])
    if patient:
        record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    return record


def delete_medication_order(store: dict[str, Any], medication_id: str) -> bool:
    if medication_id not in store["medication_orders"]:
        return False
    store["medication_orders"][medication_id]["status"] = "cancelled"
    store["medication_orders"][medication_id]["updated_at"] = datetime.utcnow()
    return True


def administer_medication(store: dict[str, Any], medication_id: str, data: AdministerMedicationRequest):
    record = store["medication_orders"].get(medication_id)
    if not record:
        return "not_found"
    if record.get("status") == "administered":
        return "already_administered"
    if record.get("status") == "cancelled":
        return "cancelled"

    now = datetime.utcnow()
    record["status"] = "administered"
    record["administered_by"] = data.administered_by
    record["administered_at"] = now
    record["barcode_verified"] = data.barcode_verified
    record["updated_at"] = now

    patient = store["patients"].get(record["patient_id"])
    if patient:
        record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"

    return record


# Handoff Functions
def create_handoff(store: dict[str, Any], data: HandoffCreate):
    patient = store["patients"].get(data.patient_id)
    if not patient:
        return "patient_not_found"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "patient_id": data.patient_id,
        "patient_name": f"{patient['first_name']} {patient['last_name']}",
        "from_provider": data.from_provider,
        "to_provider": data.to_provider,
        "situation": data.situation,
        "background": data.background,
        "assessment": data.assessment,
        "recommendation": data.recommendation,
        "status": "pending",
        "acknowledged_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["handoffs"][record_id] = record
    return record


def get_handoff(store: dict[str, Any], handoff_id: str) -> Optional[dict]:
    handoff = store["handoffs"].get(handoff_id)
    if not handoff:
        return None
    result = handoff.copy()
    patient = store["patients"].get(handoff["patient_id"])
    if patient:
        result["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    return result


def get_handoffs(store: dict[str, Any], patient_id: str = None, status: str = None,
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["handoffs"].values())

    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    for item in items:
        patient = store["patients"].get(item["patient_id"])
        if patient:
            item["patient_name"] = f"{patient['first_name']} {patient['last_name']}"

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


def update_handoff(store: dict[str, Any], handoff_id: str, data: HandoffUpdate):
    record = store["handoffs"].get(handoff_id)
    if not record:
        return "not_found"
    if record.get("status") != "pending":
        return "not_pending"
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["from_provider", "to_provider", "patient_id"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    patient = store["patients"].get(record["patient_id"])
    if patient:
        record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    return record


def acknowledge_handoff(store: dict[str, Any], handoff_id: str):
    record = store["handoffs"].get(handoff_id)
    if not record:
        return "not_found"
    if record.get("status") in ["acknowledged", "completed"]:
        return "already_acknowledged"

    now = datetime.utcnow()
    record["status"] = "acknowledged"
    record["acknowledged_at"] = now
    record["updated_at"] = now

    patient = store["patients"].get(record["patient_id"])
    if patient:
        record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"

    return record


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    patients = list(store["patients"].values())
    beds = list(store["beds"].values())
    medications = list(store["medication_orders"].values())
    handoffs = list(store["handoffs"].values())

    total_patients = len(patients)
    waiting_patients = sum(1 for p in patients if p.get("status") == "waiting")
    in_treatment_patients = sum(1 for p in patients if p.get("status") == "in_treatment")

    total_beds = len(beds)
    available_beds = sum(1 for b in beds if b.get("status") == "available")
    occupied_beds = sum(1 for b in beds if b.get("status") == "occupied")

    pending_medications = sum(1 for m in medications if m.get("status") == "pending")
    pending_handoffs = sum(1 for h in handoffs if h.get("status") == "pending")

    patients_by_triage = {
        "level_1": sum(1 for p in patients if p.get("triage_level") == 1),
        "level_2": sum(1 for p in patients if p.get("triage_level") == 2),
        "level_3": sum(1 for p in patients if p.get("triage_level") == 3),
        "level_4": sum(1 for p in patients if p.get("triage_level") == 4),
        "level_5": sum(1 for p in patients if p.get("triage_level") == 5),
    }

    now = datetime.utcnow()
    waiting_patients_list = [p for p in patients if p.get("status") == "waiting"]
    if waiting_patients_list:
        total_wait_minutes = sum(
            (now - p["arrival_time"]).total_seconds() / 60
            for p in waiting_patients_list
        )
        average_wait_time = int(total_wait_minutes / len(waiting_patients_list))
    else:
        average_wait_time = 0

    return {
        "total_patients": total_patients,
        "waiting_patients": waiting_patients,
        "in_treatment_patients": in_treatment_patients,
        "total_beds": total_beds,
        "available_beds": available_beds,
        "occupied_beds": occupied_beds,
        "pending_medications": pending_medications,
        "pending_handoffs": pending_handoffs,
        "patients_by_triage_level": patients_by_triage,
        "average_wait_time_minutes": average_wait_time,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()

    if store["patients"]:
        return

    # Create beds first
    bed1 = create_bed(store, BedCreate(bed_number="ER-101", zone="Zone A", bed_type="standard"))
    bed2 = create_bed(store, BedCreate(bed_number="ER-102", zone="Zone A", bed_type="standard"))
    bed3 = create_bed(store, BedCreate(bed_number="ER-201", zone="Zone B", bed_type="trauma"))
    bed4 = create_bed(store, BedCreate(bed_number="ER-301", zone="Zone C", bed_type="isolation"))
    bed5 = create_bed(store, BedCreate(bed_number="ER-401", zone="Zone D", bed_type="pediatric"))

    # Create patients
    patient1 = create_patient(store, PatientCreate(
        first_name="John",
        last_name="Smith",
        date_of_birth=date(1985, 3, 15),
        gender="male",
        chief_complaint="Chest pain and shortness of breath",
        allergies="Penicillin",
        triage_level=2,
        heart_rate=98,
        blood_pressure_systolic=145,
        blood_pressure_diastolic=92,
        temperature=98.6,
        respiratory_rate=22,
        oxygen_saturation=94
    ))

    patient2 = create_patient(store, PatientCreate(
        first_name="Maria",
        last_name="Garcia",
        date_of_birth=date(1992, 7, 22),
        gender="female",
        chief_complaint="Severe abdominal pain",
        allergies=None,
        triage_level=3,
        heart_rate=88,
        blood_pressure_systolic=128,
        blood_pressure_diastolic=78,
        temperature=99.2,
        respiratory_rate=18,
        oxygen_saturation=98
    ))

    patient3 = create_patient(store, PatientCreate(
        first_name="Robert",
        last_name="Johnson",
        date_of_birth=date(1958, 11, 8),
        gender="male",
        chief_complaint="Difficulty breathing, history of COPD",
        allergies="Sulfa drugs, Aspirin",
        triage_level=1,
        heart_rate=110,
        blood_pressure_systolic=160,
        blood_pressure_diastolic=95,
        temperature=100.4,
        respiratory_rate=28,
        oxygen_saturation=88
    ))

    patient4 = create_patient(store, PatientCreate(
        first_name="Emily",
        last_name="Chen",
        date_of_birth=date(2015, 4, 30),
        gender="female",
        chief_complaint="High fever and ear pain",
        allergies=None,
        triage_level=4,
        heart_rate=105,
        blood_pressure_systolic=100,
        blood_pressure_diastolic=65,
        temperature=102.8,
        respiratory_rate=24,
        oxygen_saturation=97
    ))

    # Assign patients to beds
    assign_patient_to_bed(store, bed3["id"], patient3["id"])
    assign_patient_to_bed(store, bed1["id"], patient1["id"])

    # Create medication orders
    create_medication_order(store, MedicationOrderCreate(
        patient_id=patient3["id"],
        medication_name="Albuterol",
        dosage="2.5mg",
        route="inhalation",
        frequency="Every 4 hours as needed",
        ordered_by="Dr. Williams",
        instructions="Administer via nebulizer"
    ))

    create_medication_order(store, MedicationOrderCreate(
        patient_id=patient1["id"],
        medication_name="Aspirin",
        dosage="325mg",
        route="oral",
        frequency="Once",
        ordered_by="Dr. Thompson",
        instructions="Chew tablet, do not swallow whole"
    ))

    create_medication_order(store, MedicationOrderCreate(
        patient_id=patient4["id"],
        medication_name="Ibuprofen",
        dosage="200mg",
        route="oral",
        frequency="Every 6 hours",
        ordered_by="Dr. Patel",
        instructions="Give with food"
    ))

    # Create handoffs
    create_handoff(store, HandoffCreate(
        patient_id=patient3["id"],
        from_provider="Dr. Williams",
        to_provider="Dr. Anderson",
        situation="68-year-old male with acute COPD exacerbation",
        background="History of COPD, current smoker, multiple prior hospitalizations",
        assessment="Hypoxic, tachypneic, requiring high-flow oxygen. Chest X-ray shows hyperinflation",
        recommendation="Continue bronchodilators, consider BiPAP if no improvement, admit to ICU"
    ))

    create_handoff(store, HandoffCreate(
        patient_id=patient1["id"],
        from_provider="Dr. Thompson",
        to_provider="Dr. Lee",
        situation="39-year-old male with chest pain, rule out ACS",
        background="No prior cardiac history, family history of CAD",
        assessment="ECG shows non-specific ST changes, troponin pending",
        recommendation="Serial troponins, cardiology consult if positive"
    ))