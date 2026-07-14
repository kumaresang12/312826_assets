import uuid
import hashlib
import jwt
from datetime import datetime, timedelta, date
from typing import Any, Optional, Dict
from src.database import get_store
from src.schemas import (
    CreatePatientRequest, UpdatePatientRequest,
    CreateUserRequest, UpdateUserRequest,
    LoginResponse, ValidateDuplicateRequest, ValidateDuplicateResponse
)

# Collections
PATIENTS_COLLECTION = "patients"
USERS_COLLECTION = "users"
AUDIT_LOGS_COLLECTION = "audit_logs"

# JWT Secret (in production, use environment variable)
JWT_SECRET = "your-secret-key-change-in-production"
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

def _hash_password(password: str) -> str:
    """Hash password using SHA-256 (in production, use bcrypt)"""
    return hashlib.sha256(password.encode()).hexdigest()

def _verify_password(password: str, password_hash: str) -> bool:
    """Verify password against hash"""
    return _hash_password(password) == password_hash

def _next_mrn(store: dict[str, Any]) -> str:
    """Generate next sequential MRN"""
    count = len(store[PATIENTS_COLLECTION])
    return f"MRN-{count + 1:06d}"

def _create_audit_log(store: dict[str, Any], patient_id: str, action: str, 
                     field_changes: dict, performed_by: str = "system", 
                     performed_by_role: str = "admin", ip_address: str = None) -> dict:
    """Create audit log entry"""
    log_id = str(uuid.uuid4())
    log_entry = {
        "id": log_id,
        "patient_id": patient_id,
        "action": action,
        "field_changes": field_changes,
        "performed_by": performed_by,
        "performed_by_role": performed_by_role,
        "timestamp": datetime.utcnow(),
        "ip_address": ip_address
    }
    store[AUDIT_LOGS_COLLECTION][log_id] = log_entry
    return log_entry

