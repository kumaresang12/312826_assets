import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    BedCreate, BedUpdate,
    PatientCreate, PatientUpdate,
    MedicationAdministrationCreate, MedicationAdministrationUpdate,
    NurseRoundCreate, NurseRoundUpdate,
    DischargePlanCreate, DischargePlanUpdate
)
from src.database import get_store


def _get_patient_name(store: dict[str, Any], patient_id: str) -> Optional[str]:
    patient = store["patients"].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}"
    return None


def _check_abnormal_findings(record: dict) -> bool:
    temp = record.get("temperature")
    hr = record.get("heart_rate")
    spo2 = record.get("oxygen_saturation")
    bp_sys = record.get("blood_pressure_systolic")
    
    if temp is not None and (temp > 38.5 or temp < 36):
        return True
    if hr is not None and (hr > 100 or hr < 60):
        return True
    if spo2 is not None and spo2 < 95:
        return True
    if bp_sys is not None and (bp_sys > 140 or bp_sys < 90):
        return True
    return False


# Bed Functions
def create_bed(store: dict[str, Any], data: BedCreate) -> Optional[dict]:
    for bed in store["beds"].values():
        if bed["bed_number"] == data.bed_number:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "vacant",
        "patient_id": None,
        "patient_name": None,
        "last_cleaned_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["beds"][record_id] = record
    return record


def get_beds(store: dict[str, Any], status: str = None, ward: str = None,
             is_isolation: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["beds"].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    if ward:
        items = [i for i in items if i.get("ward") == ward]
    if is_isolation is not None:
        items = [i for i in items if i.get("is_isolation") == is_isolation]
    
    for item in items:
        if item.get("patient_id"):
            item["patient_name"] = _get_patient_name(store, item["patient_id"])
        else:
            item["patient_name"] = None
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    all_beds = list(store["beds"].values())
    total_beds = len(all_beds)
    occupied_beds = sum(1 for b in all_beds if b.get("status") == "occupied")
    occupancy_rate = (occupied_beds / total_beds * 100) if total_beds > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "occupancy_rate": round(occupancy_rate, 2)
    }


def get_bed(store: dict[str, Any], bed_id: str) -> Optional[dict]:
    record = store["beds"].get(bed_id)
    if record:
        record = dict(record)
        if record.get("patient_id"):
            record["patient_name"] = _get_patient_name(store, record["patient_id"])
        else:
            record["patient_name"] = None
    return record


def update_bed(store: dict[str, Any], bed_id: str, data: BedUpdate) -> Optional[dict]:
    record = store["beds"].get(bed_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if update_data.get("status") == "occupied" and update_data.get("patient_id"):
        patient = store["patients"].get(update_data["patient_id"])
        if not patient:
            return "invalid_patient"
    
    if update_data.get("status") == "vacant" and record.get("status") != "vacant":
        record["last_cleaned_at"] = datetime.utcnow()
        record["patient_id"] = None
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    if record.get("patient_id"):
        record["patient_name"] = _get_patient_name(store, record["patient_id"])
    else:
        record["patient_name"] = None
    
    return record


def delete_bed(store: dict[str, Any], bed_id: str) -> Optional[bool]:
    record = store["beds"].get(bed_id)
    if not record:
        return None
    if record.get("status") == "occupied":
        return "occupied"
    del store["beds"][bed_id]
    return True


# Patient Functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> Any:
    for patient in store["patients"].values():
        if patient["medical_record_number"] == data.medical_record_number:
            return "mrn_exists"
    
    bed_id = data.bed_id
    if bed_id:
        bed = store["beds"].get(bed_id)
        if not bed:
            return "bed_not_found"
        if bed.get("status") != "vacant":
            return "bed_not_vacant"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "admitted",
        "admission_date": now,
        "bed_number": None,
        "ward": None,
        "created_at": now,
        "updated_at": now,
    }
    
    if bed_id:
        bed = store["beds"][bed_id]
        bed["status"] = "occupied"
        bed["patient_id"] = record_id
        bed["updated_at"] = now
        record["bed_number"] = bed["bed_number"]
        record["ward"] = bed["ward"]
    
    store["patients"][record_id] = record
    return record


