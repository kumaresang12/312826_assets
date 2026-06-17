import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import (
    PatientCreate, PatientUpdate,
    TriageAssessmentCreate,
    BedCreate, BedUpdate,
    MedicationOrderCreate, MedicationOrderUpdate, AdministerMedicationRequest
)

_PATIENTS = "patients"
_TRIAGE = "triage_assessments"
_BEDS = "beds"
_MEDICATIONS = "medication_orders"

_mrn_counter = 0


def _next_mrn() -> str:
    global _mrn_counter
    _mrn_counter += 1
    return f"ER-{_mrn_counter:06d}"


# Patient Functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "mrn": _next_mrn(),
        **data.model_dump(),
        "status": "waiting",
        "triage_level": None,
        "assigned_bed_id": None,
        "assigned_bed_number": None,
        "arrival_time": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_PATIENTS][record_id] = record
    return record


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    patient = store[_PATIENTS].get(patient_id)
    if patient:
        patient = _enrich_patient(store, patient)
    return patient


def _enrich_patient(store: dict[str, Any], patient: dict) -> dict:
    if patient.get("assigned_bed_id"):
        bed = store[_BEDS].get(patient["assigned_bed_id"])
        if bed:
            patient["assigned_bed_number"] = bed.get("bed_number")
        else:
            patient["assigned_bed_number"] = None
    else:
        patient["assigned_bed_number"] = None
    return patient


def get_patients(store: dict[str, Any], search: str = None, triage_level: int = None,
                 status: str = None, sort_by: str = "arrival_time", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PATIENTS].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("mrn", "").lower()
        )]

    if triage_level is not None:
        items = [i for i in items if i.get("triage_level") == triage_level]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    enriched = [_enrich_patient(store, p.copy()) for p in paginated]

    return {
        "items": enriched,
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
    return _enrich_patient(store, record)


def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    record = store[_PATIENTS].get(patient_id)
    if not record:
        return False
    
    record["status"] = "discharged"
    record["updated_at"] = datetime.utcnow()
    
    if record.get("assigned_bed_id"):
        bed = store[_BEDS].get(record["assigned_bed_id"])
        if bed:
            bed["status"] = "cleaning"
            bed["current_patient_id"] = None
            bed["current_patient_name"] = None
            bed["occupied_since"] = None
            bed["updated_at"] = datetime.utcnow()
        record["assigned_bed_id"] = None
        record["assigned_bed_number"] = None
    
    return True


# Triage Functions
def perform_triage(store: dict[str, Any], patient_id: str, data: TriageAssessmentCreate) -> Optional[dict]:
    patient = store[_PATIENTS].get(patient_id)
    if not patient:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "patient_id": patient_id,
        **data.model_dump(),
        "assessed_by": None,
        "created_at": now,
    }
    store[_TRIAGE][record_id] = record

    patient["triage_level"] = data.esi_level
    patient["updated_at"] = now

    return record


# Bed Functions
def create_bed(store: dict[str, Any], data: BedCreate) -> Optional[dict]:
    for bed in store[_BEDS].values():
        if bed.get("bed_number") == data.bed_number:
            return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "available",
        "current_patient_id": None,
        "current_patient_name": None,
        "occupied_since": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_BEDS][record_id] = record
    return record


def get_bed(store: dict[str, Any], bed_id: str) -> Optional[dict]:
    bed = store[_BEDS].get(bed_id)
    if bed:
        bed = _enrich_bed(store, bed)
    return bed


def _enrich_bed(store: dict[str, Any], bed: dict) -> dict:
    if bed.get("current_patient_id"):
        patient = store[_PATIENTS].get(bed["current_patient_id"])
        if patient:
            bed["current_patient_name"] = f"{patient.get('first_name', '')} {patient.get('last_name', '')}"
        else:
            bed["current_patient_name"] = None
    else:
        bed["current_patient_name"] = None
    return bed


