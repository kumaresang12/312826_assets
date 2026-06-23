import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    PatientCreate, PatientUpdate,
    AllergyCreate,
    EncounterCreate, EncounterUpdate,
    VitalSignsCreate,
    MedicationOrderCreate, MedicationOrderUpdate, MedicationVerification
)


# Collection keys
PATIENTS = "patients"
ALLERGIES = "allergies"
ENCOUNTERS = "encounters"
VITAL_SIGNS = "vital_signs"
MEDICATION_ORDERS = "medication_orders"


def _generate_mrn(store: dict[str, Any]) -> str:
    count = len(store[PATIENTS]) + 1
    return f"MRN-{count:06d}"


def _get_patient_name(store: dict[str, Any], patient_id: str) -> str:
    patient = store[PATIENTS].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}"
    return ""


def _get_patient_mrn(store: dict[str, Any], patient_id: str) -> str:
    patient = store[PATIENTS].get(patient_id)
    if patient:
        return patient["mrn"]
    return ""


def _check_allergy_alert(store: dict[str, Any], patient_id: str, medication_name: str) -> tuple[bool, Optional[str]]:
    allergies = [a for a in store[ALLERGIES].values() if a["patient_id"] == patient_id]
    matching_allergens = []
    med_lower = medication_name.lower()
    for allergy in allergies:
        allergen_lower = allergy["allergen"].lower()
        if allergen_lower in med_lower or med_lower in allergen_lower:
            severity = allergy["severity"]
            matching_allergens.append(f"{allergy['allergen']} ({severity})")
    if matching_allergens:
        message = f"ALERT: Patient has allergies to: {', '.join(matching_allergens)}"
        return True, message
    return False, None


# Patient CRUD
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "mrn": _generate_mrn(store),
        **data.model_dump(),
        "status": "ACTIVE",
        "created_at": now,
        "updated_at": now,
    }
    store[PATIENTS][record_id] = record
    return record


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[PATIENTS].get(patient_id)


