import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from src.schemas import (
    PatientRequest, PatientUpdate,
    AppointmentRequest, AppointmentUpdate,
    InvoiceRequest, InvoiceUpdate,
    MedicationRequest, MedicationUpdate,
    UserRequest, UserUpdate
)

# Collection names
PATIENTS_COLLECTION = "patients"
APPOINTMENTS_COLLECTION = "appointments"
INVOICES_COLLECTION = "invoices"
MEDICATIONS_COLLECTION = "medications"
USERS_COLLECTION = "users"

# Patient operations
def _generate_mrn(store: dict[str, Any]) -> str:
    today = date.today()
    today_str = today.strftime("%Y%m%d")
    existing_count = sum(1 for p in store[PATIENTS_COLLECTION].values() 
                        if p.get("mrn", "").startswith(f"MRN-{today_str}"))
    return f"MRN-{today_str}-{existing_count + 1:03d}"

def create_patient(store: dict[str, Any], data: PatientRequest) -> dict:
    # Check email uniqueness
    for patient in store[PATIENTS_COLLECTION].values():
        if patient.get("email") == data.email:
            raise ValueError("Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "mrn": _generate_mrn(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[PATIENTS_COLLECTION][record_id] = record
    return record

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[PATIENTS_COLLECTION].get(patient_id)

def get_patients(store: dict[str, Any], search: str = None, status: str = None, 
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PATIENTS_COLLECTION].values())
    
    # Search by name, MRN, or phone
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in (i.get("first_name", "") + " " + i.get("last_name", "")).lower() or
            search_lower in i.get("mrn", "").lower() or
            search_lower in i.get("phone", "").lower()
        )]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by last_name then first_name
    items.sort(key=lambda i: (i.get("last_name", ""), i.get("first_name", "")))
    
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

def update_patient(store: dict[str, Any], patient_id: str, data: PatientRequest) -> Optional[dict]:
    record = store[PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return None
    
    # Check email uniqueness if changed
    if data.email != record.get("email"):
        for pid, patient in store[PATIENTS_COLLECTION].items():
            if pid != patient_id and patient.get("email") == data.email:
                raise ValueError("Email already exists")
    
    # Update all fields from request (full update)
    update_data = data.model_dump()
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

# Appointment operations
def create_appointment(store: dict[str, Any], data: AppointmentRequest) -> dict:
    # Validate patient exists
    if not store[PATIENTS_COLLECTION].get(data.patient_id):
        raise ValueError("Patient not found")
    
    # Validate doctor exists and has doctor role
    doctor = store[USERS_COLLECTION].get(data.doctor_id)
    if not doctor or doctor.get("role") != "doctor":
        raise ValueError("Doctor not found")
    
    # Check doctor availability (no overlapping appointments)
    appointment_start = data.appointment_datetime
    appointment_end = appointment_start + timedelta(minutes=data.duration_minutes)
    
    for appt in store[APPOINTMENTS_COLLECTION].values():
        if (appt.get("doctor_id") == data.doctor_id and 
            appt.get("status") not in ["cancelled", "no_show", "completed"]):
            existing_start = datetime.fromisoformat(appt["appointment_datetime"].replace('Z', '+00:00'))
            existing_end = existing_start + timedelta(minutes=appt.get("duration_minutes", 30))
            
            if (appointment_start < existing_end and appointment_end > existing_start):
                raise ValueError("Doctor is not available at this time")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get patient and doctor names for response
    patient = store[PATIENTS_COLLECTION][data.patient_id]
    patient_name = f"{patient.get('first_name', '')} {patient.get('last_name', '')}"
    doctor_name = f"{doctor.get('first_name', '')} {doctor.get('last_name', '')}"
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "appointment_datetime": data.appointment_datetime.isoformat() + "Z",
        "patient_name": patient_name,
        "doctor_name": doctor_name,
        "created_at": now,
        "updated_at": now,
    }
    store[APPOINTMENTS_COLLECTION][record_id] = record
    return record

def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    record = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not record:
        return None
    
    # Ensure patient_name and doctor_name are populated
    if "patient_name" not in record and record.get("patient_id"):
        patient = store[PATIENTS_COLLECTION].get(record["patient_id"])
        if patient:
            record["patient_name"] = f"{patient.get('first_name', '')} {patient.get('last_name', '')}"
    
    if "doctor_name" not in record and record.get("doctor_id"):
        doctor = store[USERS_COLLECTION].get(record["doctor_id"])
        if doctor:
            record["doctor_name"] = f"{doctor.get('first_name', '')} {doctor.get('last_name', '')}"
    
    return record

