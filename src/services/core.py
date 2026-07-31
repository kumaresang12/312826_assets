import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate,
    EncounterCreate, EncounterUpdate,
    PrescriptionCreate, PrescriptionUpdate
)

_PATIENTS = "patients"
_ENCOUNTERS = "encounters"
_PRESCRIPTIONS = "prescriptions"
_AUDIT_LOGS = "audit_logs"

# Counters for MRN and RX numbers
_mrn_counter = 0
_rx_counter = 0


def _next_mrn(store: dict[str, Any]) -> str:
    global _mrn_counter
    _mrn_counter = max(_mrn_counter, len(store[_PATIENTS]))
    _mrn_counter += 1
    return f"MRN-{_mrn_counter:06d}"


def _next_rx_number(store: dict[str, Any]) -> str:
    global _rx_counter
    _rx_counter = max(_rx_counter, len(store[_PRESCRIPTIONS]))
    _rx_counter += 1
    return f"RX-{_rx_counter:06d}"


def _create_audit_log(store: dict[str, Any], action: str, entity_type: str, entity_id: str,
                      user_id: str = "system", user_name: str = "System User",
                      ip_address: str = "127.0.0.1", changes: Optional[dict] = None) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "action": action,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "user_id": user_id,
        "user_name": user_name,
        "ip_address": ip_address,
        "changes": changes,
        "created_at": now
    }
    store[_AUDIT_LOGS][record_id] = record
    return record


# Patient CRUD
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    # Check for duplicate SSN
    if data.ssn:
        for p in store[_PATIENTS].values():
            if p.get("ssn") == data.ssn:
                return {"error": "Patient with this SSN already exists"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    mrn = _next_mrn(store)

    record = {
        "id": record_id,
        "mrn": mrn,
        **data.model_dump(),
        "status": "Active",
        "created_at": now,
        "updated_at": now
    }
    store[_PATIENTS][record_id] = record
    _create_audit_log(store, "CREATE", "Patient", record_id)
    return record


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    record = store[_PATIENTS].get(patient_id)
    if record:
        _create_audit_log(store, "READ", "Patient", patient_id)
    return record


def list_patients(store: dict[str, Any], search: str = None, gender: str = None,
                  status: str = None, sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PATIENTS].values())

    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("mrn", "").lower() or
            search_lower in i.get("phone", "").lower()
        )]

    # Filter by gender
    if gender:
        items = [i for i in items if i.get("gender") == gender]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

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
        "total_pages": total_pages
    }


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store[_PATIENTS].get(patient_id)
    if not record:
        return None

    changes = {}
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "mrn":  # MRN is immutable
            if record.get(field) != value:
                changes[field] = {"old": record.get(field), "new": value}
            record[field] = value

    record["updated_at"] = datetime.utcnow()
    _create_audit_log(store, "UPDATE", "Patient", patient_id, changes=changes)
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    if patient_id not in store[_PATIENTS]:
        return False

    # Cascade delete encounters
    encounter_ids = [e["id"] for e in store[_ENCOUNTERS].values() if e.get("patient_id") == patient_id]
    for eid in encounter_ids:
        # Cascade delete prescriptions for this encounter
        prescription_ids = [p["id"] for p in store[_PRESCRIPTIONS].values() if p.get("encounter_id") == eid]
        for pid in prescription_ids:
            del store[_PRESCRIPTIONS][pid]
        del store[_ENCOUNTERS][eid]

    # Also delete prescriptions directly linked to patient
    prescription_ids = [p["id"] for p in store[_PRESCRIPTIONS].values() if p.get("patient_id") == patient_id]
    for pid in prescription_ids:
        if pid in store[_PRESCRIPTIONS]:
            del store[_PRESCRIPTIONS][pid]

    del store[_PATIENTS][patient_id]
    _create_audit_log(store, "DELETE", "Patient", patient_id)
    return True


# Encounter CRUD
def _get_patient_info(store: dict[str, Any], patient_id: str) -> tuple:
    patient = store[_PATIENTS].get(patient_id)
    if patient:
        patient_name = f"{patient.get('first_name', '')} {patient.get('last_name', '')}"
        patient_mrn = patient.get("mrn", "")
        return patient_name, patient_mrn
    return "", ""