def get_patients(store: dict[str, Any], search: str = None, status: str = None,
                 sort_by: str = "last_name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PATIENTS].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("mrn", "").lower()]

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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store[PATIENTS].get(patient_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "mrn":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    if patient_id not in store[PATIENTS]:
        return False
    encounters = [e for e in store[ENCOUNTERS].values() if e["patient_id"] == patient_id]
    if encounters:
        store[PATIENTS][patient_id]["status"] = "INACTIVE"
        store[PATIENTS][patient_id]["updated_at"] = datetime.utcnow()
    else:
        del store[PATIENTS][patient_id]
    return True


# Allergy CRUD
def create_allergy(store: dict[str, Any], patient_id: str, data: AllergyCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "patient_id": patient_id,
        **data.model_dump(),
        "created_at": now,
    }
    store[ALLERGIES][record_id] = record
    return record


def get_patient_allergies(store: dict[str, Any], patient_id: str) -> dict:
    items = [a for a in store[ALLERGIES].values() if a["patient_id"] == patient_id]
    return {"items": items}


def delete_allergy(store: dict[str, Any], allergy_id: str) -> bool:
    if allergy_id not in store[ALLERGIES]:
        return False
    del store[ALLERGIES][allergy_id]
    return True


# Encounter CRUD
def create_encounter(store: dict[str, Any], data: EncounterCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "SCHEDULED",
        "discharge_date": None,
        "discharge_disposition": None,
        "clinical_notes": None,
        "patient_name": _get_patient_name(store, data.patient_id),
        "patient_mrn": _get_patient_mrn(store, data.patient_id),
        "created_at": now,
        "updated_at": now,
    }
    store[ENCOUNTERS][record_id] = record
    return record


def get_encounter(store: dict[str, Any], encounter_id: str) -> Optional[dict]:
    encounter = store[ENCOUNTERS].get(encounter_id)
    if encounter:
        encounter["patient_name"] = _get_patient_name(store, encounter["patient_id"])
        encounter["patient_mrn"] = _get_patient_mrn(store, encounter["patient_id"])
    return encounter


def get_encounters(store: dict[str, Any], patient_id: str = None, status: str = None,
                   encounter_type: str = None, sort_by: str = "encounter_date",
                   order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ENCOUNTERS].values())

    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    if encounter_type:
        items = [i for i in items if i.get("encounter_type") == encounter_type]

    for item in items:
        item["patient_name"] = _get_patient_name(store, item["patient_id"])
        item["patient_mrn"] = _get_patient_mrn(store, item["patient_id"])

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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_encounter(store: dict[str, Any], encounter_id: str, data: EncounterUpdate) -> Optional[dict]:
    record = store[ENCOUNTERS].get(encounter_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "patient_id":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    record["patient_mrn"] = _get_patient_mrn(store, record["patient_id"])
    return record


def delete_encounter(store: dict[str, Any], encounter_id: str) -> bool:
    encounter = store[ENCOUNTERS].get(encounter_id)
    if not encounter:
        return False
    if encounter["status"] not in ["SCHEDULED", "CANCELLED"]:
        return False
    vital_signs = [v for v in store[VITAL_SIGNS].values() if v["encounter_id"] == encounter_id]
    medication_orders = [m for m in store[MEDICATION_ORDERS].values() if m["encounter_id"] == encounter_id]
    if vital_signs or medication_orders:
        return False
    del store[ENCOUNTERS][encounter_id]
    return True


# Vital Signs CRUD
def create_vital_signs(store: dict[str, Any], encounter_id: str, data: VitalSignsCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    data_dict = data.model_dump()
    bmi = None
    if data_dict.get("weight_kg") and data_dict.get("height_cm"):
        height_m = data_dict["height_cm"] / 100
        bmi = round(data_dict["weight_kg"] / (height_m ** 2), 2)
    record = {
        "id": record_id,
        "encounter_id": encounter_id,
        **data_dict,
        "bmi": bmi,
        "recorded_at": now,
    }
    store[VITAL_SIGNS][record_id] = record
    return record


def get_encounter_vital_signs(store: dict[str, Any], encounter_id: str) -> dict:
    items = [v for v in store[VITAL_SIGNS].values() if v["encounter_id"] == encounter_id]
    items.sort(key=lambda i: i.get("recorded_at") or "", reverse=True)
    return {"items": items}


# Medication Order CRUD
def create_medication_order(store: dict[str, Any], data: MedicationOrderCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    has_alert, alert_message = _check_allergy_alert(store, data.patient_id, data.medication_name)
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "PENDING",
        "verified_by": None,
        "verified_at": None,
        "has_allergy_alert": has_alert,
        "allergy_alert_message": alert_message,
        "patient_name": _get_patient_name(store, data.patient_id),
        "created_at": now,
        "updated_at": now,
    }
    store[MEDICATION_ORDERS][record_id] = record
    return record


def get_medication_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    order = store[MEDICATION_ORDERS].get(order_id)
    if order:
        order["patient_name"] = _get_patient_name(store, order["patient_id"])
    return order


def get_medication_orders(store: dict[str, Any], patient_id: str = None, encounter_id: str = None,
                          status: str = None, sort_by: str = "order_date",
                          order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[MEDICATION_ORDERS].values())

    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]

    if encounter_id:
        items = [i for i in items if i.get("encounter_id") == encounter_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    for item in items:
        item["patient_name"] = _get_patient_name(store, item["patient_id"])

    reverse = (order == "desc")
    if sort_by == "order_date":
        sort_by = "created_at"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_medication_order(store: dict[str, Any], order_id: str, data: MedicationOrderUpdate) -> Optional[dict]:
    record = store[MEDICATION_ORDERS].get(order_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["patient_id", "encounter_id"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    return record


def delete_medication_order(store: dict[str, Any], order_id: str) -> bool:
    order = store[MEDICATION_ORDERS].get(order_id)
    if not order:
        return False
    if order["status"] != "PENDING":
        return False
    del store[MEDICATION_ORDERS][order_id]
    return True


def verify_medication_order(store: dict[str, Any], order_id: str, data: MedicationVerification) -> Optional[dict]:
    record = store[MEDICATION_ORDERS].get(order_id)
    if not record:
        return None
    now = datetime.utcnow()
    if data.verification_action == "APPROVE":
        record["status"] = "VERIFIED"
    else:
        record["status"] = "CANCELLED"
    record["verified_by"] = data.verified_by
    record["verified_at"] = now
    record["updated_at"] = now
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    return record


# Dashboard
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    patients = list(store[PATIENTS].values())
    encounters = list(store[ENCOUNTERS].values())
    medication_orders = list(store[MEDICATION_ORDERS].values())

    total_patients = len(patients)
    active_encounters = len([e for e in encounters if e.get("status") in ["SCHEDULED", "IN_PROGRESS"]])
    pending_medication_orders = len([m for m in medication_orders if m.get("status") == "PENDING"])

    today = date.today()
    completed_today = len([e for e in encounters
                          if e.get("status") == "COMPLETED" and
                          e.get("updated_at") and e["updated_at"].date() == today])

    recent = sorted(encounters, key=lambda e: e.get("encounter_date") or "", reverse=True)[:5]
    for enc in recent:
        enc["patient_name"] = _get_patient_name(store, enc["patient_id"])
        enc["patient_mrn"] = _get_patient_mrn(store, enc["patient_id"])

    return {
        "total_patients": total_patients,
        "active_encounters": active_encounters,
        "pending_medication_orders": pending_medication_orders,
        "completed_encounters_today": completed_today,
        "recent_encounters": recent
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()

    if store[PATIENTS]:
        return

    # Create patients
    p1_data = PatientCreate(
        first_name="John",
        last_name="Smith",
        date_of_birth=date(1985, 3, 15),
        gender="MALE",
        phone="555-123-4567",
        email="john.smith@email.com",
        address="123 Main St, Springfield, IL 62701",
        insurance_provider="Blue Cross Blue Shield",
        insurance_policy_number="BCBS-123456"
    )
    p1 = create_patient(store, p1_data)

    p2_data = PatientCreate(
        first_name="Sarah",
        last_name="Johnson",
        date_of_birth=date(1972, 8, 22),
        gender="FEMALE",
        phone="555-234-5678",
        email="sarah.johnson@email.com",
        address="456 Oak Ave, Chicago, IL 60601",
        insurance_provider="Aetna",
        insurance_policy_number="AET-789012"
    )
    p2 = create_patient(store, p2_data)

    p3_data = PatientCreate(
        first_name="Michael",
        last_name="Williams",
        date_of_birth=date(1990, 11, 5),
        gender="MALE",
        phone="555-345-6789",
        email="michael.w@email.com",
        address="789 Elm Dr, Naperville, IL 60540",
        insurance_provider="United Healthcare",
        insurance_policy_number="UHC-345678"
    )
    p3 = create_patient(store, p3_data)

    p4_data = PatientCreate(
        first_name="Emily",
        last_name="Davis",
        date_of_birth=date(1968, 2, 28),
        gender="FEMALE",
        phone="555-456-7890",
        email="emily.davis@email.com",
        address="321 Pine St, Evanston, IL 60201",
        insurance_provider="Cigna",
        insurance_policy_number="CIG-901234"
    )
    p4 = create_patient(store, p4_data)

    # Create allergies
    a1_data = AllergyCreate(
        allergen="Penicillin",
        reaction_type="ALLERGY",
        severity="SEVERE",
        reaction_description="Anaphylaxis, difficulty breathing",
        onset_date=date(2010, 5, 1)
    )
    create_allergy(store, p1["id"], a1_data)

    a2_data = AllergyCreate(
        allergen="Sulfa drugs",
        reaction_type="ALLERGY",
        severity="MODERATE",
        reaction_description="Skin rash and hives",
        onset_date=date(2015, 8, 15)
    )
    create_allergy(store, p1["id"], a2_data)

    a3_data = AllergyCreate(
        allergen="Latex",
        reaction_type="ALLERGY",
        severity="MILD",
        reaction_description="Skin irritation",
        onset_date=date(2018, 3, 20)
    )
    create_allergy(store, p2["id"], a3_data)

    a4_data = AllergyCreate(
        allergen="Aspirin",
        reaction_type="INTOLERANCE",
        severity="MODERATE",
        reaction_description="GI upset and nausea"
    )
    create_allergy(store, p3["id"], a4_data)

    # Create encounters
    now = datetime.utcnow()

    e1_data = EncounterCreate(
        patient_id=p1["id"],
        encounter_type="OUTPATIENT",
        encounter_date=now - timedelta(days=2),
        chief_complaint="Annual physical examination",
        attending_physician="Dr. Robert Chen",
        department="Primary Care"
    )
    e1 = create_encounter(store, e1_data)
    store[ENCOUNTERS][e1["id"]]["status"] = "COMPLETED"

    e2_data = EncounterCreate(
        patient_id=p2["id"],
        encounter_type="EMERGENCY",
        encounter_date=now - timedelta(hours=6),
        chief_complaint="Chest pain and shortness of breath",
        attending_physician="Dr. Maria Santos",
        department="Emergency Department"
    )
    e2 = create_encounter(store, e2_data)
    store[ENCOUNTERS][e2["id"]]["status"] = "IN_PROGRESS"

    e3_data = EncounterCreate(
        patient_id=p3["id"],
        encounter_type="INPATIENT",
        encounter_date=now - timedelta(days=1),
        chief_complaint="Scheduled knee replacement surgery",
        attending_physician="Dr. James Wilson",
        department="Orthopedics"
    )
    e3 = create_encounter(store, e3_data)
    store[ENCOUNTERS][e3["id"]]["status"] = "IN_PROGRESS"

    e4_data = EncounterCreate(
        patient_id=p4["id"],
        encounter_type="TELEHEALTH",
        encounter_date=now + timedelta(days=1),
        chief_complaint="Follow-up for diabetes management",
        attending_physician="Dr. Lisa Park",
        department="Endocrinology"
    )
    e4 = create_encounter(store, e4_data)

    e5_data = EncounterCreate(
        patient_id=p1["id"],
        encounter_type="OUTPATIENT",
        encounter_date=now + timedelta(days=7),
        chief_complaint="Lab results review",
        attending_physician="Dr. Robert Chen",
        department="Primary Care"
    )
    create_encounter(store, e5_data)

    # Create vital signs
    v1_data = VitalSignsCreate(
        blood_pressure_systolic=120,
        blood_pressure_diastolic=80,
        heart_rate=72,
        respiratory_rate=16,
        temperature=98.6,
        oxygen_saturation=98,
        weight_kg=82.5,
        height_cm=178.0,
        pain_score=0,
        notes="Normal vital signs during routine checkup"
    )
    create_vital_signs(store, e1["id"], v1_data)

    v2_data = VitalSignsCreate(
        blood_pressure_systolic=145,
        blood_pressure_diastolic=95,
        heart_rate=98,
        respiratory_rate=22,
        temperature=99.2,
        oxygen_saturation=94,
        weight_kg=68.0,
        height_cm=165.0,
        pain_score=7,
        notes="Elevated BP and HR, patient reporting chest discomfort"
    )
    create_vital_signs(store, e2["id"], v2_data)

    v3_data = VitalSignsCreate(
        blood_pressure_systolic=135,
        blood_pressure_diastolic=88,
        heart_rate=88,
        respiratory_rate=18,
        temperature=98.4,
        oxygen_saturation=97,
        weight_kg=95.0,
        height_cm=182.0,
        pain_score=4,
        notes="Pre-operative assessment"
    )
    create_vital_signs(store, e3["id"], v3_data)

    # Create medication orders
    m1_data = MedicationOrderCreate(
        patient_id=p2["id"],
        encounter_id=e2["id"],
        medication_name="Nitroglycerin",
        rxnorm_code="4917",
        dosage="0.4",
        dosage_unit="mg",
        route="ORAL",
        frequency="PRN for chest pain",
        start_date=now,
        instructions="Place under tongue, may repeat every 5 minutes up to 3 doses",
        ordering_physician="Dr. Maria Santos"
    )
    m1 = create_medication_order(store, m1_data)
    store[MEDICATION_ORDERS][m1["id"]]["status"] = "ACTIVE"

    m2_data = MedicationOrderCreate(
        patient_id=p2["id"],
        encounter_id=e2["id"],
        medication_name="Aspirin",
        rxnorm_code="1191",
        dosage="325",
        dosage_unit="mg",
        route="ORAL",
        frequency="Once",
        start_date=now,
        instructions="Chew and swallow immediately",
        ordering_physician="Dr. Maria Santos"
    )
    m2 = create_medication_order(store, m2_data)
    store[MEDICATION_ORDERS][m2["id"]]["status"] = "VERIFIED"
    store[MEDICATION_ORDERS][m2["id"]]["verified_by"] = "RPh. Thomas Anderson"
    store[MEDICATION_ORDERS][m2["id"]]["verified_at"] = now

    m3_data = MedicationOrderCreate(
        patient_id=p3["id"],
        encounter_id=e3["id"],
        medication_name="Morphine Sulfate",
        rxnorm_code="7052",
        dosage="2-4",
        dosage_unit="mg",
        route="IV",
        frequency="Q4H PRN pain",
        start_date=now,
        instructions="Administer slowly over 5 minutes. Monitor respiratory status.",
        ordering_physician="Dr. James Wilson"
    )
    create_medication_order(store, m3_data)

    m4_data = MedicationOrderCreate(
        patient_id=p3["id"],
        encounter_id=e3["id"],
        medication_name="Cefazolin",
        rxnorm_code="309090",
        dosage="2",
        dosage_unit="g",
        route="IV",
        frequency="Q8H",
        start_date=now,
        end_date=now + timedelta(days=5),
        instructions="Prophylactic antibiotic for surgery",
        ordering_physician="Dr. James Wilson"
    )
    create_medication_order(store, m4_data)

    m5_data = MedicationOrderCreate(
        patient_id=p4["id"],
        encounter_id=e4["id"],
        medication_name="Metformin",
        rxnorm_code="6809",
        dosage="500",
        dosage_unit="mg",
        route="ORAL",
        frequency="BID with meals",
        start_date=now,
        instructions="Take with breakfast and dinner",
        ordering_physician="Dr. Lisa Park"
    )
    create_medication_order(store, m5_data)