def get_appointments(store: dict[str, Any], doctor_id: str = None, patient_id: str = None,
                    date_from: str = None, date_to: str = None, status: str = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[APPOINTMENTS_COLLECTION].values())
    
    # Filter by doctor_id
    if doctor_id:
        items = [i for i in items if i.get("doctor_id") == doctor_id]
    
    # Filter by patient_id
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by date range
    if date_from:
        date_from_dt = datetime.fromisoformat(date_from + "T00:00:00")
        items = [i for i in items if datetime.fromisoformat(i.get("appointment_datetime", "").replace('Z', '')) >= date_from_dt]
    
    if date_to:
        date_to_dt = datetime.fromisoformat(date_to + "T23:59:59")
        items = [i for i in items if datetime.fromisoformat(i.get("appointment_datetime", "").replace('Z', '')) <= date_to_dt]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Populate patient_name and doctor_name for each item
    for item in items:
        if "patient_name" not in item and item.get("patient_id"):
            patient = store[PATIENTS_COLLECTION].get(item["patient_id"])
            if patient:
                item["patient_name"] = f"{patient.get('first_name', '')} {patient.get('last_name', '')}"
        
        if "doctor_name" not in item and item.get("doctor_id"):
            doctor = store[USERS_COLLECTION].get(item["doctor_id"])
            if doctor:
                item["doctor_name"] = f"{doctor.get('first_name', '')} {doctor.get('last_name', '')}"
    
    # Sort by appointment_datetime
    items.sort(key=lambda i: i.get("appointment_datetime", ""))
    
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

def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentRequest) -> Optional[dict]:
    record = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not record:
        return None
    
    # Validate patient exists
    if not store[PATIENTS_COLLECTION].get(data.patient_id):
        raise ValueError("Patient not found")
    
    # Validate doctor exists
    doctor = store[USERS_COLLECTION].get(data.doctor_id)
    if not doctor or doctor.get("role") != "doctor":
        raise ValueError("Doctor not found")
    
    # Check doctor availability if datetime changed
    if data.appointment_datetime != datetime.fromisoformat(record["appointment_datetime"].replace('Z', '')):
        appointment_start = data.appointment_datetime
        appointment_end = appointment_start + timedelta(minutes=data.duration_minutes)
        
        for appt_id, appt in store[APPOINTMENTS_COLLECTION].items():
            if (appt_id != appointment_id and
                appt.get("doctor_id") == data.doctor_id and 
                appt.get("status") not in ["cancelled", "no_show", "completed"]):
                existing_start = datetime.fromisoformat(appt["appointment_datetime"].replace('Z', ''))
                existing_end = existing_start + timedelta(minutes=appt.get("duration_minutes", 30))
                
                if (appointment_start < existing_end and appointment_end > existing_start):
                    raise ValueError("Doctor is not available at this time")
    
    # Update fields
    update_data = data.model_dump()
    for field, value in update_data.items():
        if field == "appointment_datetime":
            record[field] = value.isoformat() + "Z"
        else:
            record[field] = value
    
    # Update names
    patient = store[PATIENTS_COLLECTION][data.patient_id]
    record["patient_name"] = f"{patient.get('first_name', '')} {patient.get('last_name', '')}"
    record["doctor_name"] = f"{doctor.get('first_name', '')} {doctor.get('last_name', '')}"
    
    record["updated_at"] = datetime.utcnow()
    return record

# Invoice operations
def _generate_invoice_number(store: dict[str, Any]) -> str:
    today = date.today()
    today_str = today.strftime("%Y%m%d")
    existing_count = sum(1 for inv in store[INVOICES_COLLECTION].values() 
                        if inv.get("invoice_number", "").startswith(f"INV-{today_str}"))
    return f"INV-{today_str}-{existing_count + 1:03d}"

