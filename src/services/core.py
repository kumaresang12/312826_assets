import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException

from src.schemas import (
    PatientCreate, PatientUpdate,
    AppointmentCreate, AppointmentUpdate,
    BillCreate, BillUpdate,
    MedicationCreate, MedicationUpdate
)
from src.database import get_store

_PATIENTS_COLLECTION = "patients"
_APPOINTMENTS_COLLECTION = "appointments"
_BILLS_COLLECTION = "bills"
_MEDICATIONS_COLLECTION = "medications"

# Patient functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    # Check email uniqueness
    for patient in store[_PATIENTS_COLLECTION].values():
        if patient["email"].lower() == data.email.lower():
            raise HTTPException(status_code=400, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_PATIENTS_COLLECTION][record_id] = record
    return record

def get_patients(store: dict[str, Any], search: Optional[str] = None, status: Optional[str] = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PATIENTS_COLLECTION].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in (i.get("first_name", "") + " " + i.get("last_name", "")).lower() or
            search_lower in i.get("email", "").lower()
        )]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "patients": paginated,
        "total": total
    }

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[_PATIENTS_COLLECTION].get(patient_id)

def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store[_PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being updated
    if "email" in update_data:
        for pid, patient in store[_PATIENTS_COLLECTION].items():
            if pid != patient_id and patient["email"].lower() == update_data["email"].lower():
                raise HTTPException(status_code=400, detail="Email already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    record = store[_PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return False
    # Soft delete by setting status to inactive
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True

# Appointment functions
def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    # Validate patient exists
    if not store[_PATIENTS_COLLECTION].get(data.patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate appointment date is not in the past
    if data.appointment_date < date.today():
        raise HTTPException(status_code=400, detail="Appointment date cannot be in the past")
    
    # Validate appointment time is in business hours
    time_parts = data.appointment_time.split(":")
    hour = int(time_parts[0])
    if hour < 8 or hour >= 18:
        raise HTTPException(status_code=400, detail="Appointment must be between 08:00 and 18:00")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_APPOINTMENTS_COLLECTION][record_id] = record
    return record

def get_appointments(store: dict[str, Any], patient_id: Optional[str] = None, doctor_id: Optional[str] = None,
                    status: Optional[str] = None, date_from: Optional[str] = None, date_to: Optional[str] = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_APPOINTMENTS_COLLECTION].values())
    
    # Filter by patient_id
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by doctor_name (doctor_id parameter maps to doctor_name field)
    if doctor_id:
        items = [i for i in items if doctor_id.lower() in i.get("doctor_name", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by date range
    if date_from:
        from_date = datetime.strptime(date_from, "%Y-%m-%d").date()
        items = [i for i in items if i.get("appointment_date") and 
                datetime.strptime(str(i["appointment_date"]), "%Y-%m-%d").date() >= from_date]
    
    if date_to:
        to_date = datetime.strptime(date_to, "%Y-%m-%d").date()
        items = [i for i in items if i.get("appointment_date") and 
                datetime.strptime(str(i["appointment_date"]), "%Y-%m-%d").date() <= to_date]
    
    # Sort by appointment_date, appointment_time
    items.sort(key=lambda i: (i.get("appointment_date") or date.min, i.get("appointment_time") or ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "appointments": paginated,
        "total": total
    }

def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    return store[_APPOINTMENTS_COLLECTION].get(appointment_id)

def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Optional[dict]:
    record = store[_APPOINTMENTS_COLLECTION].get(appointment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate patient exists if patient_id is being updated
    if "patient_id" in update_data:
        if not store[_PATIENTS_COLLECTION].get(update_data["patient_id"]):
            raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate appointment time is in business hours if being updated
    if "appointment_time" in update_data:
        time_parts = update_data["appointment_time"].split(":")
        hour = int(time_parts[0])
        if hour < 8 or hour >= 18:
            raise HTTPException(status_code=400, detail="Appointment must be between 08:00 and 18:00")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    if appointment_id not in store[_APPOINTMENTS_COLLECTION]:
        return False
    del store[_APPOINTMENTS_COLLECTION][appointment_id]
    return True

# Bill functions
def _next_bill_number(store: dict[str, Any]) -> str:
    count = len(store[_BILLS_COLLECTION])
    return f"BILL-{count + 1:03d}"

def create_bill(store: dict[str, Any], data: BillCreate) -> dict:
    # Validate patient exists
    if not store[_PATIENTS_COLLECTION].get(data.patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "bill_number": _next_bill_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_BILLS_COLLECTION][record_id] = record
    return record

def get_bills(store: dict[str, Any], patient_id: Optional[str] = None, status: Optional[str] = None,
             date_from: Optional[str] = None, date_to: Optional[str] = None,
             page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_BILLS_COLLECTION].values())
    
    # Update overdue status
    today = date.today()
    for item in items:
        if (item.get("status") == "pending" and item.get("due_date") and 
            datetime.strptime(str(item["due_date"]), "%Y-%m-%d").date() < today):
            item["status"] = "overdue"
            item["updated_at"] = datetime.utcnow()
    
    # Filter by patient_id
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by date range (using service_date)
    if date_from:
        from_date = datetime.strptime(date_from, "%Y-%m-%d").date()
        items = [i for i in items if i.get("service_date") and 
                datetime.strptime(str(i["service_date"]), "%Y-%m-%d").date() >= from_date]
    
    if date_to:
        to_date = datetime.strptime(date_to, "%Y-%m-%d").date()
        items = [i for i in items if i.get("service_date") and 
                datetime.strptime(str(i["service_date"]), "%Y-%m-%d").date() <= to_date]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "bills": paginated,
        "total": total
    }

def get_bill(store: dict[str, Any], bill_id: str) -> Optional[dict]:
    return store[_BILLS_COLLECTION].get(bill_id)

def update_bill(store: dict[str, Any], bill_id: str, data: BillUpdate) -> Optional[dict]:
    record = store[_BILLS_COLLECTION].get(bill_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate patient exists if patient_id is being updated
    if "patient_id" in update_data:
        if not store[_PATIENTS_COLLECTION].get(update_data["patient_id"]):
            raise HTTPException(status_code=404, detail="Patient not found")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_bill(store: dict[str, Any], bill_id: str) -> bool:
    if bill_id not in store[_BILLS_COLLECTION]:
        return False
    del store[_BILLS_COLLECTION][bill_id]
    return True

# Medication functions
def create_medication(store: dict[str, Any], data: MedicationCreate) -> dict:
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

def get_medications(store: dict[str, Any], search: Optional[str] = None, category: Optional[str] = None,
                   in_stock: Optional[bool] = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_MEDICATIONS_COLLECTION].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by category
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Filter by stock availability
    if in_stock is not None:
        if in_stock:
            items = [i for i in items if i.get("stock_quantity", 0) > 0]
        else:
            items = [i for i in items if i.get("stock_quantity", 0) == 0]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", "").lower())
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "medications": paginated,
        "total": total
    }

def get_medication(store: dict[str, Any], medication_id: str) -> Optional[dict]:
    return store[_MEDICATIONS_COLLECTION].get(medication_id)

def update_medication(store: dict[str, Any], medication_id: str, data: MedicationUpdate) -> Optional[dict]:
    record = store[_MEDICATIONS_COLLECTION].get(medication_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Prevent negative stock quantities
    if "stock_quantity" in update_data and update_data["stock_quantity"] < 0:
        raise HTTPException(status_code=400, detail="Stock quantity cannot be negative")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_medication(store: dict[str, Any], medication_id: str) -> bool:
    if medication_id not in store[_MEDICATIONS_COLLECTION]:
        return False
    del store[_MEDICATIONS_COLLECTION][medication_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed patients
    if not store[_PATIENTS_COLLECTION]:
        today = date.today()
        
        patients_data = [
            {
                "first_name": "John",
                "last_name": "Smith",
                "date_of_birth": today - timedelta(days=45*365),
                "gender": "male",
                "phone": "+1-555-0101",
                "email": "john.smith@email.com",
                "address": "123 Main St, Springfield, IL 62701",
                "emergency_contact_name": "Jane Smith",
                "emergency_contact_phone": "+1-555-0102",
                "medical_history": "Hypertension, controlled with medication",
                "allergies": "Penicillin",
                "status": "active"
            },
            {
                "first_name": "Maria",
                "last_name": "Garcia",
                "date_of_birth": today - timedelta(days=32*365),
                "gender": "female",
                "phone": "+1-555-0201",
                "email": "maria.garcia@email.com",
                "address": "456 Oak Ave, Springfield, IL 62702",
                "emergency_contact_name": "Carlos Garcia",
                "emergency_contact_phone": "+1-555-0202",
                "medical_history": "Type 2 diabetes, well controlled",
                "allergies": "None known",
                "status": "active"
            },
            {
                "first_name": "Robert",
                "last_name": "Johnson",
                "date_of_birth": today - timedelta(days=67*365),
                "gender": "male",
                "phone": "+1-555-0301",
                "email": "robert.johnson@email.com",
                "address": "789 Pine Rd, Springfield, IL 62703",
                "emergency_contact_name": "Linda Johnson",
                "emergency_contact_phone": "+1-555-0302",
                "medical_history": "Previous heart surgery (2019), recovering well",
                "allergies": "Shellfish, latex",
                "status": "active"
            },
            {
                "first_name": "Emily",
                "last_name": "Brown",
                "date_of_birth": today - timedelta(days=28*365),
                "gender": "female",
                "phone": "+1-555-0401",
                "email": "emily.brown@email.com",
                "address": "321 Elm St, Springfield, IL 62704",
                "status": "active"
            }
        ]
        
        for patient_data in patients_data:
            from src.schemas import PatientCreate
            patient_create = PatientCreate(**patient_data)
            create_patient(store, patient_create)
    
    # Seed appointments
    if not store[_APPOINTMENTS_COLLECTION]:
        patient_ids = list(store[_PATIENTS_COLLECTION].keys())
        
        appointments_data = [
            {
                "patient_id": patient_ids[0],
                "doctor_name": "Dr. Sarah Wilson",
                "appointment_date": today + timedelta(days=7),
                "appointment_time": "09:00",
                "type": "checkup",
                "notes": "Annual physical examination",
                "status": "scheduled"
            },
            {
                "patient_id": patient_ids[1],
                "doctor_name": "Dr. Michael Chen",
                "appointment_date": today + timedelta(days=3),
                "appointment_time": "14:30",
                "type": "follow_up",
                "notes": "Diabetes follow-up appointment",
                "status": "scheduled"
            },
            {
                "patient_id": patient_ids[2],
                "doctor_name": "Dr. Jennifer Adams",
                "appointment_date": today + timedelta(days=14),
                "appointment_time": "10:15",
                "type": "consultation",
                "notes": "Cardiology consultation",
                "status": "scheduled"
            },
            {
                "patient_id": patient_ids[0],
                "doctor_name": "Dr. Sarah Wilson",
                "appointment_date": today - timedelta(days=30),
                "appointment_time": "11:00",
                "type": "consultation",
                "notes": "Initial consultation completed",
                "status": "completed"
            }
        ]
        
        for appointment_data in appointments_data:
            from src.schemas import AppointmentCreate
            appointment_create = AppointmentCreate(**appointment_data)
            create_appointment(store, appointment_create)
    
    # Seed bills
    if not store[_BILLS_COLLECTION]:
        patient_ids = list(store[_PATIENTS_COLLECTION].keys())
        
        bills_data = [
            {
                "patient_id": patient_ids[0],
                "amount": 150.00,
                "description": "Annual physical examination",
                "service_date": today - timedelta(days=30),
                "due_date": today + timedelta(days=30),
                "status": "pending"
            },
            {
                "patient_id": patient_ids[1],
                "amount": 75.00,
                "description": "Follow-up consultation",
                "service_date": today - timedelta(days=15),
                "due_date": today + timedelta(days=15),
                "status": "paid"
            },
            {
                "patient_id": patient_ids[2],
                "amount": 200.00,
                "description": "Cardiology consultation and ECG",
                "service_date": today - timedelta(days=60),
                "due_date": today - timedelta(days=30),
                "status": "overdue"
            },
            {
                "patient_id": patient_ids[3],
                "amount": 100.00,
                "description": "Initial consultation",
                "service_date": today,
                "due_date": today + timedelta(days=30),
                "status": "pending"
            }
        ]
        
        for bill_data in bills_data:
            from src.schemas import BillCreate
            bill_create = BillCreate(**bill_data)
            create_bill(store, bill_create)
    
    # Seed medications
    if not store[_MEDICATIONS_COLLECTION]:
        medications_data = [
            {
                "name": "Amoxicillin 500mg",
                "category": "antibiotics",
                "description": "Broad-spectrum antibiotic for bacterial infections",
                "unit_price": 12.50,
                "stock_quantity": 150,
                "manufacturer": "PharmaCorp",
                "expiry_date": today + timedelta(days=365*2)
            },
            {
                "name": "Ibuprofen 200mg",
                "category": "painkillers",
                "description": "Non-steroidal anti-inflammatory drug",
                "unit_price": 8.99,
                "stock_quantity": 200,
                "manufacturer": "MediCare Labs",
                "expiry_date": today + timedelta(days=365*3)
            },
            {
                "name": "Vitamin D3 1000 IU",
                "category": "vitamins",
                "description": "Essential vitamin for bone health",
                "unit_price": 15.25,
                "stock_quantity": 75,
                "manufacturer": "HealthPlus",
                "expiry_date": today + timedelta(days=365*2)
            },
            {
                "name": "Lisinopril 10mg",
                "category": "cardiac",
                "description": "ACE inhibitor for blood pressure control",
                "unit_price": 22.00,
                "stock_quantity": 100,
                "manufacturer": "CardioMeds Inc",
                "expiry_date": today + timedelta(days=365)
            },
            {
                "name": "Metformin 500mg",
                "category": "diabetes",
                "description": "First-line medication for type 2 diabetes",
                "unit_price": 18.75,
                "stock_quantity": 0,
                "manufacturer": "DiabetesCare",
                "expiry_date": today + timedelta(days=365*2)
            }
        ]
        
        for medication_data in medications_data:
            from src.schemas import MedicationCreate
            medication_create = MedicationCreate(**medication_data)
            create_medication(store, medication_create)