import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union
from src.schemas import (
    PatientRequest, ObservationRequest, MedicationOrderRequest,
    PatientUpdate, ObservationUpdate, MedicationOrderUpdate
)
from src.database import get_store

# Collection names
PATIENTS_COLLECTION = "patients"
OBSERVATIONS_COLLECTION = "observations"
MEDICATION_ORDERS_COLLECTION = "medication_orders"

# MRN and Order Number counters
_mrn_counter = 0
_order_counter = 0

def _next_mrn() -> str:
    """Generate next MRN as MRN-NNNNNN"""
    global _mrn_counter
    _mrn_counter += 1
    return f"MRN-{_mrn_counter:06d}"

def _next_order_number() -> str:
    """Generate next order number as ORD-NNNNNN"""
    global _order_counter
    _order_counter += 1
    return f"ORD-{_order_counter:06d}"

def _validate_patient_exists(store: dict[str, Any], patient_id: str) -> bool:
    """Check if patient exists in store"""
    return patient_id in store[PATIENTS_COLLECTION]

def _validate_email_unique(store: dict[str, Any], email: str, exclude_id: str = None) -> bool:
    """Check if email is unique across all patients"""
    if not email:
        return True
    for patient_id, patient in store[PATIENTS_COLLECTION].items():
        if patient_id != exclude_id and patient.get("email") == email:
            return False
    return True

# Patient CRUD operations
def create_patient(store: dict[str, Any], data: PatientRequest) -> dict:
    """Create a new patient with auto-generated MRN"""
    # Validate email uniqueness
    if data.email and not _validate_email_unique(store, data.email):
        raise ValueError("Email already exists")
    
    # Validate date of birth is not in the future
    if data.date_of_birth > date.today():
        raise ValueError("Date of birth cannot be in the future")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Auto-generate MRN if not provided
    mrn = data.mrn if data.mrn else _next_mrn()
    
    record = {
        "id": record_id,
        "mrn": mrn,
        **data.model_dump(exclude={"mrn"}),
        "created_at": now,
        "updated_at": now,
    }
    
    # Convert date to ISO string for serialization
    if isinstance(record["date_of_birth"], date):
        record["date_of_birth"] = record["date_of_birth"].isoformat()
    
    store[PATIENTS_COLLECTION][record_id] = record
    return record

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    """Get patient by ID"""
    return store[PATIENTS_COLLECTION].get(patient_id)

def get_patients(store: dict[str, Any], search: str = None, status: str = None, 
                department: str = None, page: int = 1, page_size: int = 20) -> dict:
    """List patients with filtering and pagination"""
    items = list(store[PATIENTS_COLLECTION].values())
    
    # Search by name or MRN
    if search:
        search_lower = search.lower()
        items = [
            item for item in items
            if (
                search_lower in item.get("first_name", "").lower() or
                search_lower in item.get("last_name", "").lower() or
                search_lower in item.get("mrn", "").lower()
            )
        ]
    
    # Filter by admission status
    if status:
        items = [item for item in items if item.get("admission_status") == status]
    
    # Filter by department
    if department:
        items = [item for item in items if item.get("department") == department]
    
    # Sort by last name
    items.sort(key=lambda x: x.get("last_name", ""))
    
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