def create_invoice(store: dict[str, Any], data: InvoiceRequest) -> dict:
    # Validate patient exists
    if not store[PATIENTS_COLLECTION].get(data.patient_id):
        raise ValueError("Patient not found")
    
    # Validate appointment if provided
    if data.appointment_id and not store[APPOINTMENTS_COLLECTION].get(data.appointment_id):
        raise ValueError("Appointment not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get patient name
    patient = store[PATIENTS_COLLECTION][data.patient_id]
    patient_name = f"{patient.get('first_name', '')} {patient.get('last_name', '')}"
    
    # Calculate is_overdue
    is_overdue = (data.due_date < date.today() and data.status not in ['paid', 'cancelled'])
    
    record = {
        "id": record_id,
        "invoice_number": _generate_invoice_number(store),
        **data.model_dump(),
        "amount": float(data.amount),
        "due_date": data.due_date.isoformat(),
        "paid_date": None,
        "patient_name": patient_name,
        "is_overdue": is_overdue,
        "created_at": now,
        "updated_at": now,
    }
    store[INVOICES_COLLECTION][record_id] = record
    return record

def get_invoice(store: dict[str, Any], invoice_id: str) -> Optional[dict]:
    record = store[INVOICES_COLLECTION].get(invoice_id)
    if not record:
        return None
    
    # Ensure patient_name and is_overdue are computed
    if "patient_name" not in record and record.get("patient_id"):
        patient = store[PATIENTS_COLLECTION].get(record["patient_id"])
        if patient:
            record["patient_name"] = f"{patient.get('first_name', '')} {patient.get('last_name', '')}"
    
    # Recalculate is_overdue
    due_date = date.fromisoformat(record.get("due_date", date.today().isoformat()))
    record["is_overdue"] = (due_date < date.today() and record.get("status") not in ['paid', 'cancelled'])
    
    return record

def get_invoices(store: dict[str, Any], patient_id: str = None, status: str = None,
                date_from: str = None, date_to: str = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[INVOICES_COLLECTION].values())
    
    # Filter by patient_id
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by date range
    if date_from:
        items = [i for i in items if i.get("due_date", "") >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("due_date", "") <= date_to]
    
    # Populate patient_name and calculate is_overdue for each item
    for item in items:
        if "patient_name" not in item and item.get("patient_id"):
            patient = store[PATIENTS_COLLECTION].get(item["patient_id"])
            if patient:
                item["patient_name"] = f"{patient.get('first_name', '')} {patient.get('last_name', '')}"
        
        # Recalculate is_overdue
        due_date = date.fromisoformat(item.get("due_date", date.today().isoformat()))
        item["is_overdue"] = (due_date < date.today() and item.get("status") not in ['paid', 'cancelled'])
    
    # Sort by due_date
    items.sort(key=lambda i: i.get("due_date", ""))
    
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

def update_invoice(store: dict[str, Any], invoice_id: str, data: InvoiceRequest) -> Optional[dict]:
    record = store[INVOICES_COLLECTION].get(invoice_id)
    if not record:
        return None
    
    # Validate appointment if provided
    if data.appointment_id and not store[APPOINTMENTS_COLLECTION].get(data.appointment_id):
        raise ValueError("Appointment not found")
    
    # Update fields
    update_data = data.model_dump()
    for field, value in update_data.items():
        if field == "amount":
            record[field] = float(value)
        elif field == "due_date":
            record[field] = value.isoformat()
        else:
            record[field] = value
    
    # Auto-set paid_date when status changes to 'paid'
    if data.status == "paid" and record.get("status") != "paid":
        record["paid_date"] = date.today().isoformat()
    elif data.status != "paid":
        record["paid_date"] = None
    
    # Update patient_name and is_overdue
    patient = store[PATIENTS_COLLECTION][data.patient_id]
    record["patient_name"] = f"{patient.get('first_name', '')} {patient.get('last_name', '')}"
    
    due_date = date.fromisoformat(record["due_date"])
    record["is_overdue"] = (due_date < date.today() and record.get("status") not in ['paid', 'cancelled'])
    
    record["updated_at"] = datetime.utcnow()
    return record

# Medication operations
def create_medication(store: dict[str, Any], data: MedicationRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    is_low_stock = data.current_stock <= data.minimum_stock
    is_expired = data.expiry_date and data.expiry_date < date.today()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "unit_price": float(data.unit_price),
        "expiry_date": data.expiry_date.isoformat() if data.expiry_date else None,
        "is_low_stock": is_low_stock,
        "is_expired": is_expired or False,
        "created_at": now,
        "updated_at": now,
    }
    store[MEDICATIONS_COLLECTION][record_id] = record
    return record

def get_medication(store: dict[str, Any], medication_id: str) -> Optional[dict]:
    record = store[MEDICATIONS_COLLECTION].get(medication_id)
    if not record:
        return None
    
    # Recalculate computed fields
    record["is_low_stock"] = record.get("current_stock", 0) <= record.get("minimum_stock", 0)
    if record.get("expiry_date"):
        expiry = date.fromisoformat(record["expiry_date"])
        record["is_expired"] = expiry < date.today()
    else:
        record["is_expired"] = False
    
    return record

def get_medications(store: dict[str, Any], search: str = None, category: str = None,
                   low_stock: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[MEDICATIONS_COLLECTION].values())
    
    # Search by name or manufacturer
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in i.get("manufacturer", "").lower()
        )]
    
    # Filter by category
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Calculate computed fields and filter by low_stock
    filtered_items = []
    for item in items:
        item["is_low_stock"] = item.get("current_stock", 0) <= item.get("minimum_stock", 0)
        if item.get("expiry_date"):
            expiry = date.fromisoformat(item["expiry_date"])
            item["is_expired"] = expiry < date.today()
        else:
            item["is_expired"] = False
        
        if low_stock is None or item["is_low_stock"] == low_stock:
            filtered_items.append(item)
    
    items = filtered_items
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))
    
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

