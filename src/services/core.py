import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    BedCreate, BedUpdate,
    PatientCreate, PatientUpdate,
    MedicationCreate, MedicationUpdate,
    RoundCreate, RoundUpdate,
    DischargeCreate, DischargeUpdate
)
from src.database import get_store


# Helper functions
def _get_patient_name(store: dict[str, Any], patient_id: str) -> Optional[str]:
    patient = store["patients"].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}"
    return None


def _get_bed_number(store: dict[str, Any], bed_id: str) -> Optional[str]:
    bed = store["beds"].get(bed_id)
    if bed:
        return bed["bed_number"]
    return None


def _calculate_alerts(record: dict) -> tuple[bool, Optional[str]]:
    alerts = []
    
    temp = record.get("temperature")
    if temp is not None and temp > 101.0:
        alerts.append(f"Temperature elevated: {temp}°F")
    
    hr = record.get("heart_rate")
    if hr is not None:
        if hr > 120:
            alerts.append(f"Heart rate elevated: {hr} bpm")
        elif hr < 50:
            alerts.append(f"Heart rate low: {hr} bpm")
    
    bp_sys = record.get("blood_pressure_systolic")
    if bp_sys is not None:
        if bp_sys > 180:
            alerts.append(f"BP systolic elevated: {bp_sys} mmHg")
        elif bp_sys < 90:
            alerts.append(f"BP systolic low: {bp_sys} mmHg")
    
    o2_sat = record.get("oxygen_saturation")
    if o2_sat is not None and o2_sat < 92:
        alerts.append(f"O2 saturation low: {o2_sat}%")
    
    has_alerts = len(alerts) > 0
    alert_details = "; ".join(alerts) if alerts else None
    
    return has_alerts, alert_details


def _next_mrn(store: dict[str, Any]) -> str:
    count = len(store["patients"])
    return f"MRN-{count + 1:06d}"


