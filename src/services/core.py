import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import (
    PatientCreate, PatientUpdate, TriageUpdate,
    BedCreate, BedUpdate,
    MedicationOrderCreate, MedicationOrderUpdate
)

_PATIENTS = "patients"
_BEDS = "beds"
_MEDICATION_ORDERS = "medication_orders"

_mrn_counter = 0
_med_counter = 0


def _next_mrn(store: dict[str, Any]) -> str:
    global _mrn_counter
    _mrn_counter += 1
    return f"MRN-{_mrn_counter:06d}"


def _next_med_number(store: dict[str, Any]) -> str:
    global _med_counter
    _med_counter += 1
    return f"MED-{_med_counter:06d}"


def _get_patient_name(store: dict[str, Any], patient_id: str) -> Optional[str]:
    patient = store[_PATIENTS].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}"
    return None


def _get_bed_number(store: dict[str, Any], bed_id: str) -> Optional[str]:
    bed = store[_BEDS].get(bed_id)
    if bed:
        return bed["bed_number"]
    return None


# Patient Functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "mrn": _next_mrn(store),
        **data.model_dump(),
        "triage_notes": None,
        "status": "waiting",
        "bed_id": None,
        "bed_number": None,
        "arrival_time": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_PATIENTS][record_id] = record
    return record


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    patient = store[_PATIENTS].get(patient_id)
    if patient:
        patient = patient.copy()
        if patient.get("bed_id"):
            patient["bed_number"] = _get_bed_number(store, patient["bed_id"])
    return patient


