import uuid
import re
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    PatientCreate, PatientUpdate, MedicationCreate, MedicationUpdate, MedicationAdminister,
    LabOrderCreate, LabOrderUpdate, UserCreate, UserUpdate
)
from src.database import get_store

_PATIENTS_COLLECTION = "patients"
_MEDICATIONS_COLLECTION = "medications"
_LAB_ORDERS_COLLECTION = "lab_orders"
_USERS_COLLECTION = "users"

# Utility functions
def _next_mrn_number(store: dict[str, Any]) -> str:
    count = len(store[_PATIENTS_COLLECTION])
    return f"MRN-{count + 1:03d}"

def _next_medication_order_number(store: dict[str, Any]) -> str:
    count = len(store[_MEDICATIONS_COLLECTION])
    return f"MED-{count + 1:03d}"

def _next_lab_order_number(store: dict[str, Any]) -> str:
    count = len(store[_LAB_ORDERS_COLLECTION])
    return f"LAB-{count + 1:03d}"

def _next_employee_id(store: dict[str, Any]) -> str:
    count = len(store[_USERS_COLLECTION])
    return f"EMP-{count + 1:03d}"

def _validate_email(email: str) -> bool:
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None

def _validate_barcode(barcode: str) -> bool:
    return barcode.isalnum() and len(barcode) >= 6

def _get_patient_name(store: dict[str, Any], patient_id: str) -> str:
    patient = store[_PATIENTS_COLLECTION].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}"
    return "Unknown Patient"

def _get_user_name(store: dict[str, Any], user_id: str) -> str:
    user = store[_USERS_COLLECTION].get(user_id)
    if user:
        return f"{user['first_name']} {user['last_name']}"
    return "Unknown User"

# Patient functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    # Validate email if provided
    if data.email and not _validate_email(data.email):
        raise ValueError("Invalid email format")
    
    # Check email uniqueness
    if data.email:
        for patient in store[_PATIENTS_COLLECTION].values():
            if patient.get("email") == data.email:
                raise ValueError("Email already exists")
    
    record_id = str(uuid.uuid4())
    mrn = _next_mrn_number(store)
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "mrn": mrn,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_PATIENTS_COLLECTION][record_id] = record
    return record

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[_PATIENTS_COLLECTION].get(patient_id)

def get_patients(store: dict[str, Any], search: str = None, status: str = None,
                 sort_by: str = "name", order: str = "asc", 
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PATIENTS_COLLECTION].values())
    
    # Search by name or MRN
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower() or
                search_lower in str(i.get('mrn', '')).lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: f"{i.get('first_name', '')} {i.get('last_name', '')}", reverse=reverse)
    elif sort_by == "mrn":
        items.sort(key=lambda i: i.get('mrn', ''), reverse=reverse)
    elif sort_by == "admission_date":
        items.sort(key=lambda i: i.get('created_at', datetime.min), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by, ''), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "patients": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store[_PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate email if provided
    if "email" in update_data and update_data["email"]:
        if not _validate_email(update_data["email"]):
            raise ValueError("Invalid email format")
        
        # Check email uniqueness
        for pid, patient in store[_PATIENTS_COLLECTION].items():
            if pid != patient_id and patient.get("email") == update_data["email"]:
                raise ValueError("Email already exists")
    
    for field, value in update_data.items():
        if field != "mrn":  # MRN is immutable
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

# Medication functions
def create_medication(store: dict[str, Any], data: MedicationCreate) -> dict:
    # Validate patient exists
    if data.patient_id not in store[_PATIENTS_COLLECTION]:
        raise ValueError("Patient not found")
    
    # Validate prescriber exists
    if data.prescribed_by not in store[_USERS_COLLECTION]:
        raise ValueError("Prescriber not found")
    
    # Validate dates
    if data.start_date and data.end_date and data.end_date < data.start_date:
        raise ValueError("End date must be after start date")
    
    record_id = str(uuid.uuid4())
    order_number = _next_medication_order_number(store)
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "order_number": order_number,
        **data.model_dump(),
        "patient_name": _get_patient_name(store, data.patient_id),
        "prescriber_name": _get_user_name(store, data.prescribed_by),
        "last_administered": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_MEDICATIONS_COLLECTION][record_id] = record
    return record

def get_medication(store: dict[str, Any], medication_id: str) -> Optional[dict]:
    medication = store[_MEDICATIONS_COLLECTION].get(medication_id)
    if medication:
        # Refresh computed fields
        medication["patient_name"] = _get_patient_name(store, medication["patient_id"])
        medication["prescriber_name"] = _get_user_name(store, medication["prescribed_by"])
    return medication