def create_encounter(store: dict[str, Any], data: EncounterCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    patient_name, patient_mrn = _get_patient_info(store, data.patient_id)

    record = {
        "id": record_id,
        **data.model_dump(),
        "patient_name": patient_name,
        "patient_mrn": patient_mrn,
        "status": "Draft",
        "created_at": now,
        "updated_at": now
    }
    store[_ENCOUNTERS][record_id] = record
    _create_audit_log(store, "CREATE", "Encounter", record_id)
    return record


def get_encounter(store: dict[str, Any], encounter_id: str) -> Optional[dict]:
    record = store[_ENCOUNTERS].get(encounter_id)
    if record:
        patient_name, patient_mrn = _get_patient_info(store, record.get("patient_id", ""))
        record["patient_name"] = patient_name
        record["patient_mrn"] = patient_mrn
        _create_audit_log(store, "READ", "Encounter", encounter_id)
    return record


def list_encounters(store: dict[str, Any], search: str = None, status: str = None,
                    date_from: date = None, date_to: date = None, sort_by: str = "encounter_date",
                    order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_ENCOUNTERS].values())

    # Enrich with patient info
    for item in items:
        patient_name, patient_mrn = _get_patient_info(store, item.get("patient_id", ""))
        item["patient_name"] = patient_name
        item["patient_mrn"] = patient_mrn

    # Search by patient name or MRN
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("patient_name", "").lower() or
            search_lower in i.get("patient_mrn", "").lower()
        )]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by date range
    if date_from:
        items = [i for i in items if i.get("encounter_date") and i["encounter_date"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("encounter_date") and i["encounter_date"].date() <= date_to]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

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
        "total_pages": total_pages
    }


def list_patient_encounters(store: dict[str, Any], patient_id: str, status: str = None,
                            page: int = 1, page_size: int = 20) -> dict:
    items = [e for e in store[_ENCOUNTERS].values() if e.get("patient_id") == patient_id]

    # Enrich with patient info
    for item in items:
        patient_name, patient_mrn = _get_patient_info(store, patient_id)
        item["patient_name"] = patient_name
        item["patient_mrn"] = patient_mrn

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort by encounter_date descending
    items.sort(key=lambda i: i.get("encounter_date") or "", reverse=True)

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
        "total_pages": total_pages
    }


# Status transition validation
_ENCOUNTER_STATUS_ORDER = ["Draft", "In Progress", "Completed", "Signed"]


def update_encounter(store: dict[str, Any], encounter_id: str, data: EncounterUpdate) -> Optional[dict]:
    record = store[_ENCOUNTERS].get(encounter_id)
    if not record:
        return None

    changes = {}
    update_data = data.model_dump(exclude_unset=True)

    # Validate status transition
    if "status" in update_data:
        current_status = record.get("status", "Draft")
        new_status = update_data["status"]
        current_idx = _ENCOUNTER_STATUS_ORDER.index(current_status) if current_status in _ENCOUNTER_STATUS_ORDER else 0
        new_idx = _ENCOUNTER_STATUS_ORDER.index(new_status) if new_status in _ENCOUNTER_STATUS_ORDER else 0
        if new_idx < current_idx:
            return {"error": "Cannot transition encounter status backward"}

    for field, value in update_data.items():
        if field != "patient_id":  # patient_id is immutable
            if record.get(field) != value:
                changes[field] = {"old": record.get(field), "new": value}
            record[field] = value

    record["updated_at"] = datetime.utcnow()
    _create_audit_log(store, "UPDATE", "Encounter", encounter_id, changes=changes)
    return record


def delete_encounter(store: dict[str, Any], encounter_id: str) -> bool:
    if encounter_id not in store[_ENCOUNTERS]:
        return False

    # Cascade delete prescriptions
    prescription_ids = [p["id"] for p in store[_PRESCRIPTIONS].values() if p.get("encounter_id") == encounter_id]
    for pid in prescription_ids:
        del store[_PRESCRIPTIONS][pid]

    del store[_ENCOUNTERS][encounter_id]
    _create_audit_log(store, "DELETE", "Encounter", encounter_id)
    return True


