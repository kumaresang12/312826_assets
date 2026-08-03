import uuid
import hashlib
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import *

# Collection keys
USERS_COLLECTION = "users"
PATIENTS_COLLECTION = "patients"
DOCTORS_COLLECTION = "doctors"
AVAILABILITY_SLOTS_COLLECTION = "availability_slots"
APPOINTMENTS_COLLECTION = "appointments"
AUDIT_LOGS_COLLECTION = "audit_logs"

def _hash_password(password: str) -> str:
    """Hash password using SHA-256."""
    return hashlib.sha256(password.encode()).hexdigest()

def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash."""
    return _hash_password(password) == hashed

def _generate_token() -> str:
    """Generate a simple token for auth."""
    return str(uuid.uuid4())

# User functions
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    """Create a new user with hashed password."""
    # Check email uniqueness
    for user in store[USERS_COLLECTION].values():
        if user["email"] == data.email:
            raise ValueError("Email already exists")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    user = {
        "id": user_id,
        "email": data.email,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "role": data.role,
        "is_active": data.is_active,
        "password_hash": _hash_password(data.password),
        "last_login": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[USERS_COLLECTION][user_id] = user
    create_audit_log(store, "USER", user_id, "CREATE", user_id, None, None, None)
    return user

def get_users(store: dict[str, Any], role: str = None, active_only: bool = True,
              search: str = None, page: int = 1, page_size: int = 20) -> dict:
    """Get filtered list of users with pagination."""
    items = list(store[USERS_COLLECTION].values())
    
    # Filter by role
    if role:
        items = [u for u in items if u.get("role") == role]
    
    # Filter by active status
    if active_only:
        items = [u for u in items if u.get("is_active", True)]
    
    # Search in name and email
    if search:
        search_lower = search.lower()
        items = [u for u in items if 
                search_lower in u.get("first_name", "").lower() or
                search_lower in u.get("last_name", "").lower() or
                search_lower in u.get("email", "").lower()]
    
    # Sort by created_at desc
    items.sort(key=lambda u: u.get("created_at", ""), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Remove password_hash from response
    for user in paginated:
        user.pop("password_hash", None)
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user by ID."""
    return store[USERS_COLLECTION].get(user_id)

def authenticate_user(store: dict[str, Any], email: str, password: str) -> dict:
    """Authenticate user and return login response."""
    for user in store[USERS_COLLECTION].values():
        if user["email"] == email and _verify_password(password, user["password_hash"]):
            if not user.get("is_active", True):
                raise ValueError("Account is inactive")
            
            # Update last login
            user["last_login"] = datetime.utcnow()
            
            # Create audit log
            create_audit_log(store, "USER", user["id"], "LOGIN", user["id"], None, None, None)
            
            # Generate token
            token = _generate_token()
            
            # Remove password from response
            user_data = {k: v for k, v in user.items() if k != "password_hash"}
            
            return {
                "user": user_data,
                "access_token": token,
                "role": user["role"]
            }
    
    raise ValueError("Invalid credentials")