# Patient operations
def create_patient(store: dict[str, Any], data: CreatePatientRequest) -> dict:
    """Create a new patient"""
    patient_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Check for duplicates first
    duplicate_check = validate_patient_duplicate(store, ValidateDuplicateRequest(
        first_name=data.first_name,
        last_name=data.last_name,
        date_of_birth=data.date_of_birth,
        phone=data.phone
    ))
    
    patient = {
        "id": patient_id,
        "mrn": _next_mrn(store),
        **data.model_dump(),
        "status": "active",
        "version": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    store[PATIENTS_COLLECTION][patient_id] = patient
    
    # Create audit log
    _create_audit_log(
        store, patient_id, "created", 
        {"patient_created": patient}, 
        "system", "admin"
    )
    
    return patient

def get_patients(store: dict[str, Any], search: str = None, status: str = None,
                sort_by: str = "last_name", order: str = "asc", 
                page: int = 1, page_size: int = 20) -> dict:
    """Get patients with filtering and pagination"""
    items = list(store[PATIENTS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            item for item in items 
            if search_lower in item.get("first_name", "").lower() or
               search_lower in item.get("last_name", "").lower()
        ]
    
    # Status filter
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "date_of_birth":
        items.sort(key=lambda i: i.get("date_of_birth") or date.min, reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by, "")), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    """Get patient by ID"""
    return store[PATIENTS_COLLECTION].get(patient_id)

def update_patient(store: dict[str, Any], patient_id: str, data: UpdatePatientRequest) -> Optional[dict]:
    """Update patient with optimistic concurrency control"""
    patient = store[PATIENTS_COLLECTION].get(patient_id)
    if not patient:
        return None
    
    # Version check for optimistic concurrency
    if data.version is not None and data.version != patient["version"]:
        return None
    
    # Track changes for audit log
    changes = {}
    update_data = data.model_dump(exclude_unset=True, exclude={"version"})
    
    for field, new_value in update_data.items():
        old_value = patient.get(field)
        if old_value != new_value:
            changes[field] = {"from": old_value, "to": new_value}
    
    # Apply updates
    for field, value in update_data.items():
        patient[field] = value
    
    patient["version"] += 1
    patient["updated_at"] = datetime.utcnow()
    
    # Create audit log if there were changes
    if changes:
        action = "status_changed" if "status" in changes else "updated"
        _create_audit_log(store, patient_id, action, changes, "system", "admin")
    
    return patient

def validate_patient_duplicate(store: dict[str, Any], data: ValidateDuplicateRequest) -> ValidateDuplicateResponse:
    """Check for potential patient duplicates"""
    patients = list(store[PATIENTS_COLLECTION].values())
    potential_matches = []
    
    for patient in patients:
        # Check exact match on name and DOB
        if (patient.get("first_name", "").lower() == data.first_name.lower() and
            patient.get("last_name", "").lower() == data.last_name.lower() and
            patient.get("date_of_birth") == data.date_of_birth):
            potential_matches.append(patient)
        # Also check phone if provided
        elif data.phone and patient.get("phone") == data.phone:
            potential_matches.append(patient)
    
    return ValidateDuplicateResponse(
        has_duplicates=len(potential_matches) > 0,
        potential_matches=potential_matches
    )

def get_patient_history(store: dict[str, Any], patient_id: str, page: int = 1, page_size: int = 10) -> dict:
    """Get patient audit history"""
    logs = [
        log for log in store[AUDIT_LOGS_COLLECTION].values()
        if log.get("patient_id") == patient_id
    ]
    
    # Sort by timestamp descending
    logs.sort(key=lambda x: x.get("timestamp", datetime.min), reverse=True)
    
    # Paginate
    total = len(logs)
    start = (page - 1) * page_size
    paginated = logs[start : start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

# User operations
def create_user(store: dict[str, Any], data: CreateUserRequest) -> dict:
    """Create a new user"""
    # Check username uniqueness
    for user in store[USERS_COLLECTION].values():
        if user.get("username") == data.username:
            raise ValueError("Username already exists")
        if user.get("email") == data.email:
            raise ValueError("Email already exists")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    user = {
        "id": user_id,
        "username": data.username,
        "password_hash": _hash_password(data.password),
        "email": data.email,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "role": data.role,
        "department": data.department,
        "status": "active",
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[USERS_COLLECTION][user_id] = user
    
    # Return user without password_hash
    return {k: v for k, v in user.items() if k != "password_hash"}

def get_users(store: dict[str, Any], role: str = None, status: str = None,
              page: int = 1, page_size: int = 20) -> dict:
    """Get users with filtering"""
    items = list(store[USERS_COLLECTION].values())
    
    # Remove password_hash from all users
    items = [{k: v for k, v in user.items() if k != "password_hash"} for user in items]
    
    # Role filter
    if role:
        items = [item for item in items if item.get("role") == role]
    
    # Status filter
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Sort by last_name
    items.sort(key=lambda x: x.get("last_name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user by ID"""
    user = store[USERS_COLLECTION].get(user_id)
    if user:
        # Return without password_hash
        return {k: v for k, v in user.items() if k != "password_hash"}
    return None

def update_user(store: dict[str, Any], user_id: str, data: UpdateUserRequest) -> Optional[dict]:
    """Update user"""
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    # Check email uniqueness if changing email
    if data.email and data.email != user.get("email"):
        for other_user in store[USERS_COLLECTION].values():
            if other_user.get("id") != user_id and other_user.get("email") == data.email:
                raise ValueError("Email already exists")
    
    # Apply updates
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        user[field] = value
    
    user["updated_at"] = datetime.utcnow()
    
    # Return without password_hash
    return {k: v for k, v in user.items() if k != "password_hash"}

def delete_user(store: dict[str, Any], user_id: str) -> bool:
    """Deactivate user (soft delete)"""
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return False
    
    user["status"] = "inactive"
    user["updated_at"] = datetime.utcnow()
    return True

def login(store: dict[str, Any], username: str, password: str) -> Optional[LoginResponse]:
    """Authenticate user and generate JWT token"""
    # Find user by username
    user = None
    for u in store[USERS_COLLECTION].values():
        if u.get("username") == username and u.get("status") == "active":
            user = u
            break
    
    if not user or not _verify_password(password, user["password_hash"]):
        return None
    
    # Update last login
    user["last_login"] = datetime.utcnow()
    user["updated_at"] = datetime.utcnow()
    
    # Generate JWT token
    expires_at = datetime.utcnow() + timedelta(hours=JWT_EXPIRATION_HOURS)
    payload = {
        "user_id": user["id"],
        "username": user["username"],
        "role": user["role"],
        "exp": expires_at
    }
    token = jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    
    # Return response without password_hash
    user_data = {k: v for k, v in user.items() if k != "password_hash"}
    
    return LoginResponse(
        token=token,
        user=user_data,
        expires_at=expires_at
    )

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed users
    if not store[USERS_COLLECTION]:
        admin_user = CreateUserRequest(
            username="admin",
            password="admin123",
            email="admin@hospital.com",
            first_name="System",
            last_name="Administrator",
            role="admin",
            department="IT"
        )
        create_user(store, admin_user)
        
        doctor_user = CreateUserRequest(
            username="dr.smith",
            password="doctor123",
            email="dr.smith@hospital.com", 
            first_name="John",
            last_name="Smith",
            role="doctor",
            department="Cardiology"
        )
        create_user(store, doctor_user)
        
        nurse_user = CreateUserRequest(
            username="nurse.johnson",
            password="nurse123",
            email="nurse.johnson@hospital.com",
            first_name="Mary",
            last_name="Johnson", 
            role="nurse",
            department="Emergency"
        )
        create_user(store, nurse_user)
    
    # Seed patients
    if not store[PATIENTS_COLLECTION]:
        patient1 = CreatePatientRequest(
            first_name="Alice",
            last_name="Williams",
            date_of_birth=date(1985, 5, 15),
            gender="female",
            phone="555-0101",
            email="alice.williams@email.com",
            address="123 Main St",
            city="Springfield",
            state="IL",
            zip_code="62701",
            emergency_contact_name="Bob Williams",
            emergency_contact_phone="555-0102",
            insurance_provider="Blue Cross",
            insurance_policy_number="BC123456789"
        )
        create_patient(store, patient1)
        
        patient2 = CreatePatientRequest(
            first_name="Robert",
            last_name="Davis",
            date_of_birth=date(1972, 11, 30),
            gender="male",
            phone="555-0201",
            email="robert.davis@email.com",
            address="456 Oak Ave",
            city="Springfield", 
            state="IL",
            zip_code="62702",
            emergency_contact_name="Susan Davis",
            emergency_contact_phone="555-0202",
            insurance_provider="Aetna",
            insurance_policy_number="AET987654321"
        )
        create_patient(store, patient2)
        
        patient3 = CreatePatientRequest(
            first_name="Maria",
            last_name="Garcia",
            date_of_birth=date(1990, 8, 22),
            gender="female", 
            phone="555-0301",
            email="maria.garcia@email.com",
            address="789 Pine Rd",
            city="Springfield",
            state="IL", 
            zip_code="62703",
            emergency_contact_name="Carlos Garcia",
            emergency_contact_phone="555-0302",
            insurance_provider="Cigna",
            insurance_policy_number="CIG456789012"
        )
        create_patient(store, patient3)