# Prescription CRUD
def create_prescription(store: dict[str, Any], data: PrescriptionCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    rx_number = _next_rx_number(store)
    patient_name, patient_mrn = _get_patient_info(store, data.patient_id)

    record = {
        "id": record_id,
        "rx_number": rx_number,
        **data.model_dump(),
        "patient_name": patient_name,
        "patient_mrn": patient_mrn,
        "prescribed_date": now,
        "status": "Active",
        "created_at": now,
        "updated_at": now
    }
    store[_PRESCRIPTIONS][record_id] = record
    _create_audit_log(store, "CREATE", "Prescription", record_id)
    return record


def get_prescription(store: dict[str, Any], prescription_id: str) -> Optional[dict]:
    record = store[_PRESCRIPTIONS].get(prescription_id)
    if record:
        patient_name, patient_mrn = _get_patient_info(store, record.get("patient_id", ""))
        record["patient_name"] = patient_name
        record["patient_mrn"] = patient_mrn
        _create_audit_log(store, "READ", "Prescription", prescription_id)
    return record


def list_prescriptions(store: dict[str, Any], search: str = None, status: str = None,
                       date_from: date = None, date_to: date = None, sort_by: str = "prescribed_date",
                       order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PRESCRIPTIONS].values())

    # Enrich with patient info
    for item in items:
        patient_name, patient_mrn = _get_patient_info(store, item.get("patient_id", ""))
        item["patient_name"] = patient_name
        item["patient_mrn"] = patient_mrn

    # Search by patient name, MRN, or medication
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("patient_name", "").lower() or
            search_lower in i.get("patient_mrn", "").lower() or
            search_lower in i.get("medication_name", "").lower()
        )]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by date range
    if date_from:
        items = [i for i in items if i.get("prescribed_date") and i["prescribed_date"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("prescribed_date") and i["prescribed_date"].date() <= date_to]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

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
        "total_pages": total_pages
    }


def list_encounter_prescriptions(store: dict[str, Any], encounter_id: str) -> dict:
    items = [p for p in store[_PRESCRIPTIONS].values() if p.get("encounter_id") == encounter_id]

    # Enrich with patient info
    for item in items:
        patient_name, patient_mrn = _get_patient_info(store, item.get("patient_id", ""))
        item["patient_name"] = patient_name
        item["patient_mrn"] = patient_mrn

    return {
        "items": items,
        "total": len(items)
    }


_PRESCRIPTION_VALID_TRANSITIONS = {
    "Active": ["Completed", "Cancelled", "Expired"],
    "Completed": [],
    "Cancelled": [],
    "Expired": []
}


def update_prescription(store: dict[str, Any], prescription_id: str, data: PrescriptionUpdate) -> Optional[dict]:
    record = store[_PRESCRIPTIONS].get(prescription_id)
    if not record:
        return None

    changes = {}
    update_data = data.model_dump(exclude_unset=True)

    # Validate status transition
    if "status" in update_data:
        current_status = record.get("status", "Active")
        new_status = update_data["status"]
        if new_status not in _PRESCRIPTION_VALID_TRANSITIONS.get(current_status, []) and new_status != current_status:
            return {"error": f"Cannot transition prescription status from {current_status} to {new_status}"}

    immutable_fields = {"patient_id", "encounter_id", "rx_number", "prescribed_date"}
    for field, value in update_data.items():
        if field not in immutable_fields:
            if record.get(field) != value:
                changes[field] = {"old": record.get(field), "new": value}
            record[field] = value

    record["updated_at"] = datetime.utcnow()
    _create_audit_log(store, "UPDATE", "Prescription", prescription_id, changes=changes)
    return record


