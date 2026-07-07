import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException

from src.schemas import (
    PatientCreate, PatientUpdate,
    EncounterCreate, EncounterUpdate,
    OrderCreate, OrderUpdate
)
from src.database import get_store

PATIENTS_COLLECTION = "patients"
ENCOUNTERS_COLLECTION = "encounters"
ORDERS_COLLECTION = "orders"

# MRN generation and validation
def _generate_mrn(store: dict[str, Any]) -> str:
    """Generate a unique MRN in format MRN-NNNNNN"""
    count = len(store[PATIENTS_COLLECTION])
    return f"MRN-{count + 1:06d}"

def _validate_unique_mrn(store: dict[str, Any], mrn: str, exclude_id: str = None) -> bool:
    """Check if MRN is unique across all patients"""
    for patient_id, patient in store[PATIENTS_COLLECTION].items():
        if patient_id != exclude_id and patient.get("mrn") == mrn:
            return False
    return True

# Encounter number generation
def _generate_encounter_number(store: dict[str, Any]) -> str:
    """Generate a unique encounter number in format ENC-NNNNNN"""
    count = len(store[ENCOUNTERS_COLLECTION])
    return f"ENC-{count + 1:06d}"

# Order number generation
def _generate_order_number(store: dict[str, Any]) -> str:
    """Generate a unique order number in format ORD-NNNNNN"""
    count = len(store[ORDERS_COLLECTION])
    return f"ORD-{count + 1:06d}"

# Patient CRUD operations
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    """Create a new patient record"""
    # Auto-generate MRN if not provided
    mrn = data.mrn
    if not mrn:
        mrn = _generate_mrn(store)
    
    # Validate MRN uniqueness
    if not _validate_unique_mrn(store, mrn):
        raise HTTPException(status_code=400, detail="MRN already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "mrn": mrn,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z"
    }
    
    store[PATIENTS_COLLECTION][record_id] = record
    return record