def update_medication(store: dict[str, Any], medication_id: str, data: MedicationRequest) -> Optional[dict]:
    record = store[MEDICATIONS_COLLECTION].get(medication_id)
    if not record:
        return None
    
    # Update fields
    update_data = data.model_dump()
    for field, value in update_data.items():
        if field == "unit_price":
            record[field] = float(value)
        elif field == "expiry_date":
            record[field] = value.isoformat() if value else None
        else:
            record[field] = value
    
    # Recalculate computed fields
    record["is_low_stock"] = record.get("current_stock", 0) <= record.get("minimum_stock", 0)
    if record.get("expiry_date"):
        expiry = date.fromisoformat(record["expiry_date"])
        record["is_expired"] = expiry < date.today()
    else:
        record["is_expired"] = False
    
    record["updated_at"] = datetime.utcnow()
    return record

# User operations
def _generate_employee_id(store: dict[str, Any]) -> str:
    today = date.today()
    today_str = today.strftime("%Y%m%d")
    existing_count = sum(1 for u in store[USERS_COLLECTION].values() 
                        if u.get("employee_id", "").startswith(f"EMP-{today_str}"))
    return f"EMP-{today_str}-{existing_count + 1:03d}"

def create_user(store: dict[str, Any], data: UserRequest) -> dict:
    # Check email uniqueness
    for user in store[USERS_COLLECTION].values():
        if user.get("email") == data.email:
            raise ValueError("Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "employee_id": _generate_employee_id(store),
        **data.model_dump(),
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][record_id] = record
    return record

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[USERS_COLLECTION].get(user_id)

def get_users(store: dict[str, Any], role: str = None, status: str = None,
              search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[USERS_COLLECTION].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in (i.get("first_name", "") + " " + i.get("last_name", "")).lower() or
            search_lower in i.get("email", "").lower()
        )]
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by last_name then first_name
    items.sort(key=lambda i: (i.get("last_name", ""), i.get("first_name", "")))
    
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

def update_user(store: dict[str, Any], user_id: str, data: UserRequest) -> Optional[dict]:
    record = store[USERS_COLLECTION].get(user_id)
    if not record:
        return None
    
    # Check email uniqueness if changed
    if data.email != record.get("email"):
        for uid, user in store[USERS_COLLECTION].items():
            if uid != user_id and user.get("email") == data.email:
                raise ValueError("Email already exists")
    
    # Update fields
    update_data = data.model_dump()
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