# Patient functions
def create_patient(store: dict[str, Any], user_id: str, data: PatientCreate) -> dict:
    """Create a patient profile."""
    # Verify user exists
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        raise ValueError("User not found")
    
    patient_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    patient = {
        "id": patient_id,
        "user_id": user_id,
        "first_name": user["first_name"],
        "last_name": user["last_name"],
        "email": user["email"],
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    store[PATIENTS_COLLECTION][patient_id] = patient
    create_audit_log(store, "PATIENT", patient_id, "CREATE", user_id, None, None, None)
    return patient

def get_patient_by_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get patient by user_id."""
    for patient in store[PATIENTS_COLLECTION].values():
        if patient["user_id"] == user_id:
            return patient
    return None

def update_patient(store: dict[str, Any], user_id: str, data: PatientUpdateRequest) -> Optional[dict]:
    """Update patient profile."""
    patient = get_patient_by_user(store, user_id)
    if not patient:
        return None
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        patient[field] = value
    
    patient["updated_at"] = datetime.utcnow()
    
    create_audit_log(store, "PATIENT", patient["id"], "UPDATE", user_id, data.model_dump(exclude_unset=True), None, None)
    return patient

# Doctor functions
def create_doctor(store: dict[str, Any], user_id: str, data: DoctorCreate) -> dict:
    """Create a doctor profile."""
    # Verify user exists
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        raise ValueError("User not found")
    
    # Check license number uniqueness
    for doctor in store[DOCTORS_COLLECTION].values():
        if doctor["license_number"] == data.license_number:
            raise ValueError("License number already exists")
    
    doctor_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    doctor = {
        "id": doctor_id,
        "user_id": user_id,
        "first_name": user["first_name"],
        "last_name": user["last_name"],
        "email": user["email"],
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    store[DOCTORS_COLLECTION][doctor_id] = doctor
    create_audit_log(store, "DOCTOR", doctor_id, "CREATE", user_id, None, None, None)
    return doctor

def get_doctors(store: dict[str, Any], specialization: str = None, availability_date: date = None,
                page: int = 1, page_size: int = 20) -> dict:
    """Get filtered list of doctors."""
    items = list(store[DOCTORS_COLLECTION].values())
    
    # Filter by specialization
    if specialization:
        items = [d for d in items if specialization.lower() in d.get("specialization", "").lower()]
    
    # Filter by availability on specific date
    if availability_date:
        available_doctors = set()
        for slot in store[AVAILABILITY_SLOTS_COLLECTION].values():
            if (slot.get("date") == availability_date.isoformat() and 
                slot.get("is_available", True)):
                available_doctors.add(slot["doctor_id"])
        items = [d for d in items if d["id"] in available_doctors]
    
    # Sort by name
    items.sort(key=lambda d: (d.get("first_name", ""), d.get("last_name", "")))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_doctor(store: dict[str, Any], doctor_id: str) -> Optional[dict]:
    """Get doctor by ID."""
    return store[DOCTORS_COLLECTION].get(doctor_id)

def get_doctor_by_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get doctor by user_id."""
    for doctor in store[DOCTORS_COLLECTION].values():
        if doctor["user_id"] == user_id:
            return doctor
    return None

# Availability slot functions
def create_availability_slot(store: dict[str, Any], doctor_id: str, data: AvailabilitySlotCreateRequest) -> dict:
    """Create an availability slot."""
    # Verify doctor exists
    if not store[DOCTORS_COLLECTION].get(doctor_id):
        raise ValueError("Doctor not found")
    
    # Check for overlapping slots
    for slot in store[AVAILABILITY_SLOTS_COLLECTION].values():
        if (slot["doctor_id"] == doctor_id and 
            slot["date"] == data.date.isoformat() and
            _times_overlap(data.start_time, data.end_time, slot["start_time"], slot["end_time"])):
            raise ValueError("Overlapping time slot")
    
    slot_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate end_time if not provided (assume 1 hour slots)
    end_time = _calculate_end_time(data.start_time, 60) if not hasattr(data, 'end_time') else data.end_time
    
    slot = {
        "id": slot_id,
        "doctor_id": doctor_id,
        "date": data.date.isoformat(),
        "start_time": data.start_time,
        "end_time": end_time,
        "is_available": True,
        "slot_type": data.slot_type,
        "created_at": now,
        "updated_at": now
    }
    
    store[AVAILABILITY_SLOTS_COLLECTION][slot_id] = slot
    create_audit_log(store, "AVAILABILITY_SLOT", slot_id, "CREATE", doctor_id, None, None, None)
    return slot

def get_availability_slots(store: dict[str, Any], doctor_id: str, start_date: date = None,
                          end_date: date = None) -> dict:
    """Get availability slots for a doctor."""
    items = []
    
    for slot in store[AVAILABILITY_SLOTS_COLLECTION].values():
        if slot["doctor_id"] != doctor_id:
            continue
        
        slot_date = datetime.fromisoformat(slot["date"]).date()
        
        if start_date and slot_date < start_date:
            continue
        if end_date and slot_date > end_date:
            continue
        
        items.append(slot)
    
    # Sort by date and start_time
    items.sort(key=lambda s: (s["date"], s["start_time"]))
    
    return {
        "data": items,
        "total": len(items)
    }

def update_availability_slot(store: dict[str, Any], slot_id: str, data: AvailabilitySlotUpdateRequest) -> Optional[dict]:
    """Update availability slot."""
    slot = store[AVAILABILITY_SLOTS_COLLECTION].get(slot_id)
    if not slot:
        return None
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        slot[field] = value
    
    slot["updated_at"] = datetime.utcnow()
    
    create_audit_log(store, "AVAILABILITY_SLOT", slot_id, "UPDATE", slot["doctor_id"], 
                    data.model_dump(exclude_unset=True), None, None)
    return slot

def delete_availability_slot(store: dict[str, Any], slot_id: str) -> bool:
    """Delete availability slot."""
    if slot_id not in store[AVAILABILITY_SLOTS_COLLECTION]:
        return False
    
    # Check if any appointments exist for this slot
    slot = store[AVAILABILITY_SLOTS_COLLECTION][slot_id]
    for appointment in store[APPOINTMENTS_COLLECTION].values():
        if (appointment["doctor_id"] == slot["doctor_id"] and
            appointment["appointment_date"] == slot["date"] and
            appointment["start_time"] == slot["start_time"]):
            raise ValueError("Cannot delete slot with existing appointments")
    
    del store[AVAILABILITY_SLOTS_COLLECTION][slot_id]
    create_audit_log(store, "AVAILABILITY_SLOT", slot_id, "DELETE", slot["doctor_id"], None, None, None)
    return True

# Appointment functions
def create_appointment(store: dict[str, Any], patient_id: str, data: AppointmentCreateRequest) -> dict:
    """Create a new appointment."""
    # Verify patient and doctor exist
    patient = store[PATIENTS_COLLECTION].get(patient_id)
    doctor = store[DOCTORS_COLLECTION].get(data.doctor_id)
    
    if not patient:
        raise ValueError("Patient not found")
    if not doctor:
        raise ValueError("Doctor not found")
    
    # Check if slot is available
    slot_available = False
    for slot in store[AVAILABILITY_SLOTS_COLLECTION].values():
        if (slot["doctor_id"] == data.doctor_id and
            slot["date"] == data.appointment_date.isoformat() and
            slot["start_time"] == data.start_time and
            slot.get("is_available", True)):
            slot_available = True
            break
    
    if not slot_available:
        raise ValueError("Selected time slot is not available")
    
    # Check for duplicate appointments
    for appointment in store[APPOINTMENTS_COLLECTION].values():
        if (appointment["patient_id"] == patient_id and
            appointment["doctor_id"] == data.doctor_id and
            appointment["appointment_date"] == data.appointment_date.isoformat() and
            appointment["start_time"] == data.start_time and
            appointment["status"] not in ["CANCELLED"]):
            raise ValueError("Appointment already exists for this time slot")
    
    appointment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate end time (assume 1 hour appointments)
    end_time = _calculate_end_time(data.start_time, 60)
    
    appointment = {
        "id": appointment_id,
        "patient_id": patient_id,
        "doctor_id": data.doctor_id,
        "appointment_date": data.appointment_date.isoformat(),
        "start_time": data.start_time,
        "end_time": end_time,
        "status": "PENDING_APPROVAL",
        "appointment_type": data.appointment_type,
        "notes": data.notes,
        "rejection_reason": None,
        "patient": patient,
        "doctor": doctor,
        "created_at": now,
        "updated_at": now
    }
    
    store[APPOINTMENTS_COLLECTION][appointment_id] = appointment
    create_audit_log(store, "APPOINTMENT", appointment_id, "CREATE", patient["user_id"], None, None, None)
    return appointment

def get_appointments(store: dict[str, Any], patient_id: str = None, doctor_id: str = None,
                    status: str = None, date: date = None, page: int = 1, page_size: int = 20) -> dict:
    """Get filtered appointments with pagination."""
    items = list(store[APPOINTMENTS_COLLECTION].values())
    
    # Apply filters
    if patient_id:
        items = [a for a in items if a["patient_id"] == patient_id]
    if doctor_id:
        items = [a for a in items if a["doctor_id"] == doctor_id]
    if status:
        items = [a for a in items if a["status"] == status]
    if date:
        items = [a for a in items if a["appointment_date"] == date.isoformat()]
    
    # Sort by appointment date and time
    items.sort(key=lambda a: (a["appointment_date"], a["start_time"]), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    """Get appointment with patient and doctor details."""
    appointment = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not appointment:
        return None
    
    # Include patient and doctor details
    patient = store[PATIENTS_COLLECTION].get(appointment["patient_id"])
    doctor = store[DOCTORS_COLLECTION].get(appointment["doctor_id"])
    
    appointment["patient"] = patient
    appointment["doctor"] = doctor
    
    return appointment

def cancel_appointment(store: dict[str, Any], appointment_id: str, user_id: str) -> bool:
    """Cancel an appointment."""
    appointment = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not appointment:
        return False
    
    # Check if user has permission (patient can cancel with 24h notice, admin can always cancel)
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return False
    
    if user["role"] == "PATIENT":
        # Check 24-hour notice for patients
        appointment_datetime = datetime.fromisoformat(f"{appointment['appointment_date']}T{appointment['start_time']}")
        if datetime.utcnow() + timedelta(hours=24) > appointment_datetime:
            raise ValueError("Cannot cancel appointment with less than 24 hours notice")
    
    appointment["status"] = "CANCELLED"
    appointment["updated_at"] = datetime.utcnow()
    
    create_audit_log(store, "APPOINTMENT", appointment_id, "UPDATE", user_id, 
                    {"status": "CANCELLED"}, None, None)
    return True

def approve_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    """Approve a pending appointment."""
    appointment = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not appointment:
        return None
    
    if appointment["status"] != "PENDING_APPROVAL":
        raise ValueError("Only pending appointments can be approved")
    
    appointment["status"] = "CONFIRMED"
    appointment["updated_at"] = datetime.utcnow()
    
    create_audit_log(store, "APPOINTMENT", appointment_id, "UPDATE", "admin", 
                    {"status": "CONFIRMED"}, None, None)
    return appointment

def reject_appointment(store: dict[str, Any], appointment_id: str, reason: str = None) -> Optional[dict]:
    """Reject a pending appointment."""
    appointment = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not appointment:
        return None
    
    if appointment["status"] != "PENDING_APPROVAL":
        raise ValueError("Only pending appointments can be rejected")
    
    appointment["status"] = "CANCELLED"
    appointment["rejection_reason"] = reason
    appointment["updated_at"] = datetime.utcnow()
    
    create_audit_log(store, "APPOINTMENT", appointment_id, "UPDATE", "admin",
                    {"status": "CANCELLED", "rejection_reason": reason}, None, None)
    return appointment

# Audit log functions
def create_audit_log(store: dict[str, Any], entity_type: str, entity_id: str, action: str,
                    user_id: str, changes: dict = None, ip_address: str = None,
                    user_agent: str = None) -> dict:
    """Create an audit log entry."""
    log_id = str(uuid.uuid4())
    
    # Get user email
    user = store[USERS_COLLECTION].get(user_id)
    user_email = user["email"] if user else "unknown"
    
    log = {
        "id": log_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "action": action,
        "user_id": user_id,
        "user_email": user_email,
        "changes": changes,
        "ip_address": ip_address,
        "user_agent": user_agent,
        "timestamp": datetime.utcnow()
    }
    
    store[AUDIT_LOGS_COLLECTION][log_id] = log
    return log

def get_audit_logs(store: dict[str, Any], entity_type: str = None, action: str = None,
                  user_id: str = None, start_date: date = None, end_date: date = None,
                  page: int = 1, page_size: int = 20) -> dict:
    """Get filtered audit logs."""
    items = list(store[AUDIT_LOGS_COLLECTION].values())
    
    # Apply filters
    if entity_type:
        items = [l for l in items if l["entity_type"] == entity_type]
    if action:
        items = [l for l in items if l["action"] == action]
    if user_id:
        items = [l for l in items if l["user_id"] == user_id]
    if start_date:
        items = [l for l in items if l["timestamp"].date() >= start_date]
    if end_date:
        items = [l for l in items if l["timestamp"].date() <= end_date]
    
    # Sort by timestamp desc
    items.sort(key=lambda l: l["timestamp"], reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

# Utility functions
def _times_overlap(start1: str, end1: str, start2: str, end2: str) -> bool:
    """Check if two time ranges overlap."""
    return start1 < end2 and end1 > start2

def _calculate_end_time(start_time: str, duration_minutes: int) -> str:
    """Calculate end time given start time and duration."""
    start_hour, start_minute = map(int, start_time.split(':'))
    total_minutes = start_hour * 60 + start_minute + duration_minutes
    end_hour = (total_minutes // 60) % 24
    end_minute = total_minutes % 60
    return f"{end_hour:02d}:{end_minute:02d}"

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Check if already seeded
    if store[USERS_COLLECTION]:
        return
    
    today = date.today()
    
    # Create users
    admin_user = create_user(store, UserCreate(
        email="admin@hospital.com",
        password="AdminPass123!",
        first_name="System",
        last_name="Administrator",
        role="ADMIN"
    ))
    
    patient_user = create_user(store, UserCreate(
        email="john.doe@email.com",
        password="PatientPass123!",
        first_name="John",
        last_name="Doe",
        role="PATIENT"
    ))
    
    doctor_user1 = create_user(store, UserCreate(
        email="dr.smith@hospital.com",
        password="DoctorPass123!",
        first_name="Sarah",
        last_name="Smith",
        role="DOCTOR"
    ))
    
    doctor_user2 = create_user(store, UserCreate(
        email="dr.johnson@hospital.com",
        password="DoctorPass123!",
        first_name="Michael",
        last_name="Johnson",
        role="DOCTOR"
    ))
    
    # Create patients
    patient1 = create_patient(store, patient_user["id"], PatientCreate(
        phone="+1-555-0123",
        date_of_birth=date(1985, 6, 15),
        medical_history="Hypertension, seasonal allergies",
        allergies="Peanuts, shellfish",
        emergency_contact_name="Jane Doe",
        emergency_contact_phone="+1-555-0124"
    ))
    
    # Create doctors
    doctor1 = create_doctor(store, doctor_user1["id"], DoctorCreate(
        specialization="Cardiology",
        license_number="MD001234",
        phone="+1-555-0200",
        office_address="123 Medical Center Dr, Suite 200",
        bio="Board-certified cardiologist with 15 years of experience",
        availability_status="AVAILABLE"
    ))
    
    doctor2 = create_doctor(store, doctor_user2["id"], DoctorCreate(
        specialization="General Practice",
        license_number="MD005678",
        phone="+1-555-0201",
        office_address="123 Medical Center Dr, Suite 100",
        bio="Family medicine physician specializing in preventive care",
        availability_status="AVAILABLE"
    ))
    
    # Create availability slots
    for i in range(5):
        slot_date = today + timedelta(days=i+1)
        for hour in [9, 10, 11, 14, 15, 16]:
            create_availability_slot(store, doctor1["id"], AvailabilitySlotCreateRequest(
                date=slot_date,
                start_time=f"{hour:02d}:00",
                end_time=f"{hour+1:02d}:00",
                slot_type="REGULAR"
            ))
            
            create_availability_slot(store, doctor2["id"], AvailabilitySlotCreateRequest(
                date=slot_date,
                start_time=f"{hour:02d}:00",
                end_time=f"{hour+1:02d}:00",
                slot_type="REGULAR"
            ))
    
    # Create sample appointments
    tomorrow = today + timedelta(days=1)
    create_appointment(store, patient1["id"], AppointmentCreateRequest(
        doctor_id=doctor1["id"],
        appointment_date=tomorrow,
        start_time="10:00",
        appointment_type="CONSULTATION",
        notes="Follow-up for blood pressure monitoring"
    ))
    
    next_week = today + timedelta(days=7)
    create_appointment(store, patient1["id"], AppointmentCreateRequest(
        doctor_id=doctor2["id"],
        appointment_date=next_week,
        start_time="14:00",
        appointment_type="CHECKUP",
        notes="Annual physical examination"
    ))