def get_medications(store: dict[str, Any], search: str = None, patient_id: str = None,
                   status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_MEDICATIONS_COLLECTION].values())
    
    # Refresh computed fields
    for item in items:
        item["patient_name"] = _get_patient_name(store, item["patient_id"])
        item["prescriber_name"] = _get_user_name(store, item["prescribed_by"])
    
    # Search by medication name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("medication_name", "")).lower()]
    
    # Filter by patient
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "medications": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_medication(store: dict[str, Any], medication_id: str, data: MedicationUpdate) -> Optional[dict]:
    record = store[_MEDICATIONS_COLLECTION].get(medication_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate patient exists if being updated
    if "patient_id" in update_data and update_data["patient_id"] not in store[_PATIENTS_COLLECTION]:
        raise ValueError("Patient not found")
    
    # Validate prescriber exists if being updated
    if "prescribed_by" in update_data and update_data["prescribed_by"] not in store[_USERS_COLLECTION]:
        raise ValueError("Prescriber not found")
    
    # Validate dates
    start_date = update_data.get("start_date", record.get("start_date"))
    end_date = update_data.get("end_date", record.get("end_date"))
    if start_date and end_date and end_date < start_date:
        raise ValueError("End date must be after start date")
    
    for field, value in update_data.items():
        if field not in ["order_number"]:  # Order number is immutable
            record[field] = value
    
    # Refresh computed fields
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    record["prescriber_name"] = _get_user_name(store, record["prescribed_by"])
    record["updated_at"] = datetime.utcnow()
    
    return record

def administer_medication(store: dict[str, Any], medication_id: str, data: MedicationAdminister) -> Optional[dict]:
    record = store[_MEDICATIONS_COLLECTION].get(medication_id)
    if not record:
        return None
    
    # Validate barcode
    if not _validate_barcode(data.barcode):
        raise ValueError("Invalid barcode format")
    
    # Validate administrator exists
    if data.administered_by not in store[_USERS_COLLECTION]:
        raise ValueError("Administrator not found")
    
    record["last_administered"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    return record

# Lab Order functions
def create_lab_order(store: dict[str, Any], data: LabOrderCreate) -> dict:
    # Validate patient exists
    if data.patient_id not in store[_PATIENTS_COLLECTION]:
        raise ValueError("Patient not found")
    
    # Validate ordering physician exists
    if data.ordered_by not in store[_USERS_COLLECTION]:
        raise ValueError("Ordering physician not found")
    
    # Validate collection date
    if data.collection_date and data.collection_date < datetime.utcnow():
        raise ValueError("Collection date cannot be in the past")
    
    record_id = str(uuid.uuid4())
    order_number = _next_lab_order_number(store)
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "order_number": order_number,
        **data.model_dump(),
        "patient_name": _get_patient_name(store, data.patient_id),
        "ordering_physician": _get_user_name(store, data.ordered_by),
        "results": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_LAB_ORDERS_COLLECTION][record_id] = record
    return record

def get_lab_order(store: dict[str, Any], lab_order_id: str) -> Optional[dict]:
    lab_order = store[_LAB_ORDERS_COLLECTION].get(lab_order_id)
    if lab_order:
        # Refresh computed fields
        lab_order["patient_name"] = _get_patient_name(store, lab_order["patient_id"])
        lab_order["ordering_physician"] = _get_user_name(store, lab_order["ordered_by"])
    return lab_order

def get_lab_orders(store: dict[str, Any], patient_id: str = None, status: str = None,
                  priority: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_LAB_ORDERS_COLLECTION].values())
    
    # Refresh computed fields
    for item in items:
        item["patient_name"] = _get_patient_name(store, item["patient_id"])
        item["ordering_physician"] = _get_user_name(store, item["ordered_by"])
    
    # Filter by patient
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "lab_orders": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_lab_order(store: dict[str, Any], lab_order_id: str, data: LabOrderUpdate) -> Optional[dict]:
    record = store[_LAB_ORDERS_COLLECTION].get(lab_order_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate patient exists if being updated
    if "patient_id" in update_data and update_data["patient_id"] not in store[_PATIENTS_COLLECTION]:
        raise ValueError("Patient not found")
    
    # Validate ordering physician exists if being updated
    if "ordered_by" in update_data and update_data["ordered_by"] not in store[_USERS_COLLECTION]:
        raise ValueError("Ordering physician not found")
    
    # Validate collection date
    if "collection_date" in update_data and update_data["collection_date"]:
        if update_data["collection_date"] < record["created_at"]:
            raise ValueError("Collection date must be after order creation date")
    
    for field, value in update_data.items():
        if field not in ["order_number"]:  # Order number is immutable
            record[field] = value
    
    # Refresh computed fields
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    record["ordering_physician"] = _get_user_name(store, record["ordered_by"])
    record["updated_at"] = datetime.utcnow()
    
    return record

# User functions
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    # Validate email format
    if not _validate_email(data.email):
        raise ValueError("Invalid email format")
    
    # Check email uniqueness
    for user in store[_USERS_COLLECTION].values():
        if user.get("email") == data.email:
            raise ValueError("Email already exists")
    
    record_id = str(uuid.uuid4())
    employee_id = _next_employee_id(store)
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "employee_id": employee_id,
        **data.model_dump(),
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_USERS_COLLECTION][record_id] = record
    return record

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[_USERS_COLLECTION].get(user_id)