def list_patients(
    store: dict[str, Any],
    search: str = None,
    triage_level: int = None,
    status: str = None,
    sort_by: str = "arrival_time",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_PATIENTS].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("mrn", "").lower()]

    if triage_level is not None:
        items = [i for i in items if i.get("triage_level") == triage_level]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: f"{i.get('first_name', '')} {i.get('last_name', '')}".lower(), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    for item in paginated:
        if item.get("bed_id"):
            item["bed_number"] = _get_bed_number(store, item["bed_id"])

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store[_PATIENTS].get(patient_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    if record.get("bed_id"):
        record["bed_number"] = _get_bed_number(store, record["bed_id"])
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    if patient_id not in store[_PATIENTS]:
        return False

    patient = store[_PATIENTS][patient_id]
    if patient.get("bed_id"):
        bed = store[_BEDS].get(patient["bed_id"])
        if bed:
            bed["patient_id"] = None
            bed["patient_name"] = None
            bed["patient_triage_level"] = None
            bed["assigned_at"] = None
            bed["status"] = "cleaning"
            bed["updated_at"] = datetime.utcnow()

    med_orders_to_cancel = [
        order_id for order_id, order in store[_MEDICATION_ORDERS].items()
        if order.get("patient_id") == patient_id
    ]
    for order_id in med_orders_to_cancel:
        del store[_MEDICATION_ORDERS][order_id]

    del store[_PATIENTS][patient_id]
    return True


def update_triage(store: dict[str, Any], patient_id: str, data: TriageUpdate) -> Optional[dict]:
    record = store[_PATIENTS].get(patient_id)
    if not record:
        return None
    record["triage_level"] = data.triage_level
    if data.triage_notes is not None:
        record["triage_notes"] = data.triage_notes
    record["updated_at"] = datetime.utcnow()
    if record.get("bed_id"):
        record["bed_number"] = _get_bed_number(store, record["bed_id"])
    return record


# Bed Functions
def create_bed(store: dict[str, Any], data: BedCreate) -> dict:
    for bed in store[_BEDS].values():
        if bed["bed_number"] == data.bed_number:
            return {"error": "Bed number already exists"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "available",
        "patient_id": None,
        "patient_name": None,
        "patient_triage_level": None,
        "assigned_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_BEDS][record_id] = record
    return record


def get_bed(store: dict[str, Any], bed_id: str) -> Optional[dict]:
    bed = store[_BEDS].get(bed_id)
    if bed:
        bed = bed.copy()
        if bed.get("patient_id"):
            patient = store[_PATIENTS].get(bed["patient_id"])
            if patient:
                bed["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
                bed["patient_triage_level"] = patient.get("triage_level")
    return bed


def list_beds(
    store: dict[str, Any],
    status: str = None,
    zone: str = None,
    page: int = 1,
    page_size: int = 50
) -> dict:
    items = list(store[_BEDS].values())

    if status:
        items = [i for i in items if i.get("status") == status]

    if zone:
        items = [i for i in items if i.get("zone") == zone]

    items.sort(key=lambda i: i.get("bed_number", ""))

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    for item in paginated:
        if item.get("patient_id"):
            patient = store[_PATIENTS].get(item["patient_id"])
            if patient:
                item["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
                item["patient_triage_level"] = patient.get("triage_level")

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_bed(store: dict[str, Any], bed_id: str, data: BedUpdate) -> Optional[dict]:
    record = store[_BEDS].get(bed_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_bed(store: dict[str, Any], bed_id: str) -> str:
    if bed_id not in store[_BEDS]:
        return "not_found"
    bed = store[_BEDS][bed_id]
    if bed.get("status") == "occupied":
        return "occupied"
    del store[_BEDS][bed_id]
    return "deleted"


def assign_bed(store: dict[str, Any], bed_id: str, patient_id: str) -> dict:
    bed = store[_BEDS].get(bed_id)
    if not bed:
        return {"error": "bed_not_found"}

    patient = store[_PATIENTS].get(patient_id)
    if not patient:
        return {"error": "patient_not_found"}

    if bed.get("status") != "available":
        return {"error": "Bed is not available"}

    if patient.get("bed_id"):
        return {"error": "Patient already has a bed assigned"}

    now = datetime.utcnow()

    bed["patient_id"] = patient_id
    bed["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    bed["patient_triage_level"] = patient.get("triage_level")
    bed["status"] = "occupied"
    bed["assigned_at"] = now
    bed["updated_at"] = now

    patient["bed_id"] = bed_id
    patient["status"] = "in_treatment"
    patient["updated_at"] = now

    return bed


def release_bed(store: dict[str, Any], bed_id: str) -> dict:
    bed = store[_BEDS].get(bed_id)
    if not bed:
        return {"error": "bed_not_found"}

    if bed.get("status") != "occupied":
        return {"error": "Bed is not occupied"}

    now = datetime.utcnow()

    if bed.get("patient_id"):
        patient = store[_PATIENTS].get(bed["patient_id"])
        if patient:
            patient["bed_id"] = None
            patient["updated_at"] = now

    bed["patient_id"] = None
    bed["patient_name"] = None
    bed["patient_triage_level"] = None
    bed["assigned_at"] = None
    bed["status"] = "cleaning"
    bed["updated_at"] = now

    return bed


# Medication Order Functions
def create_medication_order(store: dict[str, Any], data: MedicationOrderCreate) -> dict:
    patient = store[_PATIENTS].get(data.patient_id)
    if not patient:
        return {"error": "patient_not_found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "order_number": _next_med_number(store),
        **data.model_dump(),
        "patient_name": f"{patient['first_name']} {patient['last_name']}",
        "status": "pending",
        "administered_by": None,
        "administered_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_MEDICATION_ORDERS][record_id] = record
    return record


def get_medication_order(store: dict[str, Any], medication_id: str) -> Optional[dict]:
    order = store[_MEDICATION_ORDERS].get(medication_id)
    if order:
        order = order.copy()
        patient = store[_PATIENTS].get(order.get("patient_id"))
        if patient:
            order["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    return order


def list_medications(
    store: dict[str, Any],
    patient_id: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_MEDICATION_ORDERS].values())

    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    for item in paginated:
        patient = store[_PATIENTS].get(item.get("patient_id"))
        if patient:
            item["patient_name"] = f"{patient['first_name']} {patient['last_name']}"

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_medication_order(store: dict[str, Any], medication_id: str, data: MedicationOrderUpdate) -> Optional[dict]:
    record = store[_MEDICATION_ORDERS].get(medication_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_medication_order(store: dict[str, Any], medication_id: str) -> bool:
    if medication_id not in store[_MEDICATION_ORDERS]:
        return False
    store[_MEDICATION_ORDERS][medication_id]["status"] = "cancelled"
    store[_MEDICATION_ORDERS][medication_id]["updated_at"] = datetime.utcnow()
    return True


def administer_medication(
    store: dict[str, Any],
    medication_id: str,
    administered_by: str,
    notes: Optional[str] = None
) -> dict:
    order = store[_MEDICATION_ORDERS].get(medication_id)
    if not order:
        return {"error": "order_not_found"}

    if order.get("status") not in ["pending", "dispensed"]:
        return {"error": "Order must be pending or dispensed to administer"}

    now = datetime.utcnow()
    order["administered_by"] = administered_by
    order["administered_at"] = now
    order["status"] = "administered"
    if notes:
        order["notes"] = notes
    order["updated_at"] = now

    return order


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    patients = list(store[_PATIENTS].values())
    beds = list(store[_BEDS].values())
    medications = list(store[_MEDICATION_ORDERS].values())

    total_patients = len(patients)
    patients_waiting = sum(1 for p in patients if p.get("status") == "waiting")
    patients_in_treatment = sum(1 for p in patients if p.get("status") == "in_treatment")

    beds_total = len(beds)
    beds_available = sum(1 for b in beds if b.get("status") == "available")
    beds_occupied = sum(1 for b in beds if b.get("status") == "occupied")

    pending_medications = sum(1 for m in medications if m.get("status") == "pending")

    critical_patients = sum(1 for p in patients if p.get("triage_level") in [1, 2])

    now = datetime.utcnow()
    waiting_patients = [p for p in patients if p.get("status") == "waiting"]
    if waiting_patients:
        total_wait_seconds = sum(
            (now - p.get("arrival_time")).total_seconds()
            for p in waiting_patients
            if p.get("arrival_time")
        )
        average_wait_time_minutes = int(total_wait_seconds / len(waiting_patients) / 60)
    else:
        average_wait_time_minutes = 0

    return {
        "total_patients": total_patients,
        "patients_waiting": patients_waiting,
        "patients_in_treatment": patients_in_treatment,
        "beds_available": beds_available,
        "beds_total": beds_total,
        "beds_occupied": beds_occupied,
        "pending_medications": pending_medications,
        "critical_patients": critical_patients,
        "average_wait_time_minutes": average_wait_time_minutes
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store

    store = get_store()
    if store[_PATIENTS]:
        return

    global _mrn_counter, _med_counter
    _mrn_counter = 0
    _med_counter = 0

    bed1 = create_bed(store, BedCreate(
        bed_number="T-01",
        zone="trauma",
        has_monitoring=True,
        has_oxygen=True
    ))

    bed2 = create_bed(store, BedCreate(
        bed_number="G-01",
        zone="general",
        has_monitoring=False,
        has_oxygen=True
    ))

    bed3 = create_bed(store, BedCreate(
        bed_number="G-02",
        zone="general",
        has_monitoring=True,
        has_oxygen=True
    ))

    bed4 = create_bed(store, BedCreate(
        bed_number="P-01",
        zone="pediatric",
        has_monitoring=True,
        has_oxygen=True
    ))

    bed5 = create_bed(store, BedCreate(
        bed_number="I-01",
        zone="isolation",
        has_monitoring=True,
        has_oxygen=True
    ))

    patient1 = create_patient(store, PatientCreate(
        first_name="John",
        last_name="Smith",
        date_of_birth=date(1985, 3, 15),
        gender="male",
        phone="555-0101",
        chief_complaint="Chest pain radiating to left arm",
        allergies="Penicillin",
        triage_level=2,
        vital_heart_rate=110,
        vital_blood_pressure="150/95",
        vital_temperature=98.6,
        vital_oxygen_saturation=94
    ))

    patient2 = create_patient(store, PatientCreate(
        first_name="Maria",
        last_name="Garcia",
        date_of_birth=date(1992, 7, 22),
        gender="female",
        phone="555-0102",
        chief_complaint="Severe abdominal pain",
        allergies=None,
        triage_level=3,
        vital_heart_rate=88,
        vital_blood_pressure="120/80",
        vital_temperature=99.2,
        vital_oxygen_saturation=98
    ))

    patient3 = create_patient(store, PatientCreate(
        first_name="Robert",
        last_name="Johnson",
        date_of_birth=date(1958, 11, 8),
        gender="male",
        phone="555-0103",
        chief_complaint="Difficulty breathing, history of COPD",
        allergies="Sulfa drugs, Aspirin",
        triage_level=1,
        vital_heart_rate=125,
        vital_blood_pressure="140/90",
        vital_temperature=100.4,
        vital_oxygen_saturation=88
    ))

    patient4 = create_patient(store, PatientCreate(
        first_name="Emily",
        last_name="Davis",
        date_of_birth=date(2015, 4, 30),
        gender="female",
        phone="555-0104",
        chief_complaint="High fever and ear pain",
        allergies=None,
        triage_level=4,
        vital_heart_rate=105,
        vital_blood_pressure="100/65",
        vital_temperature=102.5,
        vital_oxygen_saturation=99
    ))

    patient5 = create_patient(store, PatientCreate(
        first_name="Michael",
        last_name="Brown",
        date_of_birth=date(1975, 9, 12),
        gender="male",
        phone="555-0105",
        chief_complaint="Laceration on right forearm from kitchen accident",
        allergies="Latex",
        triage_level=5,
        vital_heart_rate=72,
        vital_blood_pressure="118/76",
        vital_temperature=98.2,
        vital_oxygen_saturation=99
    ))

    assign_bed(store, bed1["id"], patient3["id"])
    assign_bed(store, bed2["id"], patient1["id"])
    assign_bed(store, bed4["id"], patient4["id"])

    create_medication_order(store, MedicationOrderCreate(
        patient_id=patient3["id"],
        medication_name="Albuterol",
        dosage="2.5mg",
        route="inhalation",
        frequency="Every 4 hours",
        ordered_by="Dr. Williams",
        notes="Nebulizer treatment"
    ))

    create_medication_order(store, MedicationOrderCreate(
        patient_id=patient3["id"],
        medication_name="Prednisone",
        dosage="40mg",
        route="oral",
        frequency="Once daily",
        ordered_by="Dr. Williams",
        notes="COPD exacerbation"
    ))

    create_medication_order(store, MedicationOrderCreate(
        patient_id=patient1["id"],
        medication_name="Aspirin",
        dosage="325mg",
        route="oral",
        frequency="Once",
        ordered_by="Dr. Thompson",
        notes="Chest pain protocol"
    ))

    create_medication_order(store, MedicationOrderCreate(
        patient_id=patient1["id"],
        medication_name="Nitroglycerin",
        dosage="0.4mg",
        route="sublingual",
        frequency="Every 5 minutes x3 PRN",
        ordered_by="Dr. Thompson",
        notes="For chest pain relief"
    ))

    create_medication_order(store, MedicationOrderCreate(
        patient_id=patient4["id"],
        medication_name="Ibuprofen",
        dosage="200mg",
        route="oral",
        frequency="Every 6 hours",
        ordered_by="Dr. Chen",
        notes="For fever and pain, weight-based dose"
    ))