def delete_prescription(store: dict[str, Any], prescription_id: str) -> bool:
    if prescription_id not in store[_PRESCRIPTIONS]:
        return False
    del store[_PRESCRIPTIONS][prescription_id]
    _create_audit_log(store, "DELETE", "Prescription", prescription_id)
    return True


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    patients = list(store[_PATIENTS].values())
    encounters = list(store[_ENCOUNTERS].values())
    prescriptions = list(store[_PRESCRIPTIONS].values())

    today = date.today()

    total_patients = len(patients)
    active_patients = sum(1 for p in patients if p.get("status") == "Active")

    todays_encounters = sum(
        1 for e in encounters
        if e.get("encounter_date") and e["encounter_date"].date() == today
    )
    pending_encounters = sum(
        1 for e in encounters
        if e.get("status") in ["Draft", "In Progress"]
    )

    active_prescriptions = sum(1 for p in prescriptions if p.get("status") == "Active")

    # Recent patients (5 most recent)
    sorted_patients = sorted(patients, key=lambda p: p.get("created_at") or "", reverse=True)[:5]

    # Recent encounters (5 most recent) with patient info
    for e in encounters:
        patient_name, patient_mrn = _get_patient_info(store, e.get("patient_id", ""))
        e["patient_name"] = patient_name
        e["patient_mrn"] = patient_mrn
    sorted_encounters = sorted(encounters, key=lambda e: e.get("created_at") or "", reverse=True)[:5]

    return {
        "total_patients": total_patients,
        "active_patients": active_patients,
        "todays_encounters": todays_encounters,
        "pending_encounters": pending_encounters,
        "active_prescriptions": active_prescriptions,
        "recent_patients": sorted_patients,
        "recent_encounters": sorted_encounters
    }