def update_patient(store: dict[str, Any], patient_id: str, data: Union[PatientRequest, PatientUpdate]) -> Optional[dict]:
    """Update patient information (MRN is immutable)"""
    record = store[PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # MRN is immutable once created
    if "mrn" in update_data:
        del update_data["mrn"]
    
    # Validate email uniqueness if being updated
    if "email" in update_data and update_data["email"]:
        if not _validate_email_unique(store, update_data["email"], patient_id):
            raise ValueError("Email already exists")
    
    # Validate date of birth if being updated
    if "date_of_birth" in update_data and update_data["date_of_birth"]:
        if update_data["date_of_birth"] > date.today():
            raise ValueError("Date of birth cannot be in the future")
    
    # Apply updates
    for field, value in update_data.items():
        if isinstance(value, date):
            record[field] = value.isoformat()
        else:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

# Observation CRUD operations
def create_observation(store: dict[str, Any], data: ObservationRequest) -> dict:
    """Create a new observation"""
    # Validate patient exists
    if not _validate_patient_exists(store, data.patient_id):
        raise ValueError("Patient not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Set recorded_at to current time if not provided
    recorded_at = data.recorded_at if data.recorded_at else now
    
    record = {
        "id": record_id,
        **data.model_dump(exclude={"recorded_at"}),
        "recorded_at": recorded_at,
        "created_at": now,
        "updated_at": now,
    }
    
    store[OBSERVATIONS_COLLECTION][record_id] = record
    return record

def get_observation(store: dict[str, Any], observation_id: str) -> Optional[dict]:
    """Get observation by ID"""
    return store[OBSERVATIONS_COLLECTION].get(observation_id)

def get_observations(store: dict[str, Any], patient_id: str = None, 
                    observation_type: str = None, start_date: date = None,
                    end_date: date = None, page: int = 1, page_size: int = 20) -> dict:
    """List observations with filtering and pagination"""
    items = list(store[OBSERVATIONS_COLLECTION].values())
    
    # Filter by patient
    if patient_id:
        items = [item for item in items if item.get("patient_id") == patient_id]
    
    # Filter by observation type
    if observation_type:
        items = [item for item in items if item.get("observation_type") == observation_type]
    
    # Filter by date range
    if start_date or end_date:
        filtered_items = []
        for item in items:
            recorded_at = item.get("recorded_at")
            if isinstance(recorded_at, str):
                recorded_date = datetime.fromisoformat(recorded_at.replace("Z", "+00:00")).date()
            elif isinstance(recorded_at, datetime):
                recorded_date = recorded_at.date()
            else:
                continue
                
            if start_date and recorded_date < start_date:
                continue
            if end_date and recorded_date > end_date:
                continue
            filtered_items.append(item)
        items = filtered_items
    
    # Sort by recorded_at descending
    items.sort(key=lambda x: x.get("recorded_at", ""), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "observations": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_observation(store: dict[str, Any], observation_id: str, data: Union[ObservationRequest, ObservationUpdate]) -> Optional[dict]:
    """Update observation (patient_id is immutable after creation)"""
    record = store[OBSERVATIONS_COLLECTION].get(observation_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Patient ID is immutable after creation
    if "patient_id" in update_data:
        del update_data["patient_id"]
    
    # Apply updates
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_observation(store: dict[str, Any], observation_id: str) -> bool:
    """Delete observation by ID"""
    if observation_id not in store[OBSERVATIONS_COLLECTION]:
        return False
    del store[OBSERVATIONS_COLLECTION][observation_id]
    return True

# Medication Order CRUD operations
def create_medication_order(store: dict[str, Any], data: MedicationOrderRequest) -> dict:
    """Create a new medication order"""
    # Validate patient exists
    if not _validate_patient_exists(store, data.patient_id):
        raise ValueError("Patient not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "order_number": _next_order_number(),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[MEDICATION_ORDERS_COLLECTION][record_id] = record
    return record

def get_medication_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    """Get medication order by ID"""
    return store[MEDICATION_ORDERS_COLLECTION].get(order_id)

def get_medication_orders(store: dict[str, Any], patient_id: str = None,
                         status: str = None, page: int = 1, page_size: int = 20) -> dict:
    """List medication orders with filtering and pagination"""
    items = list(store[MEDICATION_ORDERS_COLLECTION].values())
    
    # Filter by patient
    if patient_id:
        items = [item for item in items if item.get("patient_id") == patient_id]
    
    # Filter by status
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Sort by created_at descending
    items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "orders": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_medication_order(store: dict[str, Any], order_id: str, data: Union[MedicationOrderRequest, MedicationOrderUpdate]) -> Optional[dict]:
    """Update medication order (patient_id and order_number are immutable)"""
    record = store[MEDICATION_ORDERS_COLLECTION].get(order_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Patient ID and order number are immutable
    for field in ["patient_id", "order_number"]:
        if field in update_data:
            del update_data[field]
    
    # Apply updates
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def update_medication_order_status(store: dict[str, Any], order_id: str, status: str, reason: str = None) -> Optional[dict]:
    """Update medication order status with optional reason"""
    record = store[MEDICATION_ORDERS_COLLECTION].get(order_id)
    if not record:
        return None
    
    record["status"] = status
    if reason:
        record["status_reason"] = reason
    record["updated_at"] = datetime.utcnow()
    
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Check if already seeded
    if store[PATIENTS_COLLECTION]:
        return
    
    # Create sample patients
    from src.schemas import PatientRequest, ObservationRequest, MedicationOrderRequest
    
    patients_data = [
        {
            "first_name": "John",
            "last_name": "Smith",
            "date_of_birth": date.today() - timedelta(days=365*45),
            "gender": "male",
            "phone": "555-0123",
            "email": "john.smith@email.com",
            "admission_status": "admitted",
            "department": "icu"
        },
        {
            "first_name": "Sarah",
            "last_name": "Johnson",
            "middle_name": "Anne",
            "date_of_birth": date.today() - timedelta(days=365*32),
            "gender": "female",
            "phone": "555-0124",
            "email": "sarah.johnson@email.com",
            "admission_status": "observation",
            "department": "emergency"
        },
        {
            "first_name": "Michael",
            "last_name": "Davis",
            "date_of_birth": date.today() - timedelta(days=365*67),
            "gender": "male",
            "phone": "555-0125",
            "admission_status": "admitted",
            "department": "medical"
        },
        {
            "first_name": "Emily",
            "last_name": "Wilson",
            "date_of_birth": date.today() - timedelta(days=365*29),
            "gender": "female",
            "email": "emily.wilson@email.com",
            "admission_status": "discharged",
            "department": "surgical"
        }
    ]
    
    created_patients = []
    for patient_data in patients_data:
        patient_request = PatientRequest(**patient_data)
        patient = create_patient(store, patient_request)
        created_patients.append(patient)
    
    # Create sample observations
    observations_data = [
        {
            "patient_id": created_patients[0]["id"],
            "observation_type": "vital_signs",
            "code": "8310-5",
            "display": "Body temperature",
            "value": "98.6",
            "unit": "F",
            "recorded_by": "Nurse Johnson"
        },
        {
            "patient_id": created_patients[0]["id"],
            "observation_type": "vital_signs",
            "code": "8867-4",
            "display": "Heart rate",
            "value": "72",
            "unit": "bpm",
            "recorded_by": "Nurse Johnson"
        },
        {
            "patient_id": created_patients[1]["id"],
            "observation_type": "assessment",
            "display": "Pain assessment",
            "value": "Patient reports 3/10 pain in abdomen",
            "recorded_by": "Dr. Martinez"
        },
        {
            "patient_id": created_patients[2]["id"],
            "observation_type": "intake_output",
            "display": "Fluid intake",
            "value": "240",
            "unit": "mL",
            "recorded_by": "Nurse Thompson"
        }
    ]
    
    for obs_data in observations_data:
        obs_request = ObservationRequest(**obs_data)
        create_observation(store, obs_request)
    
    # Create sample medication orders
    orders_data = [
        {
            "patient_id": created_patients[0]["id"],
            "medication_name": "Lisinopril",
            "dosage": "10mg",
            "frequency": "Once daily",
            "route": "Oral",
            "instructions": "Take with food",
            "ordered_by": "Dr. Martinez",
            "status": "active"
        },
        {
            "patient_id": created_patients[1]["id"],
            "medication_name": "Ibuprofen",
            "dosage": "400mg",
            "frequency": "Every 6 hours as needed",
            "route": "Oral",
            "indication": "Pain management",
            "ordered_by": "Dr. Chen",
            "status": "active"
        },
        {
            "patient_id": created_patients[2]["id"],
            "medication_name": "Metformin",
            "dosage": "500mg",
            "frequency": "Twice daily",
            "route": "Oral",
            "instructions": "Take with meals",
            "indication": "Diabetes management",
            "ordered_by": "Dr. Roberts",
            "status": "active"
        }
    ]
    
    for order_data in orders_data:
        order_request = MedicationOrderRequest(**order_data)
        create_medication_order(store, order_request)