# Bed Functions
def create_bed(store: dict[str, Any], data: BedCreate) -> Optional[dict]:
    # Check for unique bed_number
    for bed in store["beds"].values():
        if bed["bed_number"] == data.bed_number:
            return None
    
    # Verify patient exists if provided
    if data.patient_id:
        if data.patient_id not in store["patients"]:
            return {"error": "Patient not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    # Set status to occupied if patient assigned
    if data.patient_id:
        record["status"] = "occupied"
    
    # Add patient_name
    record["patient_name"] = _get_patient_name(store, data.patient_id) if data.patient_id else None
    
    store["beds"][record_id] = record
    
    # Update patient's bed_id if patient assigned
    if data.patient_id and data.patient_id in store["patients"]:
        store["patients"][data.patient_id]["bed_id"] = record_id
        store["patients"][data.patient_id]["updated_at"] = now
    
    return record


def list_beds(store: dict[str, Any], status: str = None, ward: str = None, 
              is_isolation: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["beds"].values())
    
    # Update patient names
    for item in items:
        item["patient_name"] = _get_patient_name(store, item.get("patient_id")) if item.get("patient_id") else None
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if ward:
        items = [i for i in items if i.get("ward") == ward]
    
    if is_isolation is not None:
        items = [i for i in items if i.get("is_isolation") == is_isolation]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_bed(store: dict[str, Any], bed_id: str) -> Optional[dict]:
    record = store["beds"].get(bed_id)
    if record:
        record["patient_name"] = _get_patient_name(store, record.get("patient_id")) if record.get("patient_id") else None
    return record


def update_bed(store: dict[str, Any], bed_id: str, data: BedUpdate) -> Optional[dict]:
    record = store["beds"].get(bed_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify patient exists if provided
    if "patient_id" in update_data and update_data["patient_id"]:
        if update_data["patient_id"] not in store["patients"]:
            return {"error": "Patient not found"}
    
    now = datetime.utcnow()
    
    # Handle patient assignment change
    old_patient_id = record.get("patient_id")
    new_patient_id = update_data.get("patient_id")
    
    if "patient_id" in update_data:
        # Release old patient's bed reference
        if old_patient_id and old_patient_id in store["patients"]:
            store["patients"][old_patient_id]["bed_id"] = None
            store["patients"][old_patient_id]["updated_at"] = now
        
        # Assign new patient's bed reference
        if new_patient_id and new_patient_id in store["patients"]:
            store["patients"][new_patient_id]["bed_id"] = bed_id
            store["patients"][new_patient_id]["updated_at"] = now
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = now
    record["patient_name"] = _get_patient_name(store, record.get("patient_id")) if record.get("patient_id") else None
    
    return record


def delete_bed(store: dict[str, Any], bed_id: str) -> Optional[bool]:
    record = store["beds"].get(bed_id)
    if not record:
        return None
    
    if record.get("status") == "occupied":
        return False
    
    del store["beds"][bed_id]
    return True


def get_bed_stats(store: dict[str, Any]) -> dict:
    beds = list(store["beds"].values())
    total = len(beds)
    
    occupied = sum(1 for b in beds if b.get("status") == "occupied")
    vacant = sum(1 for b in beds if b.get("status") == "vacant")
    maintenance = sum(1 for b in beds if b.get("status") == "maintenance")
    reserved = sum(1 for b in beds if b.get("status") == "reserved")
    
    isolation_total = sum(1 for b in beds if b.get("is_isolation"))
    isolation_occupied = sum(1 for b in beds if b.get("is_isolation") and b.get("status") == "occupied")
    
    occupancy_rate = (occupied / total * 100) if total > 0 else 0.0
    
    return {
        "total_beds": total,
        "occupied": occupied,
        "vacant": vacant,
        "maintenance": maintenance,
        "reserved": reserved,
        "occupancy_rate": round(occupancy_rate, 2),
        "isolation_beds_total": isolation_total,
        "isolation_beds_occupied": isolation_occupied
    }


# Patient Functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    # Verify bed exists and is vacant if provided
    if data.bed_id:
        bed = store["beds"].get(data.bed_id)
        if not bed:
            return {"error": "Bed not found"}
        if bed.get("status") != "vacant":
            return {"error": "Bed is not available"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "mrn": _next_mrn(store),
        **data.model_dump(),
        "status": "admitted",
        "admission_date": now,
        "created_at": now,
        "updated_at": now,
    }
    
    record["bed_number"] = _get_bed_number(store, data.bed_id) if data.bed_id else None
    
    store["patients"][record_id] = record
    
    # Update bed if assigned
    if data.bed_id and data.bed_id in store["beds"]:
        store["beds"][data.bed_id]["patient_id"] = record_id
        store["beds"][data.bed_id]["status"] = "occupied"
        store["beds"][data.bed_id]["updated_at"] = now
    
    return record


def list_patients(store: dict[str, Any], status: str = None, search: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["patients"].values())
    
    # Update bed numbers
    for item in items:
        item["bed_number"] = _get_bed_number(store, item.get("bed_id")) if item.get("bed_id") else None
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("mrn", "").lower()]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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
        record["bed_number"] = _get_bed_number(store, record.get("bed_id")) if record.get("bed_id") else None
    return record


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store["patients"].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    now = datetime.utcnow()
    
    # Verify bed exists if provided
    if "bed_id" in update_data and update_data["bed_id"]:
        bed = store["beds"].get(update_data["bed_id"])
        if not bed:
            return {"error": "Bed not found"}
    
    # Handle bed assignment change
    old_bed_id = record.get("bed_id")
    new_bed_id = update_data.get("bed_id")
    
    if "bed_id" in update_data:
        # Release old bed
        if old_bed_id and old_bed_id in store["beds"]:
            store["beds"][old_bed_id]["patient_id"] = None
            store["beds"][old_bed_id]["status"] = "vacant"
            store["beds"][old_bed_id]["updated_at"] = now
        
        # Assign new bed
        if new_bed_id and new_bed_id in store["beds"]:
            store["beds"][new_bed_id]["patient_id"] = patient_id
            store["beds"][new_bed_id]["status"] = "occupied"
            store["beds"][new_bed_id]["updated_at"] = now
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = now
    record["bed_number"] = _get_bed_number(store, record.get("bed_id")) if record.get("bed_id") else None
    
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    record = store["patients"].get(patient_id)
    if not record:
        return False
    
    now = datetime.utcnow()
    
    # Release bed if assigned
    bed_id = record.get("bed_id")
    if bed_id and bed_id in store["beds"]:
        store["beds"][bed_id]["patient_id"] = None
        store["beds"][bed_id]["status"] = "vacant"
        store["beds"][bed_id]["updated_at"] = now
    
    # Soft delete - set status to discharged
    record["status"] = "discharged"
    record["bed_id"] = None
    record["updated_at"] = now
    
    return True


# Medication Functions
def create_medication(store: dict[str, Any], data: MedicationCreate) -> dict:
    # Verify patient exists
    if data.patient_id not in store["patients"]:
        return {"error": "Patient not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "scheduled",
        "administered_time": None,
        "administered_by": None,
        "created_at": now,
        "updated_at": now,
    }
    
    record["patient_name"] = _get_patient_name(store, data.patient_id)
    
    store["medications"][record_id] = record
    return record


def list_medications(store: dict[str, Any], patient_id: str = None, status: str = None,
                     date_filter: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["medications"].values())
    
    # Update patient names
    for item in items:
        item["patient_name"] = _get_patient_name(store, item.get("patient_id"))
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_filter:
        try:
            filter_date = datetime.strptime(date_filter, "%Y-%m-%d").date()
            items = [i for i in items if i.get("scheduled_time") and 
                     i["scheduled_time"].date() == filter_date]
        except ValueError:
            pass
    
    items.sort(key=lambda i: i.get("scheduled_time") or datetime.min)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_medication(store: dict[str, Any], medication_id: str) -> Optional[dict]:
    record = store["medications"].get(medication_id)
    if record:
        record["patient_name"] = _get_patient_name(store, record.get("patient_id"))
    return record


def update_medication(store: dict[str, Any], medication_id: str, data: MedicationUpdate) -> Optional[dict]:
    record = store["medications"].get(medication_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Set administered_time when status becomes administered
    if update_data.get("status") == "administered" and not update_data.get("administered_time"):
        update_data["administered_time"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["patient_name"] = _get_patient_name(store, record.get("patient_id"))
    
    return record


def delete_medication(store: dict[str, Any], medication_id: str) -> Optional[bool]:
    record = store["medications"].get(medication_id)
    if not record:
        return None
    
    if record.get("status") != "scheduled":
        return False
    
    del store["medications"][medication_id]
    return True


# Round Functions
def create_round(store: dict[str, Any], data: RoundCreate) -> dict:
    # Verify patient exists
    if data.patient_id not in store["patients"]:
        return {"error": "Patient not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    has_alerts, alert_details = _calculate_alerts(record)
    record["has_alerts"] = has_alerts
    record["alert_details"] = alert_details
    record["patient_name"] = _get_patient_name(store, data.patient_id)
    
    store["rounds"][record_id] = record
    return record


def list_rounds(store: dict[str, Any], patient_id: str = None, nurse_id: str = None,
                date_filter: str = None, has_alerts: bool = None, 
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store["rounds"].values())
    
    # Update patient names and recalculate alerts
    for item in items:
        item["patient_name"] = _get_patient_name(store, item.get("patient_id"))
        alerts = _calculate_alerts(item)
        item["has_alerts"] = alerts[0]
        item["alert_details"] = alerts[1]
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if date_filter:
        try:
            filter_date = datetime.strptime(date_filter, "%Y-%m-%d").date()
            items = [i for i in items if i.get("round_time") and 
                     i["round_time"].date() == filter_date]
        except ValueError:
            pass
    
    if has_alerts is not None:
        items = [i for i in items if i.get("has_alerts") == has_alerts]
    
    items.sort(key=lambda i: i.get("round_time") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_round(store: dict[str, Any], round_id: str) -> Optional[dict]:
    record = store["rounds"].get(round_id)
    if record:
        record["patient_name"] = _get_patient_name(store, record.get("patient_id"))
        alerts = _calculate_alerts(record)
        record["has_alerts"] = alerts[0]
        record["alert_details"] = alerts[1]
    return record


def update_round(store: dict[str, Any], round_id: str, data: RoundUpdate) -> Optional[dict]:
    record = store["rounds"].get(round_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    has_alerts, alert_details = _calculate_alerts(record)
    record["has_alerts"] = has_alerts
    record["alert_details"] = alert_details
    record["patient_name"] = _get_patient_name(store, record.get("patient_id"))
    
    return record


def delete_round(store: dict[str, Any], round_id: str) -> bool:
    if round_id not in store["rounds"]:
        return False
    del store["rounds"][round_id]
    return True


# Discharge Functions
def create_discharge(store: dict[str, Any], data: DischargeCreate) -> dict:
    # Verify patient exists
    if data.patient_id not in store["patients"]:
        return {"error": "Patient not found"}
    
    # Check for existing discharge for patient
    for discharge in store["discharges"].values():
        if discharge.get("patient_id") == data.patient_id and discharge.get("status") not in ["completed", "cancelled"]:
            return {"error": "Patient already has an active discharge plan"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "actual_date": None,
        "medication_reconciled": False,
        "insurance_cleared": False,
        "transport_arranged": False,
        "discharge_summary": None,
        "created_at": now,
        "updated_at": now,
    }
    
    record["patient_name"] = _get_patient_name(store, data.patient_id)
    
    store["discharges"][record_id] = record
    
    # Update patient status to pending_discharge
    if data.patient_id in store["patients"]:
        store["patients"][data.patient_id]["status"] = "pending_discharge"
        store["patients"][data.patient_id]["updated_at"] = now
    
    return record


def list_discharges(store: dict[str, Any], patient_id: str = None, status: str = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["discharges"].values())
    
    # Update patient names
    for item in items:
        item["patient_name"] = _get_patient_name(store, item.get("patient_id"))
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("planned_date") or date.min)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_discharge(store: dict[str, Any], discharge_id: str) -> Optional[dict]:
    record = store["discharges"].get(discharge_id)
    if record:
        record["patient_name"] = _get_patient_name(store, record.get("patient_id"))
    return record


def update_discharge(store: dict[str, Any], discharge_id: str, data: DischargeUpdate) -> Optional[dict]:
    record = store["discharges"].get(discharge_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    now = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = now
    
    # Handle status changes
    if record.get("status") == "completed":
        if not record.get("actual_date"):
            record["actual_date"] = date.today()
        
        patient_id = record.get("patient_id")
        if patient_id and patient_id in store["patients"]:
            patient = store["patients"][patient_id]
            patient["status"] = "discharged"
            patient["updated_at"] = now
            
            # Release bed
            bed_id = patient.get("bed_id")
            if bed_id and bed_id in store["beds"]:
                store["beds"][bed_id]["patient_id"] = None
                store["beds"][bed_id]["status"] = "vacant"
                store["beds"][bed_id]["updated_at"] = now
            
            patient["bed_id"] = None
    
    record["patient_name"] = _get_patient_name(store, record.get("patient_id"))
    
    return record


def delete_discharge(store: dict[str, Any], discharge_id: str) -> bool:
    record = store["discharges"].get(discharge_id)
    if not record:
        return False
    
    now = datetime.utcnow()
    
    # Reset patient status to admitted
    patient_id = record.get("patient_id")
    if patient_id and patient_id in store["patients"]:
        store["patients"][patient_id]["status"] = "admitted"
        store["patients"][patient_id]["updated_at"] = now
    
    del store["discharges"][discharge_id]
    return True


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["beds"]:
        return  # Already seeded
    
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
        "ward": "ICU",
        "room_number": "101",
        "status": "vacant",
        "is_isolation": True,
        "patient_id": None,
        "patient_name": None,
        "notes": "Isolation room with negative pressure",
        "created_at": now,
        "updated_at": now
    }
    
    store["beds"][bed2_id] = {
        "id": bed2_id,
        "bed_number": "MED-201A",
        "ward": "Medical",
        "room_number": "201",
        "status": "vacant",
        "is_isolation": False,
        "patient_id": None,
        "patient_name": None,
        "notes": None,
        "created_at": now,
        "updated_at": now
    }
    
    store["beds"][bed3_id] = {
        "id": bed3_id,
        "bed_number": "MED-201B",
        "ward": "Medical",
        "room_number": "201",
        "status": "vacant",
        "is_isolation": False,
        "patient_id": None,
        "patient_name": None,
        "notes": None,
        "created_at": now,
        "updated_at": now
    }
    
    store["beds"][bed4_id] = {
        "id": bed4_id,
        "bed_number": "SURG-301",
        "ward": "Surgical",
        "room_number": "301",
        "status": "maintenance",
        "is_isolation": False,
        "patient_id": None,
        "patient_name": None,
        "notes": "Bed rail repair scheduled",
        "created_at": now,
        "updated_at": now
    }
    
    store["beds"][bed5_id] = {
        "id": bed5_id,
        "bed_number": "PED-401",
        "ward": "Pediatrics",
        "room_number": "401",
        "status": "vacant",
        "is_isolation": False,
        "patient_id": None,
        "patient_name": None,
        "notes": None,
        "created_at": now,
        "updated_at": now
    }
    
    # Create patients
    patient1_id = str(uuid.uuid4())
    patient2_id = str(uuid.uuid4())
    patient3_id = str(uuid.uuid4())
    patient4_id = str(uuid.uuid4())
    
    store["patients"][patient1_id] = {
        "id": patient1_id,
        "mrn": "MRN-000001",
        "first_name": "John",
        "last_name": "Smith",
        "date_of_birth": date(1965, 3, 15),
        "gender": "male",
        "status": "admitted",
        "admission_date": now - timedelta(days=3),
        "diagnosis": "Acute pneumonia with respiratory distress",
        "allergies": "Penicillin, Sulfa drugs",
        "acuity_level": 4,
        "attending_physician": "Dr. Sarah Johnson",
        "bed_id": bed1_id,
        "bed_number": "ICU-101",
        "created_at": now - timedelta(days=3),
        "updated_at": now
    }
    store["beds"][bed1_id]["patient_id"] = patient1_id
    store["beds"][bed1_id]["patient_name"] = "John Smith"
    store["beds"][bed1_id]["status"] = "occupied"
    
    store["patients"][patient2_id] = {
        "id": patient2_id,
        "mrn": "MRN-000002",
        "first_name": "Maria",
        "last_name": "Garcia",
        "date_of_birth": date(1978, 7, 22),
        "gender": "female",
        "status": "admitted",
        "admission_date": now - timedelta(days=1),
        "diagnosis": "Type 2 diabetes with hyperglycemic crisis",
        "allergies": None,
        "acuity_level": 3,
        "attending_physician": "Dr. Michael Chen",
        "bed_id": bed2_id,
        "bed_number": "MED-201A",
        "created_at": now - timedelta(days=1),
        "updated_at": now
    }
    store["beds"][bed2_id]["patient_id"] = patient2_id
    store["beds"][bed2_id]["patient_name"] = "Maria Garcia"
    store["beds"][bed2_id]["status"] = "occupied"
    
    store["patients"][patient3_id] = {
        "id": patient3_id,
        "mrn": "MRN-000003",
        "first_name": "Robert",
        "last_name": "Williams",
        "date_of_birth": date(1952, 11, 8),
        "gender": "male",
        "status": "pending_discharge",
        "admission_date": now - timedelta(days=5),
        "diagnosis": "Hip replacement surgery - post-operative recovery",
        "allergies": "Latex",
        "acuity_level": 2,
        "attending_physician": "Dr. Emily Rodriguez",
        "bed_id": bed3_id,
        "bed_number": "MED-201B",
        "created_at": now - timedelta(days=5),
        "updated_at": now
    }
    store["beds"][bed3_id]["patient_id"] = patient3_id
    store["beds"][bed3_id]["patient_name"] = "Robert Williams"
    store["beds"][bed3_id]["status"] = "occupied"
    
    store["patients"][patient4_id] = {
        "id": patient4_id,
        "mrn": "MRN-000004",
        "first_name": "Emily",
        "last_name": "Thompson",
        "date_of_birth": date(2015, 4, 12),
        "gender": "female",
        "status": "admitted",
        "admission_date": now - timedelta(hours=12),
        "diagnosis": "Acute appendicitis - pre-operative",
        "allergies": None,
        "acuity_level": 3,
        "attending_physician": "Dr. James Wilson",
        "bed_id": bed5_id,
        "bed_number": "PED-401",
        "created_at": now - timedelta(hours=12),
        "updated_at": now
    }
    store["beds"][bed5_id]["patient_id"] = patient4_id
    store["beds"][bed5_id]["patient_name"] = "Emily Thompson"
    store["beds"][bed5_id]["status"] = "occupied"
    
    # Create medications
    med1_id = str(uuid.uuid4())
    med2_id = str(uuid.uuid4())
    med3_id = str(uuid.uuid4())
    med4_id = str(uuid.uuid4())
    med5_id = str(uuid.uuid4())
    
    store["medications"][med1_id] = {
        "id": med1_id,
        "patient_id": patient1_id,
        "patient_name": "John Smith",
        "drug_name": "Azithromycin",
        "dosage": "500mg",
        "route": "iv",
        "scheduled_time": now + timedelta(hours=2),
        "administered_time": None,
        "status": "scheduled",
        "administered_by": None,
        "notes": "Administer over 1 hour",
        "is_controlled": False,
        "created_at": now,
        "updated_at": now
    }
    
    store["medications"][med2_id] = {
        "id": med2_id,
        "patient_id": patient1_id,
        "patient_name": "John Smith",
        "drug_name": "Morphine",
        "dosage": "2mg",
        "route": "iv",
        "scheduled_time": now - timedelta(hours=4),
        "administered_time": now - timedelta(hours=4),
        "status": "administered",
        "administered_by": "Nurse Patricia Brown",
        "notes": "PRN for pain",
        "is_controlled": True,
        "created_at": now - timedelta(hours=6),
        "updated_at": now - timedelta(hours=4)
    }
    
    store["medications"][med3_id] = {
        "id": med3_id,
        "patient_id": patient2_id,
        "patient_name": "Maria Garcia",
        "drug_name": "Insulin Regular",
        "dosage": "10 units",
        "route": "subcutaneous",
        "scheduled_time": now + timedelta(hours=1),
        "administered_time": None,
        "status": "scheduled",
        "administered_by": None,
        "notes": "Check blood glucose before administration",
        "is_controlled": False,
        "created_at": now,
        "updated_at": now
    }
    
    store["medications"][med4_id] = {
        "id": med4_id,
        "patient_id": patient3_id,
        "patient_name": "Robert Williams",
        "drug_name": "Oxycodone",
        "dosage": "5mg",
        "route": "oral",
        "scheduled_time": now + timedelta(hours=4),
        "administered_time": None,
        "status": "scheduled",
        "administered_by": None,
        "notes": None,
        "is_controlled": True,
        "created_at": now,
        "updated_at": now
    }
    
    store["medications"][med5_id] = {
        "id": med5_id,
        "patient_id": patient4_id,
        "patient_name": "Emily Thompson",
        "drug_name": "Cefazolin",
        "dosage": "1g",
        "route": "iv",
        "scheduled_time": now - timedelta(hours=1),
        "administered_time": None,
        "status": "scheduled",
        "administered_by": None,
        "notes": "Pre-operative antibiotic",
        "is_controlled": False,
        "created_at": now - timedelta(hours=2),
        "updated_at": now
    }
    
    # Create rounds
    round1_id = str(uuid.uuid4())
    round2_id = str(uuid.uuid4())
    round3_id = str(uuid.uuid4())
    round4_id = str(uuid.uuid4())
    
    store["rounds"][round1_id] = {
        "id": round1_id,
        "patient_id": patient1_id,
        "patient_name": "John Smith",
        "nurse_name": "Nurse Patricia Brown",
        "round_time": now - timedelta(hours=2),
        "temperature": 102.1,
        "blood_pressure_systolic": 145,
        "blood_pressure_diastolic": 88,
        "heart_rate": 98,
        "respiratory_rate": 22,
        "oxygen_saturation": 91,
        "pain_level": 4,
        "assessment_notes": "Patient alert but fatigued. Breath sounds diminished in lower lobes. O2 increased to 4L NC.",
        "has_alerts": True,
        "alert_details": "Temperature elevated: 102.1°F; O2 saturation low: 91%",
        "created_at": now - timedelta(hours=2),
        "updated_at": now - timedelta(hours=2)
    }
    
    store["rounds"][round2_id] = {
        "id": round2_id,
        "patient_id": patient2_id,
        "patient_name": "Maria Garcia",
        "nurse_name": "Nurse David Kim",
        "round_time": now - timedelta(hours=1),
        "temperature": 98.6,
        "blood_pressure_systolic": 132,
        "blood_pressure_diastolic": 78,
        "heart_rate": 82,
        "respiratory_rate": 16,
        "oxygen_saturation": 98,
        "pain_level": 2,
        "assessment_notes": "Blood glucose 185. Patient tolerating diet well. Ambulating in hallway.",
        "has_alerts": False,
        "alert_details": None,
        "created_at": now - timedelta(hours=1),
        "updated_at": now - timedelta(hours=1)
    }
    
    store["rounds"][round3_id] = {
        "id": round3_id,
        "patient_id": patient3_id,
        "patient_name": "Robert Williams",
        "nurse_name": "Nurse Jennifer Martinez",
        "round_time": now - timedelta(hours=3),
        "temperature": 99.2,
        "blood_pressure_systolic": 128,
        "blood_pressure_diastolic": 72,
        "heart_rate": 76,
        "respiratory_rate": 14,
        "oxygen_saturation": 97,
        "pain_level": 5,
        "assessment_notes": "Surgical site clean and dry. Physical therapy completed morning session. Ready for discharge pending MD evaluation.",
        "has_alerts": False,
        "alert_details": None,
        "created_at": now - timedelta(hours=3),
        "updated_at": now - timedelta(hours=3)
    }
    
    store["rounds"][round4_id] = {
        "id": round4_id,
        "patient_id": patient4_id,
        "patient_name": "Emily Thompson",
        "nurse_name": "Nurse Amanda Lee",
        "round_time": now - timedelta(minutes=30),
        "temperature": 100.8,
        "blood_pressure_systolic": 110,
        "blood_pressure_diastolic": 65,
        "heart_rate": 105,
        "respiratory_rate": 20,
        "oxygen_saturation": 99,
        "pain_level": 7,
        "assessment_notes": "Patient in moderate distress with RLQ pain. NPO maintained. OR notified for surgical prep.",
        "has_alerts": False,
        "alert_details": None,
        "created_at": now - timedelta(minutes=30),
        "updated_at": now - timedelta(minutes=30)
    }
    
    # Create discharges
    discharge1_id = str(uuid.uuid4())
    
    store["discharges"][discharge1_id] = {
        "id": discharge1_id,
        "patient_id": patient3_id,
        "patient_name": "Robert Williams",
        "status": "pending",
        "planned_date": date.today() + timedelta(days=1),
        "actual_date": None,
        "discharge_diagnosis": "Status post total hip arthroplasty - recovering well",
        "discharge_instructions": "Physical therapy 3x weekly. Weight bearing as tolerated. No driving for 2 weeks. Call if fever >101°F, increased pain, or wound drainage.",
        "follow_up_appointment": date.today() + timedelta(days=14),
        "medication_reconciled": True,
        "insurance_cleared": True,
        "transport_arranged": False,
        "discharge_summary": None,
        "created_at": now - timedelta(hours=6),
        "updated_at": now - timedelta(hours=6)
    }