import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import PatientRequest, PatientUpdate, MedicationRequest, MedicationUpdate, VitalSignRequest, VitalSignUpdate
from src.database import get_store

# Collection keys
_PATIENTS_COLLECTION = "patients"
_MEDICATIONS_COLLECTION = "medications"
_VITAL_SIGNS_COLLECTION = "vital_signs"

# MRN counter for sequential patient IDs
_mrn_counter = 0

def _next_mrn() -> str:
    global _mrn_counter
    _mrn_counter += 1
    return f"MRN-{_mrn_counter:06d}"

def _check_email_unique(store: dict[str, Any], email: str, exclude_id: str = None) -> bool:
    """Check if email is unique across all patients."""
    if not email:
        return True
    
    for patient_id, patient in store[_PATIENTS_COLLECTION].items():
        if patient_id == exclude_id:
            continue
        if patient.get("email") and patient["email"].lower() == email.lower():
            return False
    return True

def _check_ndc_unique(store: dict[str, Any], ndc: str, exclude_id: str = None) -> bool:
    """Check if NDC is unique across all medications."""
    for med_id, medication in store[_MEDICATIONS_COLLECTION].items():
        if med_id == exclude_id:
            continue
        if medication.get("ndc") == ndc:
            return False
    return True

# Patient functions
def create_patient(store: dict[str, Any], data: PatientRequest) -> dict:
    # Check email uniqueness
    if data.email and not _check_email_unique(store, data.email):
        raise ValueError("Email address already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "mrn": _next_mrn(),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_PATIENTS_COLLECTION][record_id] = record
    return record

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[_PATIENTS_COLLECTION].get(patient_id)

def get_patients(store: dict[str, Any], search: str = None, status: str = None, 
                 room: str = None, sort_by: str = "name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PATIENTS_COLLECTION].values())

    # Search by name or MRN
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if (search_lower in str(i.get("first_name", "")).lower() or
                search_lower in str(i.get("last_name", "")).lower() or
                search_lower in str(i.get("mrn", "")).lower())
        ]

    # Filter by admission status
    if status:
        items = [i for i in items if i.get("admission_status") == status]

    # Filter by room number
    if room:
        items = [i for i in items if i.get("room_number") == room]

    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: f"{i.get('first_name', '')} {i.get('last_name', '')}", reverse=reverse)
    elif sort_by == "mrn":
        items.sort(key=lambda i: i.get("mrn", ""), reverse=reverse)
    elif sort_by == "admission_date":
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by, ""), reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "patients": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store[_PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return None
    
    # Check email uniqueness if email is being updated
    update_dict = data.model_dump(exclude_unset=True)
    if "email" in update_dict and update_dict["email"]:
        if not _check_email_unique(store, update_dict["email"], patient_id):
            raise ValueError("Email address already exists")
    
    # MRN is immutable, remove it if present
    update_dict.pop("mrn", None)
    
    for field, value in update_dict.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Medication functions
def create_medication(store: dict[str, Any], data: MedicationRequest) -> dict:
    # Check NDC uniqueness
    if not _check_ndc_unique(store, data.ndc):
        raise ValueError("NDC already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_MEDICATIONS_COLLECTION][record_id] = record
    return record

def get_medication(store: dict[str, Any], medication_id: str) -> Optional[dict]:
    return store[_MEDICATIONS_COLLECTION].get(medication_id)

def get_medications(store: dict[str, Any], search: str = None, form: str = None, 
                    therapeutic_class: str = None, sort_by: str = "name", order: str = "asc",
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_MEDICATIONS_COLLECTION].values())

    # Search by name or NDC
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if (search_lower in str(i.get("name", "")).lower() or
                search_lower in str(i.get("ndc", "")).lower())
        ]

    # Filter by dosage form
    if form:
        items = [i for i in items if i.get("dosage_form") == form]

    # Filter by therapeutic class (contains search)
    if therapeutic_class:
        class_lower = therapeutic_class.lower()
        items = [i for i in items if class_lower in str(i.get("therapeutic_class", "")).lower()]

    # Sort
    reverse = (order == "desc")
    if sort_by == "strength":
        items.sort(key=lambda i: i.get("strength", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by, ""), reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "medications": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_medication(store: dict[str, Any], medication_id: str, data: MedicationUpdate) -> Optional[dict]:
    record = store[_MEDICATIONS_COLLECTION].get(medication_id)
    if not record:
        return None
    
    # Check NDC uniqueness if NDC is being updated
    update_dict = data.model_dump(exclude_unset=True)
    if "ndc" in update_dict:
        if not _check_ndc_unique(store, update_dict["ndc"], medication_id):
            raise ValueError("NDC already exists")
    
    for field, value in update_dict.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Vital Sign functions
def create_vital_sign(store: dict[str, Any], data: VitalSignRequest) -> dict:
    # Verify patient exists
    if not store[_PATIENTS_COLLECTION].get(data.patient_id):
        raise ValueError("Patient not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "recorded_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_VITAL_SIGNS_COLLECTION][record_id] = record
    return record

def get_vital_sign(store: dict[str, Any], vital_sign_id: str) -> Optional[dict]:
    return store[_VITAL_SIGNS_COLLECTION].get(vital_sign_id)

def get_vital_signs(store: dict[str, Any], patient_id: str = None, vital_type: str = None,
                    date_from: str = None, date_to: str = None, sort_by: str = "recorded_at", 
                    order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_VITAL_SIGNS_COLLECTION].values())

    # Filter by patient ID
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]

    # Filter by vital sign type
    if vital_type:
        items = [i for i in items if i.get("type") == vital_type]

    # Filter by date range
    if date_from:
        try:
            from_date = datetime.fromisoformat(date_from.replace("Z", "+00:00"))
            items = [i for i in items if i.get("recorded_at", datetime.min) >= from_date]
        except ValueError:
            pass  # Invalid date format, skip filter

    if date_to:
        try:
            to_date = datetime.fromisoformat(date_to.replace("Z", "+00:00"))
            # Add one day to make it inclusive of the entire day
            to_date = to_date + timedelta(days=1)
            items = [i for i in items if i.get("recorded_at", datetime.max) < to_date]
        except ValueError:
            pass  # Invalid date format, skip filter

    # Sort
    reverse = (order == "desc")
    if sort_by == "recorded_at":
        items.sort(key=lambda i: i.get("recorded_at", datetime.min), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by, ""), reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "vital_signs": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_vital_sign(store: dict[str, Any], vital_sign_id: str, data: VitalSignUpdate) -> Optional[dict]:
    record = store[_VITAL_SIGNS_COLLECTION].get(vital_sign_id)
    if not record:
        return None
    
    update_dict = data.model_dump(exclude_unset=True)
    
    # Verify patient exists if patient_id is being updated
    if "patient_id" in update_dict:
        if not store[_PATIENTS_COLLECTION].get(update_dict["patient_id"]):
            raise ValueError("Patient not found")
    
    # recorded_at is immutable, remove it if present
    update_dict.pop("recorded_at", None)
    
    for field, value in update_dict.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_vital_sign(store: dict[str, Any], vital_sign_id: str) -> bool:
    if vital_sign_id not in store[_VITAL_SIGNS_COLLECTION]:
        return False
    del store[_VITAL_SIGNS_COLLECTION][vital_sign_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed patients
    if not store[_PATIENTS_COLLECTION]:
        patients_data = [
            {
                "first_name": "John",
                "last_name": "Smith",
                "date_of_birth": date(1975, 3, 15),
                "gender": "male",
                "phone": "555-0101",
                "email": "john.smith@email.com",
                "address": "123 Main St, Springfield, IL 62701",
                "emergency_contact_name": "Jane Smith",
                "emergency_contact_phone": "555-0102",
                "insurance_provider": "BlueCross BlueShield",
                "insurance_number": "BC123456789",
                "room_number": "101A",
                "admission_status": "admitted"
            },
            {
                "first_name": "Sarah",
                "last_name": "Johnson",
                "date_of_birth": date(1982, 7, 22),
                "gender": "female",
                "phone": "555-0201",
                "email": "sarah.johnson@email.com",
                "address": "456 Oak Ave, Springfield, IL 62702",
                "emergency_contact_name": "Michael Johnson",
                "emergency_contact_phone": "555-0202",
                "insurance_provider": "Aetna",
                "insurance_number": "AET987654321",
                "room_number": "205B",
                "admission_status": "active"
            },
            {
                "first_name": "Robert",
                "last_name": "Williams",
                "date_of_birth": date(1968, 11, 8),
                "gender": "male",
                "phone": "555-0301",
                "email": "robert.williams@email.com",
                "address": "789 Pine Rd, Springfield, IL 62703",
                "emergency_contact_name": "Linda Williams",
                "emergency_contact_phone": "555-0302",
                "insurance_provider": "Cigna",
                "insurance_number": "CIG555444333",
                "room_number": "312C",
                "admission_status": "discharged"
            }
        ]
        
        for patient_data in patients_data:
            create_patient(store, PatientRequest(**patient_data))
    
    # Seed medications
    if not store[_MEDICATIONS_COLLECTION]:
        medications_data = [
            {
                "name": "Lisinopril",
                "ndc": "0071-0222-23",
                "strength": "10mg",
                "dosage_form": "tablet",
                "therapeutic_class": "ACE Inhibitor",
                "manufacturer": "Pfizer Inc.",
                "warnings": "May cause dry cough, dizziness, or hyperkalemia",
                "interactions": "Avoid with potassium supplements",
                "is_controlled": False,
                "is_active": True
            },
            {
                "name": "Metformin",
                "ndc": "0093-7267-01",
                "strength": "500mg",
                "dosage_form": "tablet",
                "therapeutic_class": "Biguanide",
                "manufacturer": "Teva Pharmaceuticals",
                "warnings": "May cause lactic acidosis, GI upset",
                "interactions": "Avoid with contrast dye procedures",
                "is_controlled": False,
                "is_active": True
            },
            {
                "name": "Morphine Sulfate",
                "ndc": "0409-1234-01",
                "strength": "10mg/mL",
                "dosage_form": "injection",
                "therapeutic_class": "Opioid Analgesic",
                "manufacturer": "Hospira Inc.",
                "warnings": "Risk of respiratory depression, addiction potential",
                "interactions": "Avoid with alcohol, CNS depressants",
                "is_controlled": True,
                "is_active": True
            },
            {
                "name": "Amoxicillin",
                "ndc": "0093-4150-73",
                "strength": "250mg/5mL",
                "dosage_form": "liquid",
                "therapeutic_class": "Beta-lactam Antibiotic",
                "manufacturer": "Sandoz Inc.",
                "warnings": "May cause allergic reactions, diarrhea",
                "interactions": "May reduce effectiveness of oral contraceptives",
                "is_controlled": False,
                "is_active": True
            }
        ]
        
        for med_data in medications_data:
            create_medication(store, MedicationRequest(**med_data))
    
    # Seed vital signs
    if not store[_VITAL_SIGNS_COLLECTION]:
        # Get patient IDs for vital signs
        patient_ids = list(store[_PATIENTS_COLLECTION].keys())
        
        if patient_ids:
            now = datetime.utcnow()
            vital_signs_data = [
                {
                    "patient_id": patient_ids[0],
                    "type": "blood_pressure",
                    "value": "120/80",
                    "unit": "mmHg",
                    "notes": "Normal reading",
                    "recorded_by": "Dr. Smith"
                },
                {
                    "patient_id": patient_ids[0],
                    "type": "heart_rate",
                    "value": "72",
                    "unit": "bpm",
                    "notes": "Regular rhythm",
                    "recorded_by": "Nurse Johnson"
                },
                {
                    "patient_id": patient_ids[1],
                    "type": "temperature",
                    "value": "98.6",
                    "unit": "°F",
                    "notes": "Normal temperature",
                    "recorded_by": "Nurse Davis"
                },
                {
                    "patient_id": patient_ids[1],
                    "type": "oxygen_saturation",
                    "value": "98",
                    "unit": "%",
                    "notes": "Good saturation on room air",
                    "recorded_by": "Dr. Brown"
                },
                {
                    "patient_id": patient_ids[2],
                    "type": "respiratory_rate",
                    "value": "16",
                    "unit": "breaths/min",
                    "notes": "Normal breathing pattern",
                    "recorded_by": "Nurse Wilson"
                }
            ]
            
            for vital_data in vital_signs_data:
                create_vital_sign(store, VitalSignRequest(**vital_data))