# Seed data function
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    # Check if already seeded
    if store[USERS_COLLECTION]:
        return
    
    # Create sample users first (needed for appointments)
    users_data = [
        {
            "first_name": "Sarah",
            "last_name": "Johnson",
            "email": "sarah.johnson@hospital.com",
            "phone": "555-0101",
            "role": "doctor",
            "department": "Cardiology",
            "license_number": "MD12345",
            "status": "active"
        },
        {
            "first_name": "Michael",
            "last_name": "Chen",
            "email": "michael.chen@hospital.com",
            "phone": "555-0102",
            "role": "doctor",
            "department": "Pediatrics",
            "license_number": "MD67890",
            "status": "active"
        },
        {
            "first_name": "Emma",
            "last_name": "Davis",
            "email": "emma.davis@hospital.com",
            "phone": "555-0103",
            "role": "nurse",
            "department": "Emergency",
            "status": "active"
        },
        {
            "first_name": "Admin",
            "last_name": "User",
            "email": "admin@hospital.com",
            "role": "admin",
            "status": "active"
        }
    ]
    
    doctor_ids = []
    for user_data in users_data:
        user = create_user(store, UserRequest(**user_data))
        if user["role"] == "doctor":
            doctor_ids.append(user["id"])
    
    # Create sample patients
    patients_data = [
        {
            "first_name": "John",
            "last_name": "Smith",
            "date_of_birth": date(1985, 3, 15),
            "gender": "male",
            "phone": "555-1001",
            "email": "john.smith@email.com",
            "address": "123 Main St, Anytown, ST 12345",
            "emergency_contact_name": "Jane Smith",
            "emergency_contact_phone": "555-1002",
            "insurance_provider": "HealthCare Plus",
            "insurance_number": "HP123456789"
        },
        {
            "first_name": "Maria",
            "last_name": "Garcia",
            "date_of_birth": date(1990, 7, 22),
            "gender": "female",
            "phone": "555-2001",
            "email": "maria.garcia@email.com",
            "address": "456 Oak Ave, Somewhere, ST 54321",
            "emergency_contact_name": "Carlos Garcia",
            "emergency_contact_phone": "555-2002",
            "insurance_provider": "MediCare Pro",
            "insurance_number": "MC987654321"
        },
        {
            "first_name": "Robert",
            "last_name": "Williams",
            "date_of_birth": date(1978, 11, 8),
            "gender": "male",
            "phone": "555-3001",
            "email": "robert.williams@email.com",
            "address": "789 Pine St, Elsewhere, ST 67890",
            "insurance_provider": "United Health",
            "insurance_number": "UH456789123"
        }
    ]
    
    patient_ids = []
    for patient_data in patients_data:
        patient = create_patient(store, PatientRequest(**patient_data))
        patient_ids.append(patient["id"])
    
    # Create sample appointments
    appointments_data = [
        {
            "patient_id": patient_ids[0],
            "doctor_id": doctor_ids[0],
            "appointment_datetime": datetime.now() + timedelta(days=1, hours=10),
            "duration_minutes": 30,
            "appointment_type": "consultation",
            "notes": "Regular checkup",
            "status": "scheduled"
        },
        {
            "patient_id": patient_ids[1],
            "doctor_id": doctor_ids[1],
            "appointment_datetime": datetime.now() + timedelta(days=2, hours=14),
            "duration_minutes": 60,
            "appointment_type": "follow_up",
            "notes": "Follow-up for treatment",
            "status": "confirmed"
        },
        {
            "patient_id": patient_ids[2],
            "doctor_id": doctor_ids[0],
            "appointment_datetime": datetime.now() + timedelta(days=3, hours=9),
            "duration_minutes": 45,
            "appointment_type": "procedure",
            "notes": "Cardiac screening",
            "status": "scheduled"
        }
    ]
    
    for appointment_data in appointments_data:
        create_appointment(store, AppointmentRequest(**appointment_data))
    
    # Create sample invoices
    invoices_data = [
        {
            "patient_id": patient_ids[0],
            "description": "Consultation and diagnostic tests",
            "amount": Decimal("250.00"),
            "due_date": date.today() + timedelta(days=30),
            "status": "sent",
            "notes": "Initial consultation fee"
        },
        {
            "patient_id": patient_ids[1],
            "description": "Follow-up visit and medication",
            "amount": Decimal("150.00"),
            "due_date": date.today() + timedelta(days=15),
            "status": "draft"
        },
        {
            "patient_id": patient_ids[2],
            "description": "Cardiac screening procedure",
            "amount": Decimal("500.00"),
            "due_date": date.today() + timedelta(days=45),
            "status": "sent",
            "notes": "Includes EKG and blood work"
        }
    ]
    
    for invoice_data in invoices_data:
        create_invoice(store, InvoiceRequest(**invoice_data))
    
    # Create sample medications
    medications_data = [
        {
            "name": "Amoxicillin 500mg",
            "category": "antibiotic",
            "manufacturer": "PharmaCorp",
            "dosage": "500mg",
            "unit_price": Decimal("12.50"),
            "current_stock": 150,
            "minimum_stock": 50,
            "expiry_date": date.today() + timedelta(days=365),
            "notes": "Store in cool, dry place"
        },
        {
            "name": "Ibuprofen 200mg",
            "category": "painkiller", 
            "manufacturer": "MediPharm",
            "dosage": "200mg",
            "unit_price": Decimal("8.75"),
            "current_stock": 25,
            "minimum_stock": 100,
            "expiry_date": date.today() + timedelta(days=730),
            "notes": "Take with food"
        },
        {
            "name": "Vitamin D3 1000IU",
            "category": "vitamin",
            "manufacturer": "HealthSupp",
            "dosage": "1000IU",
            "unit_price": Decimal("15.00"),
            "current_stock": 200,
            "minimum_stock": 75,
            "expiry_date": date.today() + timedelta(days=900)
        },
        {
            "name": "COVID-19 Vaccine",
            "category": "vaccine",
            "manufacturer": "VaxInc",
            "dosage": "0.5ml",
            "unit_price": Decimal("25.00"),
            "current_stock": 80,
            "minimum_stock": 30,
            "expiry_date": date.today() + timedelta(days=180),
            "notes": "Keep refrigerated"
        }
    ]
    
    for medication_data in medications_data:
        create_medication(store, MedicationRequest(**medication_data))