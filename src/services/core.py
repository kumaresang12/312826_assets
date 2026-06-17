import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    BedCreate, BedUpdate,
    PatientCreate, PatientUpdate,
    MedicationCreate, MedicationUpdate, MedicationAdminister,
    RoundCreate, RoundUpdate,
    DischargeCreate, DischargeUpdate
)


# Bed Functions
def create_bed(store: dict[str, Any], data: BedCreate) -> Optional[dict]:
    # Check bed_number uniqueness
    for bed in store["beds"].values():
        if bed["bed_number"] == data.bed_number:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "patient_id": None,
        "patient_name": None,
        "created_at": now,
        "updated_at": now,
    }
    store["beds"][record_id] = record
    return record


def list_beds(store: dict[str, Any], status: str = None, ward: str = None,
              is_isolation: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["beds"].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    if ward:
        items = [i for i in items if i.get("ward") == ward]
    if is_isolation is not None:
        items = [i for i in items if i.get("is_isolation") == is_isolation]
    
    # Update patient names
    for item in items:
        if item.get("patient_id"):
            patient = store["patients"].get(item["patient_id"])
            if patient:
                item["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    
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
    if record and record.get("patient_id"):
        patient = store["patients"].get(record["patient_id"])
        if patient:
            record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    return record


def update_bed(store: dict[str, Any], bed_id: str, data: BedUpdate) -> Optional[Any]:
    record = store["beds"].get(bed_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate patient_id if provided
    if "patient_id" in update_data and update_data["patient_id"]:
        if update_data["patient_id"] not in store["patients"]:
            return "patient_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Update patient_name
    if record.get("patient_id"):
        patient = store["patients"].get(record["patient_id"])
        if patient:
            record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    else:
        record["patient_name"] = None
    
    return record


def delete_bed(store: dict[str, Any], bed_id: str) -> Optional[Any]:
    if bed_id not in store["beds"]:
        return None
    
    bed = store["beds"][bed_id]
    if bed.get("patient_id"):
        return "has_patient"
    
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
def create_patient(store: dict[str, Any], data: PatientCreate) -> Any:
    # Check MRN uniqueness
    for patient in store["patients"].values():
        if patient["medical_record_number"] == data.medical_record_number:
            return "mrn_exists"
    
    # Validate bed_id if provided
    if data.bed_id:
        bed = store["beds"].get(data.bed_id)
        if not bed:
            return "bed_not_found"
        if bed.get("status") != "vacant":
            return "bed_not_vacant"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "full_name": f"{data.first_name} {data.last_name}",
        "status": "admitted",
        "admission_date": now,
        "bed_number": None,
        "ward": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Assign bed if provided
    if data.bed_id:
        bed = store["beds"][data.bed_id]
        bed["status"] = "occupied"
        bed["patient_id"] = record_id
        bed["patient_name"] = record["full_name"]
        bed["updated_at"] = now
        record["bed_number"] = bed["bed_number"]
        record["ward"] = bed["ward"]
    
    store["patients"][record_id] = record
    return record


def list_patients(store: dict[str, Any], search: str = None, status: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["patients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("medical_record_number", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Update bed info
    for item in items:
        item["full_name"] = f"{item['first_name']} {item['last_name']}"
        if item.get("bed_id"):
            bed = store["beds"].get(item["bed_id"])
            if bed:
                item["bed_number"] = bed["bed_number"]
                item["ward"] = bed["ward"]
    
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
        record["full_name"] = f"{record['first_name']} {record['last_name']}"
        if record.get("bed_id"):
            bed = store["beds"].get(record["bed_id"])
            if bed:
                record["bed_number"] = bed["bed_number"]
                record["ward"] = bed["ward"]
    return record


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[Any]:
    record = store["patients"].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    now = datetime.utcnow()
    
    # Handle bed change
    if "bed_id" in update_data:
        new_bed_id = update_data["bed_id"]
        old_bed_id = record.get("bed_id")
        
        if new_bed_id != old_bed_id:
            # Validate new bed if provided
            if new_bed_id:
                new_bed = store["beds"].get(new_bed_id)
                if not new_bed:
                    return "bed_not_found"
                if new_bed.get("status") != "vacant":
                    return "bed_not_vacant"
            
            # Release old bed
            if old_bed_id:
                old_bed = store["beds"].get(old_bed_id)
                if old_bed:
                    old_bed["status"] = "vacant"
                    old_bed["patient_id"] = None
                    old_bed["patient_name"] = None
                    old_bed["updated_at"] = now
            
            # Assign new bed
            if new_bed_id:
                new_bed = store["beds"][new_bed_id]
                new_bed["status"] = "occupied"
                new_bed["patient_id"] = patient_id
                new_bed["patient_name"] = f"{record['first_name']} {record['last_name']}"
                new_bed["updated_at"] = now
                record["bed_number"] = new_bed["bed_number"]
                record["ward"] = new_bed["ward"]
            else:
                record["bed_number"] = None
                record["ward"] = None
    
    for field, value in update_data.items():
        record[field] = value
    
    record["full_name"] = f"{record['first_name']} {record['last_name']}"
    record["updated_at"] = now
    
    return record


# Medication Functions
def create_medication(store: dict[str, Any], data: MedicationCreate) -> Any:
    # Validate patient_id
    patient = store["patients"].get(data.patient_id)
    if not patient:
        return "patient_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "patient_name": f"{patient['first_name']} {patient['last_name']}",
        "status": "scheduled",
        "administered_by": None,
        "administered_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["medications"][record_id] = record
    return record


def list_medications(store: dict[str, Any], search: str = None, patient_id: str = None,
                     status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["medications"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("drug_name", "").lower()]
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Update patient names
    for item in items:
        patient = store["patients"].get(item.get("patient_id"))
        if patient:
            item["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    
    items.sort(key=lambda i: i.get("scheduled_time") or datetime.min, reverse=True)
    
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
        patient = store["patients"].get(record.get("patient_id"))
        if patient:
            record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    return record


def update_medication(store: dict[str, Any], medication_id: str, data: MedicationUpdate) -> Optional[dict]:
    record = store["medications"].get(medication_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    patient = store["patients"].get(record.get("patient_id"))
    if patient:
        record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    
    return record


def delete_medication(store: dict[str, Any], medication_id: str) -> bool:
    if medication_id not in store["medications"]:
        return False
    del store["medications"][medication_id]
    return True


def administer_medication(store: dict[str, Any], medication_id: str, data: MedicationAdminister) -> Optional[Any]:
    record = store["medications"].get(medication_id)
    if not record:
        return None
    
    if record.get("status") == "administered":
        return "already_administered"
    
    if record.get("status") == "held":
        return "held"
    
    now = datetime.utcnow()
    record["status"] = "administered"
    record["administered_by"] = data.administered_by
    record["administered_at"] = data.administered_at or now
    record["updated_at"] = now
    
    patient = store["patients"].get(record.get("patient_id"))
    if patient:
        record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    
    return record


# Round Functions
def create_round(store: dict[str, Any], data: RoundCreate) -> Any:
    # Validate patient_id
    patient = store["patients"].get(data.patient_id)
    if not patient:
        return "patient_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    bp_systolic = data.blood_pressure_systolic
    bp_diastolic = data.blood_pressure_diastolic
    blood_pressure = None
    if bp_systolic is not None and bp_diastolic is not None:
        blood_pressure = f"{bp_systolic}/{bp_diastolic}"
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "patient_name": f"{patient['first_name']} {patient['last_name']}",
        "blood_pressure": blood_pressure,
        "round_time": now,
        "created_at": now,
        "updated_at": now,
    }
    store["rounds"][record_id] = record
    return record


def list_rounds(store: dict[str, Any], patient_id: str = None, nurse_name: str = None,
                date_from: date = None, date_to: date = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store["rounds"].values())
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if nurse_name:
        nurse_lower = nurse_name.lower()
        items = [i for i in items if nurse_lower in i.get("nurse_name", "").lower()]
    
    if date_from:
        items = [i for i in items if i.get("round_time") and i["round_time"].date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("round_time") and i["round_time"].date() <= date_to]
    
    # Update patient names and blood pressure
    for item in items:
        patient = store["patients"].get(item.get("patient_id"))
        if patient:
            item["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
        
        bp_sys = item.get("blood_pressure_systolic")
        bp_dia = item.get("blood_pressure_diastolic")
        if bp_sys is not None and bp_dia is not None:
            item["blood_pressure"] = f"{bp_sys}/{bp_dia}"
        else:
            item["blood_pressure"] = None
    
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
        patient = store["patients"].get(record.get("patient_id"))
        if patient:
            record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
        
        bp_sys = record.get("blood_pressure_systolic")
        bp_dia = record.get("blood_pressure_diastolic")
        if bp_sys is not None and bp_dia is not None:
            record["blood_pressure"] = f"{bp_sys}/{bp_dia}"
        else:
            record["blood_pressure"] = None
    return record


def update_round(store: dict[str, Any], round_id: str, data: RoundUpdate) -> Optional[dict]:
    record = store["rounds"].get(round_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Update blood pressure
    bp_sys = record.get("blood_pressure_systolic")
    bp_dia = record.get("blood_pressure_diastolic")
    if bp_sys is not None and bp_dia is not None:
        record["blood_pressure"] = f"{bp_sys}/{bp_dia}"
    else:
        record["blood_pressure"] = None
    
    patient = store["patients"].get(record.get("patient_id"))
    if patient:
        record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    
    return record


def delete_round(store: dict[str, Any], round_id: str) -> bool:
    if round_id not in store["rounds"]:
        return False
    del store["rounds"][round_id]
    return True


# Discharge Functions
def create_discharge(store: dict[str, Any], data: DischargeCreate) -> Any:
    # Validate patient_id
    patient = store["patients"].get(data.patient_id)
    if not patient:
        return "patient_not_found"
    
    # Check if discharge already exists for patient
    for discharge in store["discharges"].values():
        if discharge.get("patient_id") == data.patient_id:
            return "discharge_exists"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "patient_name": f"{patient['first_name']} {patient['last_name']}",
        "actual_discharge_date": None,
        "status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    store["discharges"][record_id] = record
    return record


def list_discharges(store: dict[str, Any], patient_id: str = None, status: str = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["discharges"].values())
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Update patient names
    for item in items:
        patient = store["patients"].get(item.get("patient_id"))
        if patient:
            item["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    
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


def get_discharge(store: dict[str, Any], discharge_id: str) -> Optional[dict]:
    record = store["discharges"].get(discharge_id)
    if record:
        patient = store["patients"].get(record.get("patient_id"))
        if patient:
            record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    return record


def update_discharge(store: dict[str, Any], discharge_id: str, data: DischargeUpdate) -> Optional[dict]:
    record = store["discharges"].get(discharge_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    patient = store["patients"].get(record.get("patient_id"))
    if patient:
        record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    
    return record


def delete_discharge(store: dict[str, Any], discharge_id: str) -> bool:
    if discharge_id not in store["discharges"]:
        return False
    del store["discharges"][discharge_id]
    return True


def complete_discharge(store: dict[str, Any], discharge_id: str) -> Optional[Any]:
    record = store["discharges"].get(discharge_id)
    if not record:
        return None
    
    # Check requirements
    if not record.get("medication_reconciliation_complete") or not record.get("insurance_cleared"):
        return "not_ready"
    
    now = datetime.utcnow()
    today = date.today()
    
    record["status"] = "completed"
    record["actual_discharge_date"] = today
    record["updated_at"] = now
    
    # Update patient
    patient_id = record.get("patient_id")
    if patient_id:
        patient = store["patients"].get(patient_id)
        if patient:
            patient["status"] = "discharged"
            patient["updated_at"] = now
            
            # Release bed
            bed_id = patient.get("bed_id")
            if bed_id:
                bed = store["beds"].get(bed_id)
                if bed:
                    bed["status"] = "vacant"
                    bed["patient_id"] = None
                    bed["patient_name"] = None
                    bed["updated_at"] = now
                
                patient["bed_id"] = None
                patient["bed_number"] = None
                patient["ward"] = None
            
            record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    
    return record


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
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
        "notes": "Negative pressure room",
        "patient_id": None,
        "patient_name": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["beds"][bed2_id] = {
        "id": bed2_id,
        "bed_number": "MED-201",
        "ward": "Medical",
        "room_number": "201",
        "status": "vacant",
        "is_isolation": False,
        "notes": None,
        "patient_id": None,
        "patient_name": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["beds"][bed3_id] = {
        "id": bed3_id,
        "bed_number": "MED-202",
        "ward": "Medical",
        "room_number": "202",
        "status": "vacant",
        "is_isolation": False,
        "notes": None,
        "patient_id": None,
        "patient_name": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["beds"][bed4_id] = {
        "id": bed4_id,
        "bed_number": "SURG-301",
        "ward": "Surgical",
        "room_number": "301",
        "status": "maintenance",
        "is_isolation": False,
        "notes": "Bed rail replacement scheduled",
        "patient_id": None,
        "patient_name": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["beds"][bed5_id] = {
        "id": bed5_id,
        "bed_number": "ICU-102",
        "ward": "ICU",
        "room_number": "102",
        "status": "vacant",
        "is_isolation": True,
        "notes": None,
        "patient_id": None,
        "patient_name": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create patients
    patient1_id = str(uuid.uuid4())
    patient2_id = str(uuid.uuid4())
    patient3_id = str(uuid.uuid4())
    
    admission_date1 = now - timedelta(days=3)
    admission_date2 = now - timedelta(days=1)
    admission_date3 = now - timedelta(days=5)
    
    store["patients"][patient1_id] = {
        "id": patient1_id,
        "first_name": "John",
        "last_name": "Smith",
        "full_name": "John Smith",
        "date_of_birth": date(1965, 3, 15),
        "medical_record_number": "MRN-001234",
        "admission_diagnosis": "Pneumonia with respiratory distress",
        "allergies": "Penicillin, Sulfa drugs",
        "bed_id": bed1_id,
        "bed_number": "ICU-101",
        "ward": "ICU",
        "acuity_level": 4,
        "status": "admitted",
        "admission_date": admission_date1,
        "created_at": admission_date1,
        "updated_at": now,
    }
    
    # Update bed1 with patient
    store["beds"][bed1_id]["status"] = "occupied"
    store["beds"][bed1_id]["patient_id"] = patient1_id
    store["beds"][bed1_id]["patient_name"] = "John Smith"
    
    store["patients"][patient2_id] = {
        "id": patient2_id,
        "first_name": "Maria",
        "last_name": "Garcia",
        "full_name": "Maria Garcia",
        "date_of_birth": date(1978, 7, 22),
        "medical_record_number": "MRN-001235",
        "admission_diagnosis": "Post-operative recovery - appendectomy",
        "allergies": None,
        "bed_id": bed2_id,
        "bed_number": "MED-201",
        "ward": "Medical",
        "acuity_level": 2,
        "status": "pending_discharge",
        "admission_date": admission_date2,
        "created_at": admission_date2,
        "updated_at": now,
    }
    
    # Update bed2 with patient
    store["beds"][bed2_id]["status"] = "occupied"
    store["beds"][bed2_id]["patient_id"] = patient2_id
    store["beds"][bed2_id]["patient_name"] = "Maria Garcia"
    
    store["patients"][patient3_id] = {
        "id": patient3_id,
        "first_name": "Robert",
        "last_name": "Johnson",
        "full_name": "Robert Johnson",
        "date_of_birth": date(1950, 11, 8),
        "medical_record_number": "MRN-001236",
        "admission_diagnosis": "Congestive heart failure exacerbation",
        "allergies": "Aspirin",
        "bed_id": bed3_id,
        "bed_number": "MED-202",
        "ward": "Medical",
        "acuity_level": 3,
        "status": "admitted",
        "admission_date": admission_date3,
        "created_at": admission_date3,
        "updated_at": now,
    }
    
    # Update bed3 with patient
    store["beds"][bed3_id]["status"] = "occupied"
    store["beds"][bed3_id]["patient_id"] = patient3_id
    store["beds"][bed3_id]["patient_name"] = "Robert Johnson"
    
    # Create medications
    med1_id = str(uuid.uuid4())
    med2_id = str(uuid.uuid4())
    med3_id = str(uuid.uuid4())
    med4_id = str(uuid.uuid4())
    
    scheduled_time1 = now + timedelta(hours=2)
    scheduled_time2 = now + timedelta(hours=4)
    scheduled_time3 = now + timedelta(hours=1)
    scheduled_time4 = now - timedelta(hours=1)
    
    store["medications"][med1_id] = {
        "id": med1_id,
        "patient_id": patient1_id,
        "patient_name": "John Smith",
        "drug_name": "Azithromycin",
        "dose": "500mg",
        "route": "iv",
        "frequency": "Every 24 hours",
        "scheduled_time": scheduled_time1,
        "instructions": "Infuse over 60 minutes",
        "status": "scheduled",
        "is_controlled": False,
        "administered_by": None,
        "administered_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["medications"][med2_id] = {
        "id": med2_id,
        "patient_id": patient1_id,
        "patient_name": "John Smith",
        "drug_name": "Morphine Sulfate",
        "dose": "2mg",
        "route": "iv",
        "frequency": "Every 4 hours PRN",
        "scheduled_time": scheduled_time2,
        "instructions": "For pain level > 5",
        "status": "scheduled",
        "is_controlled": True,
        "administered_by": None,
        "administered_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["medications"][med3_id] = {
        "id": med3_id,
        "patient_id": patient2_id,
        "patient_name": "Maria Garcia",
        "drug_name": "Acetaminophen",
        "dose": "650mg",
        "route": "oral",
        "frequency": "Every 6 hours",
        "scheduled_time": scheduled_time3,
        "instructions": "With food",
        "status": "scheduled",
        "is_controlled": False,
        "administered_by": None,
        "administered_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["medications"][med4_id] = {
        "id": med4_id,
        "patient_id": patient3_id,
        "patient_name": "Robert Johnson",
        "drug_name": "Furosemide",
        "dose": "40mg",
        "route": "iv",
        "frequency": "Every 12 hours",
        "scheduled_time": scheduled_time4,
        "instructions": "Monitor electrolytes",
        "status": "administered",
        "is_controlled": False,
        "administered_by": "Nurse Sarah Williams",
        "administered_at": now - timedelta(minutes=30),
        "created_at": now - timedelta(hours=2),
        "updated_at": now - timedelta(minutes=30),
    }
    
    # Create rounds
    round1_id = str(uuid.uuid4())
    round2_id = str(uuid.uuid4())
    round3_id = str(uuid.uuid4())
    
    round_time1 = now - timedelta(hours=4)
    round_time2 = now - timedelta(hours=2)
    round_time3 = now - timedelta(hours=1)
    
    store["rounds"][round1_id] = {
        "id": round1_id,
        "patient_id": patient1_id,
        "patient_name": "John Smith",
        "nurse_name": "Nurse Emily Chen",
        "temperature": 101.2,
        "blood_pressure_systolic": 138,
        "blood_pressure_diastolic": 88,
        "blood_pressure": "138/88",
        "heart_rate": 92,
        "respiratory_rate": 22,
        "oxygen_saturation": 94,
        "pain_level": 4,
        "assessment_notes": "Patient alert and oriented. Breath sounds diminished in left lower lobe. Continuing oxygen therapy.",
        "abnormal_findings": True,
        "round_time": round_time1,
        "created_at": round_time1,
        "updated_at": round_time1,
    }
    
    store["rounds"][round2_id] = {
        "id": round2_id,
        "patient_id": patient2_id,
        "patient_name": "Maria Garcia",
        "nurse_name": "Nurse Sarah Williams",
        "temperature": 98.6,
        "blood_pressure_systolic": 118,
        "blood_pressure_diastolic": 72,
        "blood_pressure": "118/72",
        "heart_rate": 76,
        "respiratory_rate": 16,
        "oxygen_saturation": 99,
        "pain_level": 2,
        "assessment_notes": "Incision site clean and dry. Ambulated in hallway x2. Tolerating regular diet.",
        "abnormal_findings": False,
        "round_time": round_time2,
        "created_at": round_time2,
        "updated_at": round_time2,
    }
    
    store["rounds"][round3_id] = {
        "id": round3_id,
        "patient_id": patient3_id,
        "patient_name": "Robert Johnson",
        "nurse_name": "Nurse Emily Chen",
        "temperature": 98.2,
        "blood_pressure_systolic": 152,
        "blood_pressure_diastolic": 94,
        "blood_pressure": "152/94",
        "heart_rate": 88,
        "respiratory_rate": 20,
        "oxygen_saturation": 96,
        "pain_level": 0,
        "assessment_notes": "2+ pitting edema bilateral lower extremities. Daily weight: 182 lbs (down 3 lbs from admission). I/O monitored.",
        "abnormal_findings": True,
        "round_time": round_time3,
        "created_at": round_time3,
        "updated_at": round_time3,
    }
    
    # Create discharges
    discharge1_id = str(uuid.uuid4())
    
    store["discharges"][discharge1_id] = {
        "id": discharge1_id,
        "patient_id": patient2_id,
        "patient_name": "Maria Garcia",
        "planned_discharge_date": date.today() + timedelta(days=1),
        "actual_discharge_date": None,
        "discharge_destination": "home",
        "follow_up_instructions": "Follow up with surgeon in 2 weeks. Keep incision clean and dry. Call if signs of infection.",
        "medication_reconciliation_complete": True,
        "insurance_cleared": True,
        "status": "ready",
        "created_at": now - timedelta(hours=6),
        "updated_at": now,
    }