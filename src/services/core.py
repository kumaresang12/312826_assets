import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from decimal import Decimal
from fastapi import HTTPException
from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate,
    DoctorCreate, DoctorUpdate,
    AppointmentCreate, AppointmentUpdate,
    BillCreate, BillUpdate
)

# Patient functions
PATIENTS_COLLECTION = "patients"

def _generate_mrn(store: dict[str, Any]) -> str:
    count = len(store[PATIENTS_COLLECTION])
    return f"MRN-{count + 1:04d}"

def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    # Check email uniqueness
    for patient in store[PATIENTS_COLLECTION].values():
        if patient["email"] == data.email and patient["status"] == "active":
            raise HTTPException(status_code=400, detail="Email already exists for active patient")
    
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

def get_patients(store: dict[str, Any], search: str = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PATIENTS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if search_lower in str(i.get("first_name", "")).lower() 
            or search_lower in str(i.get("last_name", "")).lower()
            or search_lower in str(i.get("mrn", "")).lower()
            or search_lower in str(i.get("phone", "")).lower()
        ]
    
    # Status filter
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
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[PATIENTS_COLLECTION].get(patient_id)

def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store[PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being updated
    if "email" in update_data:
        for pid, patient in store[PATIENTS_COLLECTION].items():
            if pid != patient_id and patient["email"] == update_data["email"] and patient["status"] == "active":
                raise HTTPException(status_code=400, detail="Email already exists for active patient")
    
    for field, value in update_data.items():
        if field != "mrn":  # MRN is immutable
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    record = store[PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return False
    # Soft delete by setting status to inactive
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True

# Doctor functions
DOCTORS_COLLECTION = "doctors"

def create_doctor(store: dict[str, Any], data: DoctorCreate) -> dict:
    # Check NPI and email uniqueness
    for doctor in store[DOCTORS_COLLECTION].values():
        if doctor["npi"] == data.npi:
            raise HTTPException(status_code=400, detail="NPI already exists")
        if doctor["email"] == data.email:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    if len(data.npi) != 10:
        raise HTTPException(status_code=400, detail="NPI must be exactly 10 characters")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[DOCTORS_COLLECTION][record_id] = record
    return record

def get_doctors(store: dict[str, Any], search: str = None, department: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[DOCTORS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if search_lower in str(i.get("first_name", "")).lower() 
            or search_lower in str(i.get("last_name", "")).lower()
            or search_lower in str(i.get("npi", "")).lower()
        ]
    
    # Department filter
    if department:
        items = [i for i in items if i.get("department") == department]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "doctors": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_doctor(store: dict[str, Any], doctor_id: str) -> Optional[dict]:
    return store[DOCTORS_COLLECTION].get(doctor_id)

def update_doctor(store: dict[str, Any], doctor_id: str, data: DoctorUpdate) -> Optional[dict]:
    record = store[DOCTORS_COLLECTION].get(doctor_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being updated
    if "email" in update_data:
        for did, doctor in store[DOCTORS_COLLECTION].items():
            if did != doctor_id and doctor["email"] == update_data["email"]:
                raise HTTPException(status_code=400, detail="Email already exists")
    
    for field, value in update_data.items():
        if field != "npi":  # NPI is immutable
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

# Appointment functions
APPOINTMENTS_COLLECTION = "appointments"

def _generate_appointment_number(store: dict[str, Any]) -> str:
    count = len(store[APPOINTMENTS_COLLECTION])
    return f"APT-{count + 1:04d}"

def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    # Validate patient and doctor exist
    if not store[PATIENTS_COLLECTION].get(data.patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    if not store[DOCTORS_COLLECTION].get(data.doctor_id):
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get patient and doctor names
    patient = store[PATIENTS_COLLECTION][data.patient_id]
    doctor = store[DOCTORS_COLLECTION][data.doctor_id]
    patient_name = f"{patient['first_name']} {patient['last_name']}"
    doctor_name = f"{doctor['first_name']} {doctor['last_name']}"
    
    record = {
        "id": record_id,
        "appointment_number": _generate_appointment_number(store),
        **data.model_dump(),
        "patient_name": patient_name,
        "doctor_name": doctor_name,
        "created_at": now,
        "updated_at": now,
    }
    store[APPOINTMENTS_COLLECTION][record_id] = record
    return record

def get_appointments(
    store: dict[str, Any], 
    patient_id: str = None,
    doctor_id: str = None,
    status: str = None,
    date_from: str = None,
    date_to: str = None,
    consultation_type: str = None,
    page: int = 1, 
    page_size: int = 20
) -> dict:
    items = list(store[APPOINTMENTS_COLLECTION].values())
    
    # Filter by patient_id
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by doctor_id
    if doctor_id:
        items = [i for i in items if i.get("doctor_id") == doctor_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by date range
    if date_from:
        try:
            from_date = datetime.strptime(date_from, "%Y-%m-%d").date()
            items = [i for i in items if i.get("appointment_date") and datetime.strptime(str(i["appointment_date"]), "%Y-%m-%d").date() >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = datetime.strptime(date_to, "%Y-%m-%d").date()
            items = [i for i in items if i.get("appointment_date") and datetime.strptime(str(i["appointment_date"]), "%Y-%m-%d").date() <= to_date]
        except ValueError:
            pass
    
    # Filter by consultation_type
    if consultation_type:
        items = [i for i in items if i.get("consultation_type") == consultation_type]
    
    # Sort by appointment_date and time
    items.sort(key=lambda i: (i.get("appointment_date") or date.min, i.get("appointment_time") or ""), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "appointments": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    return store[APPOINTMENTS_COLLECTION].get(appointment_id)

def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Optional[dict]:
    record = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate foreign key references if being updated
    if "patient_id" in update_data and not store[PATIENTS_COLLECTION].get(update_data["patient_id"]):
        raise HTTPException(status_code=404, detail="Patient not found")
    if "doctor_id" in update_data and not store[DOCTORS_COLLECTION].get(update_data["doctor_id"]):
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    for field, value in update_data.items():
        if field != "appointment_number":  # appointment_number is immutable
            record[field] = value
    
    # Update related names if IDs changed
    if "patient_id" in update_data:
        patient = store[PATIENTS_COLLECTION][record["patient_id"]]
        record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    if "doctor_id" in update_data:
        doctor = store[DOCTORS_COLLECTION][record["doctor_id"]]
        record["doctor_name"] = f"{doctor['first_name']} {doctor['last_name']}"
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    if appointment_id not in store[APPOINTMENTS_COLLECTION]:
        return False
    del store[APPOINTMENTS_COLLECTION][appointment_id]
    return True

# Bill functions
BILLS_COLLECTION = "bills"

def _generate_bill_number(store: dict[str, Any]) -> str:
    count = len(store[BILLS_COLLECTION])
    return f"BILL-{count + 1:04d}"

def create_bill(store: dict[str, Any], data: BillCreate) -> dict:
    # Validate patient and appointment exist
    if not store[PATIENTS_COLLECTION].get(data.patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    if not store[APPOINTMENTS_COLLECTION].get(data.appointment_id):
        raise HTTPException(status_code=404, detail="Appointment not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get patient name
    patient = store[PATIENTS_COLLECTION][data.patient_id]
    patient_name = f"{patient['first_name']} {patient['last_name']}"
    
    # Calculate patient_amount if not provided or zero
    bill_data = data.model_dump()
    if bill_data["patient_amount"] == 0:
        bill_data["patient_amount"] = bill_data["amount"] - bill_data["insurance_amount"]
    
    # Calculate is_overdue
    today = date.today()
    is_overdue = bill_data["due_date"] < today and bill_data["status"] == "pending"
    
    record = {
        "id": record_id,
        "bill_number": _generate_bill_number(store),
        **bill_data,
        "patient_name": patient_name,
        "is_overdue": is_overdue,
        "created_at": now,
        "updated_at": now,
    }
    store[BILLS_COLLECTION][record_id] = record
    return record

def get_bills(
    store: dict[str, Any],
    patient_id: str = None,
    status: str = None,
    date_from: str = None,
    date_to: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[BILLS_COLLECTION].values())
    today = date.today()
    
    # Update is_overdue status for all bills
    for item in items:
        item["is_overdue"] = item["due_date"] < today and item["status"] == "pending"
    
    # Filter by patient_id
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by date range on due_date
    if date_from:
        try:
            from_date = datetime.strptime(date_from, "%Y-%m-%d").date()
            items = [i for i in items if i.get("due_date") and i["due_date"] >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = datetime.strptime(date_to, "%Y-%m-%d").date()
            items = [i for i in items if i.get("due_date") and i["due_date"] <= to_date]
        except ValueError:
            pass
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "bills": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_bill(store: dict[str, Any], bill_id: str) -> Optional[dict]:
    bill = store[BILLS_COLLECTION].get(bill_id)
    if bill:
        # Update is_overdue status
        today = date.today()
        bill["is_overdue"] = bill["due_date"] < today and bill["status"] == "pending"
    return bill

def update_bill(store: dict[str, Any], bill_id: str, data: BillUpdate) -> Optional[dict]:
    record = store[BILLS_COLLECTION].get(bill_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate foreign key references if being updated
    if "patient_id" in update_data and not store[PATIENTS_COLLECTION].get(update_data["patient_id"]):
        raise HTTPException(status_code=404, detail="Patient not found")
    if "appointment_id" in update_data and not store[APPOINTMENTS_COLLECTION].get(update_data["appointment_id"]):
        raise HTTPException(status_code=404, detail="Appointment not found")
    
    for field, value in update_data.items():
        if field != "bill_number":  # bill_number is immutable
            record[field] = value
    
    # Update patient_name if patient_id changed
    if "patient_id" in update_data:
        patient = store[PATIENTS_COLLECTION][record["patient_id"]]
        record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    
    # Update is_overdue status
    today = date.today()
    record["is_overdue"] = record["due_date"] < today and record["status"] == "pending"
    
    record["updated_at"] = datetime.utcnow()
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed patients
    if not store[PATIENTS_COLLECTION]:
        patients_data = [
            {
                "first_name": "John",
                "last_name": "Smith",
                "date_of_birth": date(1985, 3, 15),
                "gender": "male",
                "phone": "555-0101",
                "email": "john.smith@email.com",
                "address": "123 Main St, Springfield, IL 62701",
                "emergency_contact_name": "Jane Smith",
                "emergency_contact_phone": "555-0102",
                "insurance_number": "INS001234567",
                "status": "active"
            },
            {
                "first_name": "Maria",
                "last_name": "Garcia",
                "date_of_birth": date(1990, 7, 22),
                "gender": "female",
                "phone": "555-0201",
                "email": "maria.garcia@email.com",
                "address": "456 Oak Ave, Springfield, IL 62701",
                "emergency_contact_name": "Carlos Garcia",
                "emergency_contact_phone": "555-0202",
                "insurance_number": "INS002345678",
                "status": "active"
            },
            {
                "first_name": "Robert",
                "last_name": "Johnson",
                "date_of_birth": date(1975, 12, 8),
                "gender": "male",
                "phone": "555-0301",
                "email": "robert.johnson@email.com",
                "address": "789 Pine St, Springfield, IL 62701",
                "emergency_contact_name": "Linda Johnson",
                "emergency_contact_phone": "555-0302",
                "insurance_number": "INS003456789",
                "status": "active"
            }
        ]
        
        for patient_data in patients_data:
            create_patient(store, PatientCreate(**patient_data))
    
    # Seed doctors
    if not store[DOCTORS_COLLECTION]:
        doctors_data = [
            {
                "first_name": "Sarah",
                "last_name": "Wilson",
                "npi": "1234567890",
                "department": "cardiology",
                "specialization": "Interventional Cardiology",
                "phone": "555-1001",
                "email": "dr.wilson@hospital.com",
                "office_address": "Medical Center, Suite 201"
            },
            {
                "first_name": "Michael",
                "last_name": "Brown",
                "npi": "2345678901",
                "department": "orthopedics",
                "specialization": "Sports Medicine",
                "phone": "555-1002",
                "email": "dr.brown@hospital.com",
                "office_address": "Medical Center, Suite 302"
            },
            {
                "first_name": "Emily",
                "last_name": "Davis",
                "npi": "3456789012",
                "department": "general_medicine",
                "specialization": "Internal Medicine",
                "phone": "555-1003",
                "email": "dr.davis@hospital.com",
                "office_address": "Medical Center, Suite 101"
            }
        ]
        
        for doctor_data in doctors_data:
            create_doctor(store, DoctorCreate(**doctor_data))
    
    # Seed appointments
    if not store[APPOINTMENTS_COLLECTION]:
        patients = list(store[PATIENTS_COLLECTION].keys())
        doctors = list(store[DOCTORS_COLLECTION].keys())
        
        if patients and doctors:
            today = date.today()
            appointments_data = [
                {
                    "patient_id": patients[0],
                    "doctor_id": doctors[0],
                    "appointment_date": today + timedelta(days=7),
                    "appointment_time": "09:00",
                    "consultation_type": "general",
                    "duration_minutes": 30,
                    "reason": "Annual checkup",
                    "status": "scheduled"
                },
                {
                    "patient_id": patients[1],
                    "doctor_id": doctors[1],
                    "appointment_date": today + timedelta(days=14),
                    "appointment_time": "14:00",
                    "consultation_type": "follow_up",
                    "duration_minutes": 45,
                    "reason": "Knee pain follow-up",
                    "status": "confirmed"
                },
                {
                    "patient_id": patients[2],
                    "doctor_id": doctors[2],
                    "appointment_date": today + timedelta(days=21),
                    "appointment_time": "11:30",
                    "consultation_type": "telehealth",
                    "duration_minutes": 30,
                    "reason": "Medication review",
                    "status": "scheduled"
                }
            ]
            
            for appointment_data in appointments_data:
                create_appointment(store, AppointmentCreate(**appointment_data))
    
    # Seed bills
    if not store[BILLS_COLLECTION]:
        patients = list(store[PATIENTS_COLLECTION].keys())
        appointments = list(store[APPOINTMENTS_COLLECTION].keys())
        
        if patients and appointments:
            today = date.today()
            bills_data = [
                {
                    "patient_id": patients[0],
                    "appointment_id": appointments[0],
                    "service_description": "Annual Physical Examination",
                    "amount": Decimal("250.00"),
                    "insurance_amount": Decimal("200.00"),
                    "patient_amount": Decimal("50.00"),
                    "due_date": today + timedelta(days=30),
                    "status": "pending"
                },
                {
                    "patient_id": patients[1],
                    "appointment_id": appointments[1],
                    "service_description": "Orthopedic Consultation - Knee",
                    "amount": Decimal("350.00"),
                    "insurance_amount": Decimal("280.00"),
                    "patient_amount": Decimal("70.00"),
                    "due_date": today + timedelta(days=45),
                    "status": "pending"
                },
                {
                    "patient_id": patients[2],
                    "appointment_id": appointments[2],
                    "service_description": "Telemedicine Consultation",
                    "amount": Decimal("150.00"),
                    "insurance_amount": Decimal("120.00"),
                    "patient_amount": Decimal("30.00"),
                    "due_date": today + timedelta(days=60),
                    "status": "paid"
                }
            ]
            
            for bill_data in bills_data:
                create_bill(store, BillCreate(**bill_data))