def get_patients(store: dict[str, Any], status: str = None, search: str = None,
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["patients"].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("medical_record_number", "").lower()
        )]
    
    for item in items:
        if item.get("bed_id"):
            bed = store["beds"].get(item["bed_id"])
            if bed:
                item["bed_number"] = bed["bed_number"]
                item["ward"] = bed["ward"]
            else:
                item["bed_number"] = None
                item["ward"] = None
        else:
            item["bed_number"] = None
            item["ward"] = None
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    record = store["patients"].get(patient_id)
    if record:
        record = dict(record)
        if record.get("bed_id"):
            bed = store["beds"].get(record["bed_id"])
            if bed:
                record["bed_number"] = bed["bed_number"]
                record["ward"] = bed["ward"]
            else:
                record["bed_number"] = None
                record["ward"] = None
        else:
            record["bed_number"] = None
            record["ward"] = None
    return record


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Any:
    record = store["patients"].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    now = datetime.utcnow()
    
    new_bed_id = update_data.get("bed_id")
    old_bed_id = record.get("bed_id")
    
    if "bed_id" in update_data and new_bed_id != old_bed_id:
        if new_bed_id:
            new_bed = store["beds"].get(new_bed_id)
            if not new_bed:
                return "bed_not_found"
            if new_bed.get("status") != "vacant":
                return "bed_not_vacant"
            new_bed["status"] = "occupied"
            new_bed["patient_id"] = patient_id
            new_bed["updated_at"] = now
            record["bed_number"] = new_bed["bed_number"]
            record["ward"] = new_bed["ward"]
        else:
            record["bed_number"] = None
            record["ward"] = None
        
        if old_bed_id:
            old_bed = store["beds"].get(old_bed_id)
            if old_bed:
                old_bed["status"] = "vacant"
                old_bed["patient_id"] = None
                old_bed["last_cleaned_at"] = now
                old_bed["updated_at"] = now
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = now
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    record = store["patients"].get(patient_id)
    if not record:
        return False
    
    now = datetime.utcnow()
    bed_id = record.get("bed_id")
    if bed_id:
        bed = store["beds"].get(bed_id)
        if bed:
            bed["status"] = "vacant"
            bed["patient_id"] = None
            bed["last_cleaned_at"] = now
            bed["updated_at"] = now
    
    record["status"] = "discharged"
    record["bed_id"] = None
    record["bed_number"] = None
    record["ward"] = None
    record["updated_at"] = now
    return True


# Medication Administration Functions
def create_medication_administration(store: dict[str, Any], data: MedicationAdministrationCreate) -> Any:
    patient = store["patients"].get(data.patient_id)
    if not patient:
        return "patient_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "patient_name": f"{patient['first_name']} {patient['last_name']}",
        "created_at": now,
        "updated_at": now,
    }
    if record.get("status") is None:
        record["status"] = "scheduled"
    
    store["medication_administrations"][record_id] = record
    return record