def get_patients(store: dict[str, Any], search: str = None, status: str = None, 
                page: int = 1, page_size: int = 20) -> dict:
    """Get filtered and paginated list of patients"""
    items = list(store[PATIENTS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            item for item in items
            if (search_lower in item.get("first_name", "").lower() or
                search_lower in item.get("last_name", "").lower() or
                search_lower in item.get("mrn", "").lower())
        ]
    
    # Status filter
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Sort by last_name, first_name
    items.sort(key=lambda x: (x.get("last_name", ""), x.get("first_name", "")))
    
    # Pagination
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "patients": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    """Get a single patient by ID"""
    return store[PATIENTS_COLLECTION].get(patient_id)

def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    """Update a patient record"""
    record = store[PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate MRN uniqueness if it's being changed
    if "mrn" in update_data and update_data["mrn"] != record.get("mrn"):
        if not _validate_unique_mrn(store, update_data["mrn"], patient_id):
            raise HTTPException(status_code=400, detail="MRN already exists")
    
    # Business rule: validate status transitions
    if "status" in update_data:
        current_status = record.get("status")
        new_status = update_data["status"]
        
        # No revival from deceased
        if current_status == "deceased" and new_status != "deceased":
            raise HTTPException(status_code=400, detail="Cannot change status from deceased")
    
    # Apply updates
    for field, value in update_data.items():
        if field not in ["id", "created_at"]:  # Immutable fields
            record[field] = value
    
    record["updated_at"] = datetime.utcnow().isoformat() + "Z"
    return record

def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    """Soft delete a patient by setting status to inactive"""
    record = store[PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return False
    
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow().isoformat() + "Z"
    return True

# Encounter CRUD operations
def create_encounter(store: dict[str, Any], data: EncounterCreate) -> dict:
    """Create a new encounter record"""
    # Validate patient exists
    if not store[PATIENTS_COLLECTION].get(data.patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Business rule: scheduled_date validation
    scheduled_date = data.scheduled_date
    now = datetime.utcnow()
    one_year_ago = now - timedelta(days=365)
    one_year_future = now + timedelta(days=365)
    
    if scheduled_date < one_year_ago or scheduled_date > one_year_future:
        raise HTTPException(
            status_code=400, 
            detail="Scheduled date cannot be more than 1 year in the past or future"
        )
    
    record_id = str(uuid.uuid4())
    encounter_number = _generate_encounter_number(store)
    
    record = {
        "id": record_id,
        "encounter_number": encounter_number,
        **data.model_dump(),
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z"
    }
    
    store[ENCOUNTERS_COLLECTION][record_id] = record
    return record

def get_encounters(store: dict[str, Any], patient_id: str = None, type: str = None,
                  status: str = None, page: int = 1, page_size: int = 20) -> dict:
    """Get filtered and paginated list of encounters"""
    items = list(store[ENCOUNTERS_COLLECTION].values())
    
    # Filter by patient_id
    if patient_id:
        items = [item for item in items if item.get("patient_id") == patient_id]
    
    # Filter by type
    if type:
        items = [item for item in items if item.get("type") == type]
    
    # Filter by status
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Sort by scheduled_date descending
    items.sort(key=lambda x: x.get("scheduled_date", ""), reverse=True)
    
    # Pagination
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "encounters": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_encounter(store: dict[str, Any], encounter_id: str) -> Optional[dict]:
    """Get a single encounter by ID"""
    return store[ENCOUNTERS_COLLECTION].get(encounter_id)

def update_encounter(store: dict[str, Any], encounter_id: str, data: EncounterUpdate) -> Optional[dict]:
    """Update an encounter record"""
    record = store[ENCOUNTERS_COLLECTION].get(encounter_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate patient exists if patient_id is being changed
    if "patient_id" in update_data:
        if not store[PATIENTS_COLLECTION].get(update_data["patient_id"]):
            raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate scheduled_date if it's being changed
    if "scheduled_date" in update_data:
        scheduled_date = update_data["scheduled_date"]
        now = datetime.utcnow()
        one_year_ago = now - timedelta(days=365)
        one_year_future = now + timedelta(days=365)
        
        if scheduled_date < one_year_ago or scheduled_date > one_year_future:
            raise HTTPException(
                status_code=400,
                detail="Scheduled date cannot be more than 1 year in the past or future"
            )
    
    # Apply updates
    for field, value in update_data.items():
        if field not in ["id", "encounter_number", "created_at"]:  # Immutable fields
            record[field] = value
    
    record["updated_at"] = datetime.utcnow().isoformat() + "Z"
    return record

# Order CRUD operations
def create_order(store: dict[str, Any], data: OrderCreate) -> dict:
    """Create a new order record"""
    # Validate patient exists
    if not store[PATIENTS_COLLECTION].get(data.patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate encounter exists
    if not store[ENCOUNTERS_COLLECTION].get(data.encounter_id):
        raise HTTPException(status_code=404, detail="Encounter not found")
    
    record_id = str(uuid.uuid4())
    order_number = _generate_order_number(store)
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "order_number": order_number,
        **data.model_dump(),
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z"
    }
    
    store[ORDERS_COLLECTION][record_id] = record
    return record

def get_orders(store: dict[str, Any], patient_id: str = None, encounter_id: str = None,
              type: str = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    """Get filtered and paginated list of orders"""
    items = list(store[ORDERS_COLLECTION].values())
    
    # Filter by patient_id
    if patient_id:
        items = [item for item in items if item.get("patient_id") == patient_id]
    
    # Filter by encounter_id
    if encounter_id:
        items = [item for item in items if item.get("encounter_id") == encounter_id]
    
    # Filter by type
    if type:
        items = [item for item in items if item.get("type") == type]
    
    # Filter by status
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Sort by created_at descending
    items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    
    # Pagination
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "orders": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    """Get a single order by ID"""
    return store[ORDERS_COLLECTION].get(order_id)

def update_order(store: dict[str, Any], order_id: str, data: OrderUpdate) -> Optional[dict]:
    """Update an order record"""
    record = store[ORDERS_COLLECTION].get(order_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate patient exists if patient_id is being changed
    if "patient_id" in update_data:
        if not store[PATIENTS_COLLECTION].get(update_data["patient_id"]):
            raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate encounter exists if encounter_id is being changed
    if "encounter_id" in update_data:
        if not store[ENCOUNTERS_COLLECTION].get(update_data["encounter_id"]):
            raise HTTPException(status_code=404, detail="Encounter not found")
    
    # Business rule: priority escalation (can only increase priority)
    if "priority" in update_data:
        current_priority = record.get("priority", "routine")
        new_priority = update_data["priority"]
        
        priority_levels = {"routine": 1, "urgent": 2, "stat": 3}
        
        if priority_levels[new_priority] < priority_levels[current_priority]:
            raise HTTPException(
                status_code=400,
                detail="Priority can only be increased (routine → urgent → stat)"
            )
    
    # Apply updates
    for field, value in update_data.items():
        if field not in ["id", "order_number", "created_at"]:  # Immutable fields
            record[field] = value
    
    record["updated_at"] = datetime.utcnow().isoformat() + "Z"
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty"""
    store = get_store()
    
    # Only seed if collections are empty
    if store[PATIENTS_COLLECTION] or store[ENCOUNTERS_COLLECTION] or store[ORDERS_COLLECTION]:
        return
    
    # Create sample patients
    from src.schemas import PatientCreate, EncounterCreate, OrderCreate
    from datetime import date
    
    patients_data = [
        PatientCreate(
            first_name="John",
            last_name="Smith", 
            date_of_birth=date(1985, 3, 15),
            gender="male",
            phone="555-0101",
            email="john.smith@email.com",
            address="123 Main St, Anytown, ST 12345",
            emergency_contact_name="Jane Smith",
            emergency_contact_phone="555-0102",
            insurance_provider="Blue Cross",
            insurance_id="BC123456789",
            status="active"
        ),
        PatientCreate(
            first_name="Sarah",
            last_name="Johnson",
            date_of_birth=date(1992, 7, 22),
            gender="female",
            phone="555-0201",
            email="sarah.johnson@email.com",
            address="456 Oak Ave, Somewhere, ST 67890",
            emergency_contact_name="Mike Johnson",
            emergency_contact_phone="555-0202",
            insurance_provider="Aetna",
            insurance_id="AE987654321",
            status="active"
        ),
        PatientCreate(
            first_name="Robert",
            last_name="Williams",
            date_of_birth=date(1978, 11, 8),
            gender="male",
            phone="555-0301",
            email="bob.williams@email.com",
            address="789 Pine Dr, Elsewhere, ST 13579",
            emergency_contact_name="Lisa Williams",
            emergency_contact_phone="555-0302",
            insurance_provider="UnitedHealth",
            insurance_id="UH456123789",
            status="active"
        )
    ]
    
    created_patients = []
    for patient_data in patients_data:
        patient = create_patient(store, patient_data)
        created_patients.append(patient)
    
    # Create sample encounters
    encounters_data = [
        EncounterCreate(
            patient_id=created_patients[0]["id"],
            type="outpatient",
            scheduled_date=datetime.utcnow() + timedelta(days=7),
            provider_name="Dr. Amanda Chen",
            department="Internal Medicine",
            chief_complaint="Annual physical examination",
            status="scheduled"
        ),
        EncounterCreate(
            patient_id=created_patients[1]["id"],
            type="emergency",
            scheduled_date=datetime.utcnow() - timedelta(hours=2),
            provider_name="Dr. Michael Torres",
            department="Emergency Medicine",
            chief_complaint="Chest pain and shortness of breath",
            status="in_progress"
        ),
        EncounterCreate(
            patient_id=created_patients[2]["id"],
            type="telehealth",
            scheduled_date=datetime.utcnow() + timedelta(days=3),
            provider_name="Dr. Jennifer Park",
            department="Cardiology",
            chief_complaint="Follow-up for hypertension management",
            status="scheduled"
        )
    ]
    
    created_encounters = []
    for encounter_data in encounters_data:
        encounter = create_encounter(store, encounter_data)
        created_encounters.append(encounter)
    
    # Create sample orders
    orders_data = [
        OrderCreate(
            patient_id=created_patients[0]["id"],
            encounter_id=created_encounters[0]["id"],
            type="lab",
            description="Complete Blood Count (CBC) with differential",
            provider_name="Dr. Amanda Chen",
            priority="routine",
            instructions="Fasting not required",
            status="ordered"
        ),
        OrderCreate(
            patient_id=created_patients[1]["id"],
            encounter_id=created_encounters[1]["id"],
            type="imaging",
            description="Chest X-ray, PA and lateral views",
            provider_name="Dr. Michael Torres",
            priority="stat",
            instructions="Portable if patient cannot be moved",
            status="in_progress"
        ),
        OrderCreate(
            patient_id=created_patients[1]["id"],
            encounter_id=created_encounters[1]["id"],
            type="lab",
            description="Troponin I, serial x3",
            provider_name="Dr. Michael Torres",
            priority="stat",
            instructions="Draw now, 6 hours, and 12 hours",
            status="in_progress"
        ),
        OrderCreate(
            patient_id=created_patients[2]["id"],
            encounter_id=created_encounters[2]["id"],
            type="medication",
            description="Lisinopril 10mg daily",
            provider_name="Dr. Jennifer Park",
            priority="routine",
            instructions="Take with food, monitor blood pressure",
            status="ordered"
        )
    ]
    
    for order_data in orders_data:
        create_order(store, order_data)