def get_users(store: dict[str, Any], search: str = None, role: str = None,
              status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_USERS_COLLECTION].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower() or
                search_lower in str(i.get('email', '')).lower()]
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by name
    items.sort(key=lambda i: f"{i.get('first_name', '')} {i.get('last_name', '')}")
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "users": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store[_USERS_COLLECTION].get(user_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate email if provided
    if "email" in update_data:
        if not _validate_email(update_data["email"]):
            raise ValueError("Invalid email format")
        
        # Check email uniqueness
        for uid, user in store[_USERS_COLLECTION].items():
            if uid != user_id and user.get("email") == update_data["email"]:
                raise ValueError("Email already exists")
    
    for field, value in update_data.items():
        if field != "employee_id":  # Employee ID is immutable
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed users first (needed for foreign keys)
    if not store[_USERS_COLLECTION]:
        # Create physicians
        physician1 = create_user(store, UserCreate(
            first_name="Sarah",
            last_name="Johnson",
            email="s.johnson@hospital.com",
            role="physician",
            department="Cardiology",
            license_number="MD123456",
            phone="555-0101",
            status="active"
        ))
        
        physician2 = create_user(store, UserCreate(
            first_name="Michael",
            last_name="Chen",
            email="m.chen@hospital.com",
            role="physician",
            department="Emergency Medicine",
            license_number="MD789012",
            phone="555-0102",
            status="active"
        ))
        
        # Create nurses
        nurse1 = create_user(store, UserCreate(
            first_name="Jennifer",
            last_name="Williams",
            email="j.williams@hospital.com",
            role="nurse",
            department="ICU",
            license_number="RN345678",
            phone="555-0201",
            status="active"
        ))
        
        # Create lab tech
        lab_tech1 = create_user(store, UserCreate(
            first_name="David",
            last_name="Rodriguez",
            email="d.rodriguez@hospital.com",
            role="lab_tech",
            department="Laboratory",
            license_number="LT901234",
            phone="555-0301",
            status="active"
        ))
        
        # Create pharmacist
        pharmacist1 = create_user(store, UserCreate(
            first_name="Lisa",
            last_name="Thompson",
            email="l.thompson@hospital.com",
            role="pharmacist",
            department="Pharmacy",
            license_number="PharmD567890",
            phone="555-0401",
            status="active"
        ))
    
    # Seed patients
    if not store[_PATIENTS_COLLECTION]:
        patient1 = create_patient(store, PatientCreate(
            first_name="John",
            last_name="Smith",
            date_of_birth="1985-06-15",
            gender="male",
            phone="555-1001",
            email="john.smith@email.com",
            address="123 Main St, Anytown, ST 12345",
            emergency_contact="Jane Smith (spouse) - 555-1002",
            insurance_id="INS123456789",
            status="active"
        ))
        
        patient2 = create_patient(store, PatientCreate(
            first_name="Maria",
            last_name="Garcia",
            date_of_birth="1975-03-22",
            gender="female",
            phone="555-1003",
            email="maria.garcia@email.com",
            address="456 Oak Ave, Anytown, ST 12345",
            emergency_contact="Carlos Garcia (husband) - 555-1004",
            insurance_id="INS987654321",
            status="admitted"
        ))
        
        patient3 = create_patient(store, PatientCreate(
            first_name="Robert",
            last_name="Davis",
            date_of_birth="1955-11-08",
            gender="male",
            phone="555-1005",
            address="789 Pine St, Anytown, ST 12345",
            emergency_contact="Susan Davis (daughter) - 555-1006",
            insurance_id="INS456789123",
            status="active"
        ))
        
        patient4 = create_patient(store, PatientCreate(
            first_name="Emily",
            last_name="Wilson",
            date_of_birth="1992-09-30",
            gender="female",
            phone="555-1007",
            email="emily.wilson@email.com",
            address="321 Elm St, Anytown, ST 12345",
            emergency_contact="Tom Wilson (father) - 555-1008",
            insurance_id="INS789123456",
            status="active"
        ))
    
    # Get user and patient IDs for foreign keys
    users = list(store[_USERS_COLLECTION].values())
    patients = list(store[_PATIENTS_COLLECTION].values())
    
    physician1_id = next(u["id"] for u in users if u["first_name"] == "Sarah" and u["last_name"] == "Johnson")
    physician2_id = next(u["id"] for u in users if u["first_name"] == "Michael" and u["last_name"] == "Chen")
    nurse1_id = next(u["id"] for u in users if u["first_name"] == "Jennifer" and u["last_name"] == "Williams")
    
    patient1_id = next(p["id"] for p in patients if p["first_name"] == "John" and p["last_name"] == "Smith")
    patient2_id = next(p["id"] for p in patients if p["first_name"] == "Maria" and p["last_name"] == "Garcia")
    patient3_id = next(p["id"] for p in patients if p["first_name"] == "Robert" and p["last_name"] == "Davis")
    patient4_id = next(p["id"] for p in patients if p["first_name"] == "Emily" and p["last_name"] == "Wilson")
    
    # Seed medications
    if not store[_MEDICATIONS_COLLECTION]:
        create_medication(store, MedicationCreate(
            patient_id=patient1_id,
            medication_name="Lisinopril",
            dosage="10mg",
            frequency="Once daily",
            route="oral",
            prescribed_by=physician1_id,
            start_date=datetime.utcnow(),
            end_date=datetime.utcnow() + timedelta(days=90),
            instructions="Take with food. Monitor blood pressure regularly.",
            status="active"
        ))
        
        create_medication(store, MedicationCreate(
            patient_id=patient2_id,
            medication_name="Metformin",
            dosage="500mg",
            frequency="Twice daily",
            route="oral",
            prescribed_by=physician1_id,
            start_date=datetime.utcnow(),
            end_date=datetime.utcnow() + timedelta(days=30),
            instructions="Take with meals. Check blood glucose levels.",
            status="active"
        ))
        
        create_medication(store, MedicationCreate(
            patient_id=patient3_id,
            medication_name="Aspirin",
            dosage="81mg",
            frequency="Once daily",
            route="oral",
            prescribed_by=physician2_id,
            start_date=datetime.utcnow() - timedelta(days=30),
            instructions="Take for cardioprotection.",
            status="active"
        ))
        
        create_medication(store, MedicationCreate(
            patient_id=patient4_id,
            medication_name="Ibuprofen",
            dosage="400mg",
            frequency="As needed",
            route="oral",
            prescribed_by=physician2_id,
            start_date=datetime.utcnow() - timedelta(days=7),
            end_date=datetime.utcnow() + timedelta(days=7),
            instructions="Take with food for pain relief. Maximum 3 times daily.",
            status="completed"
        ))
    
    # Seed lab orders
    if not store[_LAB_ORDERS_COLLECTION]:
        create_lab_order(store, LabOrderCreate(
            patient_id=patient1_id,
            test_name="Complete Blood Count",
            test_code="CBC",
            ordered_by=physician1_id,
            priority="routine",
            clinical_notes="Routine annual physical examination",
            collection_date=datetime.utcnow() + timedelta(days=1),
            status="pending"
        ))
        
        create_lab_order(store, LabOrderCreate(
            patient_id=patient2_id,
            test_name="Hemoglobin A1C",
            test_code="HbA1c",
            ordered_by=physician1_id,
            priority="routine",
            clinical_notes="Diabetes monitoring - 3 month follow-up",
            collection_date=datetime.utcnow() + timedelta(hours=2),
            status="collected"
        ))
        
        create_lab_order(store, LabOrderCreate(
            patient_id=patient3_id,
            test_name="Lipid Panel",
            test_code="LIPID",
            ordered_by=physician2_id,
            priority="urgent",
            clinical_notes="Cardiovascular risk assessment",
            collection_date=datetime.utcnow() - timedelta(hours=6),
            status="processing"
        ))
        
        create_lab_order(store, LabOrderCreate(
            patient_id=patient4_id,
            test_name="Urinalysis",
            test_code="UA",
            ordered_by=physician2_id,
            priority="stat",
            clinical_notes="Suspected UTI - patient reports dysuria and frequency",
            collection_date=datetime.utcnow() - timedelta(hours=2),
            status="completed"
        ))