# Audit Log List
def list_audit_logs(store: dict[str, Any], search: str = None, action: str = None,
                    entity_type: str = None, date_from: date = None, date_to: date = None,
                    sort_by: str = "created_at", order: str = "desc",
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_AUDIT_LOGS].values())

    # Search by user_name or entity
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("user_name", "").lower() or
            search_lower in i.get("entity_type", "").lower()
        )]

    # Filter by action
    if action:
        items = [i for i in items if i.get("action") == action]

    # Filter by entity_type
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]

    # Filter by date range
    if date_from:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= date_to]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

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
        "total_pages": total_pages
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_PATIENTS]:
        return

    # Create sample patients
    from src.schemas import PatientCreate, EncounterCreate, PrescriptionCreate

    patients_data = [
        PatientCreate(
            first_name="John",
            last_name="Smith",
            date_of_birth=date(1985, 3, 15),
            gender="Male",
            phone="555-123-4567",
            email="john.smith@email.com",
            address_line1="123 Main Street",
            address_city="Springfield",
            address_state="IL",
            address_zip="62701",
            emergency_contact_name="Jane Smith",
            emergency_contact_phone="555-123-4568",
            insurance_provider="Blue Cross Blue Shield",
            insurance_policy_number="POL-12345",
            insurance_group_number="GRP-001"
        ),
        PatientCreate(
            first_name="Emily",
            last_name="Johnson",
            date_of_birth=date(1992, 7, 22),
            gender="Female",
            phone="555-234-5678",
            email="emily.johnson@email.com",
            address_line1="456 Oak Avenue",
            address_city="Springfield",
            address_state="IL",
            address_zip="62702",
            emergency_contact_name="Michael Johnson",
            emergency_contact_phone="555-234-5679",
            insurance_provider="Aetna",
            insurance_policy_number="POL-67890",
            insurance_group_number="GRP-002"
        ),
        PatientCreate(
            first_name="Robert",
            last_name="Williams",
            date_of_birth=date(1978, 11, 8),
            gender="Male",
            phone="555-345-6789",
            email="robert.williams@email.com",
            address_line1="789 Pine Road",
            address_city="Chicago",
            address_state="IL",
            address_zip="60601",
            insurance_provider="United Healthcare",
            insurance_policy_number="POL-11111"
        ),
        PatientCreate(
            first_name="Sarah",
            last_name="Davis",
            date_of_birth=date(2001, 5, 30),
            gender="Female",
            phone="555-456-7890",
            email="sarah.davis@email.com",
            address_line1="321 Elm Street",
            address_city="Peoria",
            address_state="IL",
            address_zip="61602"
        )
    ]

    created_patients = []
    for p_data in patients_data:
        patient = create_patient(store, p_data)
        created_patients.append(patient)

    # Create sample encounters
    now = datetime.utcnow()

    encounters_data = [
        EncounterCreate(
            patient_id=created_patients[0]["id"],
            encounter_date=now - timedelta(days=7),
            chief_complaint="Annual physical examination",
            vitals_blood_pressure="120/80",
            vitals_temperature=98.6,
            vitals_pulse=72,
            vitals_weight=180.5,
            vitals_height=70.0,
            vitals_o2_saturation=98,
            soap_subjective="Patient reports feeling well, no complaints",
            soap_objective="Vital signs within normal limits",
            soap_assessment="Healthy adult male",
            soap_plan="Continue current lifestyle, follow up in 1 year",
            icd10_codes="Z00.00"
        ),
        EncounterCreate(
            patient_id=created_patients[1]["id"],
            encounter_date=now - timedelta(days=3),
            chief_complaint="Headache and fatigue for 2 days",
            vitals_blood_pressure="118/76",
            vitals_temperature=99.1,
            vitals_pulse=80,
            vitals_weight=135.0,
            vitals_height=64.0,
            vitals_o2_saturation=99,
            soap_subjective="Patient reports persistent headache and feeling tired",
            soap_objective="Mild fever, otherwise normal exam",
            soap_assessment="Viral syndrome",
            soap_plan="Rest, hydration, OTC pain relief, return if symptoms worsen",
            icd10_codes="R51,R53.83"
        ),
        EncounterCreate(
            patient_id=created_patients[2]["id"],
            encounter_date=now - timedelta(days=1),
            chief_complaint="Follow-up for hypertension",
            vitals_blood_pressure="142/92",
            vitals_temperature=98.4,
            vitals_pulse=76,
            vitals_weight=210.0,
            vitals_height=72.0,
            vitals_o2_saturation=97,
            soap_subjective="Patient on lisinopril, reports occasional dizziness",
            soap_objective="Blood pressure elevated despite medication",
            soap_assessment="Uncontrolled hypertension",
            soap_plan="Increase lisinopril dose, dietary counseling, recheck in 2 weeks",
            icd10_codes="I10"
        ),
        EncounterCreate(
            patient_id=created_patients[0]["id"],
            encounter_date=now,
            chief_complaint="Lower back pain",
            vitals_blood_pressure="124/82",
            vitals_temperature=98.6,
            vitals_pulse=70,
            soap_subjective="Patient reports lower back pain after lifting heavy boxes",
            soap_objective="Tenderness in lumbar region, limited range of motion",
            soap_assessment="Acute lumbar strain",
            soap_plan="NSAIDs, muscle relaxant, physical therapy referral",
            icd10_codes="S39.012A"
        )
    ]

    created_encounters = []
    for e_data in encounters_data:
        encounter = create_encounter(store, e_data)
        created_encounters.append(encounter)

    # Update some encounter statuses
    store[_ENCOUNTERS][created_encounters[0]["id"]]["status"] = "Signed"
    store[_ENCOUNTERS][created_encounters[1]["id"]]["status"] = "Completed"
    store[_ENCOUNTERS][created_encounters[2]["id"]]["status"] = "In Progress"

    # Create sample prescriptions
    prescriptions_data = [
        PrescriptionCreate(
            patient_id=created_patients[1]["id"],
            encounter_id=created_encounters[1]["id"],
            medication_name="Ibuprofen",
            dosage="400mg",
            frequency="Every 6 hours as needed",
            route="Oral",
            duration_days=7,
            quantity=28,
            refills=0,
            instructions="Take with food. Do not exceed 1600mg per day."
        ),
        PrescriptionCreate(
            patient_id=created_patients[2]["id"],
            encounter_id=created_encounters[2]["id"],
            medication_name="Lisinopril",
            dosage="20mg",
            frequency="Once daily",
            route="Oral",
            duration_days=30,
            quantity=30,
            refills=3,
            instructions="Take in the morning. Monitor blood pressure regularly."
        ),
        PrescriptionCreate(
            patient_id=created_patients[0]["id"],
            encounter_id=created_encounters[3]["id"],
            medication_name="Naproxen",
            dosage="500mg",
            frequency="Twice daily",
            route="Oral",
            duration_days=10,
            quantity=20,
            refills=1,
            instructions="Take with food. Avoid alcohol."
        ),
        PrescriptionCreate(
            patient_id=created_patients[0]["id"],
            encounter_id=created_encounters[3]["id"],
            medication_name="Cyclobenzaprine",
            dosage="10mg",
            frequency="Three times daily",
            route="Oral",
            duration_days=7,
            quantity=21,
            refills=0,
            instructions="May cause drowsiness. Do not drive or operate machinery."
        )
    ]

    for rx_data in prescriptions_data:
        create_prescription(store, rx_data)