def get_beds(store: dict[str, Any], status: str = None, zone: str = None,
             page: int = 1, page_size: int = 50) -> dict:
    items = list(store[_BEDS].values())

    if status:
        items = [i for i in items if i.get("status") == status]

    if zone:
        items = [i for i in items if i.get("zone") == zone]

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    enriched = [_enrich_bed(store, b.copy()) for b in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_bed(store: dict[str, Any], bed_id: str, data: BedUpdate) -> Optional[dict]:
    record = store[_BEDS].get(bed_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    
    if update_data.get("status") in ["cleaning", "maintenance"] and record.get("current_patient_id"):
        patient = store[_PATIENTS].get(record["current_patient_id"])
        if patient:
            patient["assigned_bed_id"] = None
            patient["assigned_bed_number"] = None
            patient["updated_at"] = datetime.utcnow()
        record["current_patient_id"] = None
        record["current_patient_name"] = None
        record["occupied_since"] = None

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_bed(store, record)


def delete_bed(store: dict[str, Any], bed_id: str) -> Optional[bool]:
    record = store[_BEDS].get(bed_id)
    if not record:
        return None
    if record.get("status") == "occupied" or record.get("current_patient_id"):
        return False
    del store[_BEDS][bed_id]
    return True


def assign_bed(store: dict[str, Any], bed_id: str, patient_id: str) -> Any:
    bed = store[_BEDS].get(bed_id)
    patient = store[_PATIENTS].get(patient_id)

    if not bed or not patient:
        return None

    if bed.get("status") != "available":
        return False

    if patient.get("assigned_bed_id"):
        return False

    now = datetime.utcnow()
    bed["status"] = "occupied"
    bed["current_patient_id"] = patient_id
    bed["current_patient_name"] = f"{patient.get('first_name', '')} {patient.get('last_name', '')}"
    bed["occupied_since"] = now
    bed["updated_at"] = now

    patient["assigned_bed_id"] = bed_id
    patient["assigned_bed_number"] = bed.get("bed_number")
    patient["status"] = "in_treatment"
    patient["updated_at"] = now

    return _enrich_bed(store, bed)


def release_bed(store: dict[str, Any], bed_id: str) -> Any:
    bed = store[_BEDS].get(bed_id)
    if not bed:
        return None

    if bed.get("status") != "occupied":
        return False

    now = datetime.utcnow()

    if bed.get("current_patient_id"):
        patient = store[_PATIENTS].get(bed["current_patient_id"])
        if patient:
            patient["assigned_bed_id"] = None
            patient["assigned_bed_number"] = None
            patient["updated_at"] = now

    bed["status"] = "cleaning"
    bed["current_patient_id"] = None
    bed["current_patient_name"] = None
    bed["occupied_since"] = None
    bed["updated_at"] = now

    return _enrich_bed(store, bed)


# Medication Functions
def create_medication_order(store: dict[str, Any], data: MedicationOrderCreate) -> Optional[dict]:
    patient = store[_PATIENTS].get(data.patient_id)
    if not patient:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "patient_name": f"{patient.get('first_name', '')} {patient.get('last_name', '')}",
        "status": "pending",
        "administered_by": None,
        "administered_at": None,
        "barcode_verified": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_MEDICATIONS][record_id] = record
    return record


def get_medication_order(store: dict[str, Any], medication_id: str) -> Optional[dict]:
    medication = store[_MEDICATIONS].get(medication_id)
    if medication:
        medication = _enrich_medication(store, medication)
    return medication


def _enrich_medication(store: dict[str, Any], medication: dict) -> dict:
    patient = store[_PATIENTS].get(medication.get("patient_id"))
    if patient:
        medication["patient_name"] = f"{patient.get('first_name', '')} {patient.get('last_name', '')}"
    else:
        medication["patient_name"] = None
    return medication


def get_medications(store: dict[str, Any], patient_id: str = None, status: str = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_MEDICATIONS].values())

    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    enriched = [_enrich_medication(store, m.copy()) for m in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_medication_order(store: dict[str, Any], medication_id: str, data: MedicationOrderUpdate) -> Any:
    record = store[_MEDICATIONS].get(medication_id)
    if not record:
        return None

    if record.get("status") in ["administered", "cancelled"]:
        return False

    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_medication(store, record)


def cancel_medication_order(store: dict[str, Any], medication_id: str) -> bool:
    record = store[_MEDICATIONS].get(medication_id)
    if not record:
        return False
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    return True


def administer_medication(store: dict[str, Any], medication_id: str, data: AdministerMedicationRequest) -> Any:
    record = store[_MEDICATIONS].get(medication_id)
    if not record:
        return None

    if record.get("status") not in ["pending", "verified"]:
        return False

    now = datetime.utcnow()
    record["status"] = "administered"
    record["administered_by"] = data.administered_by
    record["administered_at"] = now
    record["barcode_verified"] = data.barcode_verified
    record["updated_at"] = now

    return _enrich_medication(store, record)


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    patients = list(store[_PATIENTS].values())
    beds = list(store[_BEDS].values())
    medications = list(store[_MEDICATIONS].values())

    total_patients = len([p for p in patients if p.get("status") != "discharged"])
    patients_waiting = len([p for p in patients if p.get("status") == "waiting"])
    patients_in_treatment = len([p for p in patients if p.get("status") == "in_treatment"])

    beds_available = len([b for b in beds if b.get("status") == "available"])
    beds_occupied = len([b for b in beds if b.get("status") == "occupied"])
    beds_cleaning = len([b for b in beds if b.get("status") == "cleaning"])

    critical_patients = len([p for p in patients if p.get("triage_level") in [1, 2] and p.get("status") != "discharged"])
    pending_medications = len([m for m in medications if m.get("status") == "pending"])

    patients_by_triage = {
        "level_1": len([p for p in patients if p.get("triage_level") == 1 and p.get("status") != "discharged"]),
        "level_2": len([p for p in patients if p.get("triage_level") == 2 and p.get("status") != "discharged"]),
        "level_3": len([p for p in patients if p.get("triage_level") == 3 and p.get("status") != "discharged"]),
        "level_4": len([p for p in patients if p.get("triage_level") == 4 and p.get("status") != "discharged"]),
        "level_5": len([p for p in patients if p.get("triage_level") == 5 and p.get("status") != "discharged"]),
    }

    return {
        "total_patients": total_patients,
        "patients_waiting": patients_waiting,
        "patients_in_treatment": patients_in_treatment,
        "beds_available": beds_available,
        "beds_occupied": beds_occupied,
        "beds_cleaning": beds_cleaning,
        "critical_patients": critical_patients,
        "pending_medications": pending_medications,
        "patients_by_triage": patients_by_triage
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()

    if store[_PATIENTS]:
        return

    # Create beds first
    beds_data = [
        BedCreate(bed_number="T-01", zone="trauma", is_isolation=False),
        BedCreate(bed_number="T-02", zone="trauma", is_isolation=False),
        BedCreate(bed_number="C-01", zone="critical", is_isolation=False),
        BedCreate(bed_number="C-02", zone="critical", is_isolation=True),
        BedCreate(bed_number="G-01", zone="general", is_isolation=False),
        BedCreate(bed_number="G-02", zone="general", is_isolation=False),
        BedCreate(bed_number="G-03", zone="general", is_isolation=False),
        BedCreate(bed_number="P-01", zone="pediatric", is_isolation=False),
        BedCreate(bed_number="I-01", zone="isolation", is_isolation=True),
    ]

    bed_ids = []
    for bed_data in beds_data:
        bed = create_bed(store, bed_data)
        if bed:
            bed_ids.append(bed["id"])

    # Create patients
    patients_data = [
        PatientCreate(
            first_name="John",
            last_name="Smith",
            date_of_birth=date(1975, 3, 15),
            gender="male",
            chief_complaint="Severe chest pain radiating to left arm",
            allergies="Penicillin",
            emergency_contact_name="Jane Smith",
            emergency_contact_phone="555-0101"
        ),
        PatientCreate(
            first_name="Maria",
            last_name="Garcia",
            date_of_birth=date(1990, 7, 22),
            gender="female",
            chief_complaint="High fever and difficulty breathing",
            allergies="None known",
            emergency_contact_name="Carlos Garcia",
            emergency_contact_phone="555-0102"
        ),
        PatientCreate(
            first_name="Robert",
            last_name="Johnson",
            date_of_birth=date(1982, 11, 8),
            gender="male",
            chief_complaint="Laceration on right forearm from accident",
            allergies="Sulfa drugs",
            emergency_contact_name="Emily Johnson",
            emergency_contact_phone="555-0103"
        ),
        PatientCreate(
            first_name="Sarah",
            last_name="Williams",
            date_of_birth=date(2015, 5, 30),
            gender="female",
            chief_complaint="Persistent abdominal pain and vomiting",
            allergies="None known",
            emergency_contact_name="Michael Williams",
            emergency_contact_phone="555-0104"
        ),
        PatientCreate(
            first_name="David",
            last_name="Brown",
            date_of_birth=date(1960, 9, 12),
            gender="male",
            chief_complaint="Dizziness and confusion",
            allergies="Aspirin, Ibuprofen",
            emergency_contact_name="Linda Brown",
            emergency_contact_phone="555-0105"
        ),
    ]

    patient_ids = []
    for patient_data in patients_data:
        patient = create_patient(store, patient_data)
        patient_ids.append(patient["id"])

    # Perform triage for some patients
    triage_data = [
        (patient_ids[0], TriageAssessmentCreate(
            esi_level=2,
            blood_pressure_systolic=160,
            blood_pressure_diastolic=95,
            heart_rate=110,
            respiratory_rate=22,
            temperature=37.2,
            oxygen_saturation=94,
            pain_level=8,
            notes="Possible MI, needs immediate cardiac workup"
        )),
        (patient_ids[1], TriageAssessmentCreate(
            esi_level=2,
            blood_pressure_systolic=130,
            blood_pressure_diastolic=85,
            heart_rate=105,
            respiratory_rate=28,
            temperature=39.5,
            oxygen_saturation=91,
            pain_level=6,
            notes="Suspected pneumonia, chest X-ray ordered"
        )),
        (patient_ids[2], TriageAssessmentCreate(
            esi_level=4,
            blood_pressure_systolic=125,
            blood_pressure_diastolic=78,
            heart_rate=82,
            respiratory_rate=16,
            temperature=36.8,
            oxygen_saturation=98,
            pain_level=5,
            notes="5cm laceration, requires cleaning and sutures"
        )),
        (patient_ids[3], TriageAssessmentCreate(
            esi_level=3,
            blood_pressure_systolic=105,
            blood_pressure_diastolic=68,
            heart_rate=95,
            respiratory_rate=18,
            temperature=37.8,
            oxygen_saturation=97,
            pain_level=7,
            notes="Pediatric patient, possible appendicitis"
        )),
    ]

    for patient_id, triage in triage_data:
        perform_triage(store, patient_id, triage)

    # Assign some patients to beds
    assign_bed(store, bed_ids[0], patient_ids[0])
    assign_bed(store, bed_ids[2], patient_ids[1])
    assign_bed(store, bed_ids[4], patient_ids[2])

    # Create medication orders
    medications_data = [
        MedicationOrderCreate(
            patient_id=patient_ids[0],
            medication_name="Aspirin",
            dosage="325mg",
            route="oral",
            frequency="Once",
            instructions="Chew tablet immediately",
            ordered_by="Dr. Anderson"
        ),
        MedicationOrderCreate(
            patient_id=patient_ids[0],
            medication_name="Nitroglycerin",
            dosage="0.4mg",
            route="sublingual",
            frequency="Every 5 minutes x3",
            instructions="Sublingual, may repeat every 5 min up to 3 doses",
            ordered_by="Dr. Anderson"
        ),
        MedicationOrderCreate(
            patient_id=patient_ids[1],
            medication_name="Azithromycin",
            dosage="500mg",
            route="iv",
            frequency="Once daily",
            instructions="Infuse over 1 hour",
            ordered_by="Dr. Martinez"
        ),
        MedicationOrderCreate(
            patient_id=patient_ids[2],
            medication_name="Lidocaine 1%",
            dosage="10ml",
            route="subcutaneous",
            frequency="Once",
            instructions="Local infiltration before suturing",
            ordered_by="Dr. Chen"
        ),
        MedicationOrderCreate(
            patient_id=patient_ids[3],
            medication_name="Ondansetron",
            dosage="4mg",
            route="iv",
            frequency="Every 6 hours PRN",
            instructions="For nausea and vomiting",
            ordered_by="Dr. Patel"
        ),
    ]

    for med_data in medications_data:
        create_medication_order(store, med_data)