def get_medication_administrations(store: dict[str, Any], patient_id: str = None,
                                    status: str = None, date_from: str = None,
                                    date_to: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["medication_administrations"].values())
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from:
        try:
            from_date = datetime.fromisoformat(date_from.replace("Z", "+00:00")).date() if "T" in date_from else date.fromisoformat(date_from)
            items = [i for i in items if i.get("scheduled_time") and i["scheduled_time"].date() >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = datetime.fromisoformat(date_to.replace("Z", "+00:00")).date() if "T" in date_to else date.fromisoformat(date_to)
            items = [i for i in items if i.get("scheduled_time") and i["scheduled_time"].date() <= to_date]
        except ValueError:
            pass
    
    for item in items:
        item["patient_name"] = _get_patient_name(store, item.get("patient_id", ""))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_medication_administration(store: dict[str, Any], administration_id: str) -> Optional[dict]:
    record = store["medication_administrations"].get(administration_id)
    if record:
        record = dict(record)
        record["patient_name"] = _get_patient_name(store, record.get("patient_id", ""))
    return record


def update_medication_administration(store: dict[str, Any], administration_id: str,
                                      data: MedicationAdministrationUpdate) -> Optional[dict]:
    record = store["medication_administrations"].get(administration_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["patient_name"] = _get_patient_name(store, record.get("patient_id", ""))
    return record


def delete_medication_administration(store: dict[str, Any], administration_id: str) -> bool:
    if administration_id not in store["medication_administrations"]:
        return False
    del store["medication_administrations"][administration_id]
    return True


# Nurse Round Functions
def create_nurse_round(store: dict[str, Any], data: NurseRoundCreate) -> Any:
    patient = store["patients"].get(data.patient_id)
    if not patient:
        return "patient_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "patient_name": f"{patient['first_name']} {patient['last_name']}",
        "created_at": now,
        "updated_at": now,
    }
    
    record["has_abnormal_findings"] = _check_abnormal_findings(record)
    
    store["nurse_rounds"][record_id] = record
    return record


def get_nurse_rounds(store: dict[str, Any], patient_id: str = None, nurse_id: str = None,
                     date_from: str = None, date_to: str = None,
                     has_abnormal_findings: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["nurse_rounds"].values())
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if date_from:
        try:
            from_date = datetime.fromisoformat(date_from.replace("Z", "+00:00")).date() if "T" in date_from else date.fromisoformat(date_from)
            items = [i for i in items if i.get("round_time") and i["round_time"].date() >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = datetime.fromisoformat(date_to.replace("Z", "+00:00")).date() if "T" in date_to else date.fromisoformat(date_to)
            items = [i for i in items if i.get("round_time") and i["round_time"].date() <= to_date]
        except ValueError:
            pass
    
    if has_abnormal_findings is not None:
        items = [i for i in items if i.get("has_abnormal_findings") == has_abnormal_findings]
    
    for item in items:
        item["patient_name"] = _get_patient_name(store, item.get("patient_id", ""))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_nurse_round(store: dict[str, Any], round_id: str) -> Optional[dict]:
    record = store["nurse_rounds"].get(round_id)
    if record:
        record = dict(record)
        record["patient_name"] = _get_patient_name(store, record.get("patient_id", ""))
    return record


def update_nurse_round(store: dict[str, Any], round_id: str, data: NurseRoundUpdate) -> Optional[dict]:
    record = store["nurse_rounds"].get(round_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["has_abnormal_findings"] = _check_abnormal_findings(record)
    record["updated_at"] = datetime.utcnow()
    record["patient_name"] = _get_patient_name(store, record.get("patient_id", ""))
    return record


def delete_nurse_round(store: dict[str, Any], round_id: str) -> bool:
    if round_id not in store["nurse_rounds"]:
        return False
    del store["nurse_rounds"][round_id]
    return True


# Discharge Plan Functions
def create_discharge_plan(store: dict[str, Any], data: DischargePlanCreate) -> Any:
    patient = store["patients"].get(data.patient_id)
    if not patient:
        return "patient_not_found"
    
    for plan in store["discharge_plans"].values():
        if plan.get("patient_id") == data.patient_id and plan.get("status") != "completed":
            return "active_plan_exists"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "actual_discharge_date": None,
        "patient_name": f"{patient['first_name']} {patient['last_name']}",
        "created_at": now,
        "updated_at": now,
    }
    if record.get("status") is None:
        record["status"] = "initiated"
    
    store["discharge_plans"][record_id] = record
    return record


def get_discharge_plans(store: dict[str, Any], patient_id: str = None,
                        status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["discharge_plans"].values())
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    for item in items:
        item["patient_name"] = _get_patient_name(store, item.get("patient_id", ""))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_discharge_plan(store: dict[str, Any], plan_id: str) -> Optional[dict]:
    record = store["discharge_plans"].get(plan_id)
    if record:
        record = dict(record)
        record["patient_name"] = _get_patient_name(store, record.get("patient_id", ""))
    return record


def update_discharge_plan(store: dict[str, Any], plan_id: str, data: DischargePlanUpdate) -> Optional[dict]:
    record = store["discharge_plans"].get(plan_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    if record.get("status") == "completed" and not record.get("actual_discharge_date"):
        record["actual_discharge_date"] = date.today()
    
    record["updated_at"] = datetime.utcnow()
    record["patient_name"] = _get_patient_name(store, record.get("patient_id", ""))
    return record


def delete_discharge_plan(store: dict[str, Any], plan_id: str) -> bool:
    if plan_id not in store["discharge_plans"]:
        return False
    del store["discharge_plans"][plan_id]
    return True


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    beds = list(store["beds"].values())
    patients = list(store["patients"].values())
    med_admins = list(store["medication_administrations"].values())
    nurse_rounds = list(store["nurse_rounds"].values())
    
    total_beds = len(beds)
    occupied_beds = sum(1 for b in beds if b.get("status") == "occupied")
    vacant_beds = sum(1 for b in beds if b.get("status") == "vacant")
    maintenance_beds = sum(1 for b in beds if b.get("status") == "maintenance")
    occupancy_rate = (occupied_beds / total_beds * 100) if total_beds > 0 else 0
    
    total_patients = sum(1 for p in patients if p.get("status") == "admitted")
    pending_discharges = sum(1 for p in patients if p.get("status") == "pending_discharge")
    
    now = datetime.utcnow()
    scheduled_medications = sum(1 for m in med_admins if m.get("status") == "scheduled")
    overdue_medications = sum(
        1 for m in med_admins
        if m.get("status") == "scheduled" and m.get("scheduled_time") and m["scheduled_time"] < now
    )
    
    today = date.today()
    rounds_today = sum(
        1 for r in nurse_rounds
        if r.get("round_time") and r["round_time"].date() == today
    )
    abnormal_findings_today = sum(
        1 for r in nurse_rounds
        if r.get("round_time") and r["round_time"].date() == today and r.get("has_abnormal_findings")
    )
    
    return {
        "total_beds": total_beds,
        "occupied_beds": occupied_beds,
        "vacant_beds": vacant_beds,
        "maintenance_beds": maintenance_beds,
        "occupancy_rate": round(occupancy_rate, 2),
        "total_patients": total_patients,
        "pending_discharges": pending_discharges,
        "scheduled_medications": scheduled_medications,
        "overdue_medications": overdue_medications,
        "rounds_today": rounds_today,
        "abnormal_findings_today": abnormal_findings_today
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["beds"]:
        return
    
    now = datetime.utcnow()
    
    # Create beds
    bed1_id = str(uuid.uuid4())
    bed2_id = str(uuid.uuid4())
    bed3_id = str(uuid.uuid4())
    bed4_id = str(uuid.uuid4())
    bed5_id = str(uuid.uuid4())
    
    store["beds"][bed1_id] = {
        "id": bed1_id,
        "bed_number": "ICU-101",
        "ward": "Intensive Care Unit",
        "room_number": "101",
        "status": "vacant",
        "patient_id": None,
        "patient_name": None,
        "is_isolation": True,
        "notes": "Equipped with ventilator",
        "last_cleaned_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(hours=2),
    }
    
    store["beds"][bed2_id] = {
        "id": bed2_id,
        "bed_number": "MED-201",
        "ward": "Medical Ward",
        "room_number": "201",
        "status": "vacant",
        "patient_id": None,
        "patient_name": None,
        "is_isolation": False,
        "notes": None,
        "last_cleaned_at": now - timedelta(hours=4),
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(hours=4),
    }
    
    store["beds"][bed3_id] = {
        "id": bed3_id,
        "bed_number": "MED-202",
        "ward": "Medical Ward",
        "room_number": "202",
        "status": "vacant",
        "patient_id": None,
        "patient_name": None,
        "is_isolation": False,
        "notes": None,
        "last_cleaned_at": now - timedelta(hours=1),
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(hours=1),
    }
    
    store["beds"][bed4_id] = {
        "id": bed4_id,
        "bed_number": "SURG-301",
        "ward": "Surgical Ward",
        "room_number": "301",
        "status": "maintenance",
        "patient_id": None,
        "patient_name": None,
        "is_isolation": False,
        "notes": "Bed rail replacement scheduled",
        "last_cleaned_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=1),
    }
    
    store["beds"][bed5_id] = {
        "id": bed5_id,
        "bed_number": "SURG-302",
        "ward": "Surgical Ward",
        "room_number": "302",
        "status": "reserved",
        "patient_id": None,
        "patient_name": None,
        "is_isolation": True,
        "notes": "Reserved for post-op isolation patient",
        "last_cleaned_at": now - timedelta(hours=6),
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(hours=6),
    }
    
    # Create patients
    patient1_id = str(uuid.uuid4())
    patient2_id = str(uuid.uuid4())
    patient3_id = str(uuid.uuid4())
    
    store["patients"][patient1_id] = {
        "id": patient1_id,
        "first_name": "John",
        "last_name": "Smith",
        "date_of_birth": date(1965, 3, 15),
        "medical_record_number": "MRN-2024-001",
        "allergies": "Penicillin, Sulfa drugs",
        "diagnosis": "Community-acquired pneumonia",
        "acuity_level": 3,
        "bed_id": bed1_id,
        "bed_number": "ICU-101",
        "ward": "Intensive Care Unit",
        "status": "admitted",
        "attending_physician": "Dr. Sarah Johnson",
        "admission_date": now - timedelta(days=3),
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(hours=6),
    }
    store["beds"][bed1_id]["status"] = "occupied"
    store["beds"][bed1_id]["patient_id"] = patient1_id
    store["beds"][bed1_id]["patient_name"] = "John Smith"
    
    store["patients"][patient2_id] = {
        "id": patient2_id,
        "first_name": "Maria",
        "last_name": "Garcia",
        "date_of_birth": date(1978, 7, 22),
        "medical_record_number": "MRN-2024-002",
        "allergies": None,
        "diagnosis": "Type 2 Diabetes with complications",
        "acuity_level": 2,
        "bed_id": bed2_id,
        "bed_number": "MED-201",
        "ward": "Medical Ward",
        "status": "admitted",
        "attending_physician": "Dr. Michael Chen",
        "admission_date": now - timedelta(days=5),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(hours=12),
    }
    store["beds"][bed2_id]["status"] = "occupied"
    store["beds"][bed2_id]["patient_id"] = patient2_id
    store["beds"][bed2_id]["patient_name"] = "Maria Garcia"
    
    store["patients"][patient3_id] = {
        "id": patient3_id,
        "first_name": "Robert",
        "last_name": "Williams",
        "date_of_birth": date(1950, 11, 8),
        "medical_record_number": "MRN-2024-003",
        "allergies": "Aspirin, Ibuprofen",
        "diagnosis": "Hip replacement recovery",
        "acuity_level": 2,
        "bed_id": bed3_id,
        "bed_number": "MED-202",
        "ward": "Medical Ward",
        "status": "pending_discharge",
        "attending_physician": "Dr. Emily Brown",
        "admission_date": now - timedelta(days=7),
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(hours=2),
    }
    store["beds"][bed3_id]["status"] = "occupied"
    store["beds"][bed3_id]["patient_id"] = patient3_id
    store["beds"][bed3_id]["patient_name"] = "Robert Williams"
    
    # Create medication administrations
    med1_id = str(uuid.uuid4())
    med2_id = str(uuid.uuid4())
    med3_id = str(uuid.uuid4())
    med4_id = str(uuid.uuid4())
    
    store["medication_administrations"][med1_id] = {
        "id": med1_id,
        "patient_id": patient1_id,
        "patient_name": "John Smith",
        "medication_name": "Azithromycin",
        "dosage": "500mg",
        "route": "iv",
        "scheduled_time": now - timedelta(hours=2),
        "administered_time": now - timedelta(hours=2),
        "administered_by": "Nurse Patricia Lee",
        "status": "administered",
        "notes": "Patient tolerated well",
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(hours=2),
    }
    
    store["medication_administrations"][med2_id] = {
        "id": med2_id,
        "patient_id": patient1_id,
        "patient_name": "John Smith",
        "medication_name": "Azithromycin",
        "dosage": "500mg",
        "route": "iv",
        "scheduled_time": now + timedelta(hours=4),
        "administered_time": None,
        "administered_by": None,
        "status": "scheduled",
        "notes": None,
        "created_at": now - timedelta(hours=6),
        "updated_at": now - timedelta(hours=6),
    }
    
    store["medication_administrations"][med3_id] = {
        "id": med3_id,
        "patient_id": patient2_id,
        "patient_name": "Maria Garcia",
        "medication_name": "Metformin",
        "dosage": "1000mg",
        "route": "oral",
        "scheduled_time": now - timedelta(hours=1),
        "administered_time": None,
        "administered_by": None,
        "status": "scheduled",
        "notes": "Take with food",
        "created_at": now - timedelta(days=4),
        "updated_at": now - timedelta(days=4),
    }
    
    store["medication_administrations"][med4_id] = {
        "id": med4_id,
        "patient_id": patient3_id,
        "patient_name": "Robert Williams",
        "medication_name": "Acetaminophen",
        "dosage": "650mg",
        "route": "oral",
        "scheduled_time": now - timedelta(hours=4),
        "administered_time": now - timedelta(hours=4),
        "administered_by": "Nurse James Wilson",
        "status": "administered",
        "notes": "For post-operative pain management",
        "created_at": now - timedelta(days=6),
        "updated_at": now - timedelta(hours=4),
    }
    
    # Create nurse rounds
    round1_id = str(uuid.uuid4())
    round2_id = str(uuid.uuid4())
    round3_id = str(uuid.uuid4())
    
    store["nurse_rounds"][round1_id] = {
        "id": round1_id,
        "patient_id": patient1_id,
        "patient_name": "John Smith",
        "nurse_name": "Nurse Patricia Lee",
        "round_time": now - timedelta(hours=1),
        "temperature": 38.2,
        "blood_pressure_systolic": 128,
        "blood_pressure_diastolic": 82,
        "heart_rate": 88,
        "respiratory_rate": 18,
        "oxygen_saturation": 96,
        "pain_level": 3,
        "assessment_notes": "Patient reports mild chest discomfort. Lungs clear on auscultation. Continue current treatment plan.",
        "has_abnormal_findings": False,
        "created_at": now - timedelta(hours=1),
        "updated_at": now - timedelta(hours=1),
    }
    
    store["nurse_rounds"][round2_id] = {
        "id": round2_id,
        "patient_id": patient2_id,
        "patient_name": "Maria Garcia",
        "nurse_name": "Nurse James Wilson",
        "round_time": now - timedelta(hours=2),
        "temperature": 37.0,
        "blood_pressure_systolic": 145,
        "blood_pressure_diastolic": 90,
        "heart_rate": 78,
        "respiratory_rate": 16,
        "oxygen_saturation": 98,
        "pain_level": 1,
        "assessment_notes": "Blood pressure slightly elevated. Blood glucose 180 mg/dL. Will monitor closely.",
        "has_abnormal_findings": True,
        "created_at": now - timedelta(hours=2),
        "updated_at": now - timedelta(hours=2),
    }
    
    store["nurse_rounds"][round3_id] = {
        "id": round3_id,
        "patient_id": patient3_id,
        "patient_name": "Robert Williams",
        "nurse_name": "Nurse Patricia Lee",
        "round_time": now - timedelta(hours=3),
        "temperature": 36.8,
        "blood_pressure_systolic": 122,
        "blood_pressure_diastolic": 78,
        "heart_rate": 72,
        "respiratory_rate": 14,
        "oxygen_saturation": 99,
        "pain_level": 4,
        "assessment_notes": "Surgical site healing well. Patient ambulated with assistance. Ready for discharge planning.",
        "has_abnormal_findings": False,
        "created_at": now - timedelta(hours=3),
        "updated_at": now - timedelta(hours=3),
    }
    
    # Create discharge plans
    plan1_id = str(uuid.uuid4())
    plan2_id = str(uuid.uuid4())
    
    store["discharge_plans"][plan1_id] = {
        "id": plan1_id,
        "patient_id": patient3_id,
        "patient_name": "Robert Williams",
        "estimated_discharge_date": date.today() + timedelta(days=1),
        "actual_discharge_date": None,
        "discharge_instructions": "Continue physical therapy exercises as instructed. Take prescribed medications. Follow up with orthopedic surgeon in 2 weeks. Use walker for ambulation. No heavy lifting for 6 weeks.",
        "follow_up_appointments": "Orthopedic follow-up: Dr. Emily Brown, " + (date.today() + timedelta(days=14)).isoformat() + " at 10:00 AM",
        "medication_reconciliation": "Acetaminophen 650mg every 6 hours as needed for pain. Enoxaparin 40mg subcutaneous daily for DVT prophylaxis for 2 weeks.",
        "insurance_cleared": True,
        "status": "pending_approval",
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(hours=4),
    }
    
    store["discharge_plans"][plan2_id] = {
        "id": plan2_id,
        "patient_id": patient2_id,
        "patient_name": "Maria Garcia",
        "estimated_discharge_date": date.today() + timedelta(days=3),
        "actual_discharge_date": None,
        "discharge_instructions": "Monitor blood glucose regularly. Follow diabetic diet. Take all medications as prescribed.",
        "follow_up_appointments": "Endocrinology follow-up: Dr. Michael Chen, " + (date.today() + timedelta(days=7)).isoformat() + " at 2:00 PM",
        "medication_reconciliation": "Metformin 1000mg twice daily. Lisinopril 10mg daily.",
        "insurance_cleared": False,
        "status": "in_progress",
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(hours=8),
    }