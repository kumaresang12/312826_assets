import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from fastapi import HTTPException
from src.schemas import DoctorCreate, DoctorUpdate, AppointmentCreate, AppointmentUpdate, BillCreate, BillUpdate, PaymentCreate
from src.database import get_store

_DOCTORS_COLLECTION = "doctors"
_APPOINTMENTS_COLLECTION = "appointments"
_BILLS_COLLECTION = "bills"

# Doctor functions
def create_doctor(store: dict[str, Any], data: DoctorCreate) -> dict:
    # Check email uniqueness
    for doctor in store[_DOCTORS_COLLECTION].values():
        if doctor["email"] == data.email and doctor["status"] != "inactive":
            raise HTTPException(status_code=422, detail="Email already exists")
        if doctor["license_number"] == data.license_number:
            raise HTTPException(status_code=422, detail="License number already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCTORS_COLLECTION][record_id] = record
    return record

def get_doctors(store: dict[str, Any], specialization: str = None, status: str = None,
                search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DOCTORS_COLLECTION].values())
    
    # Filter by specialization
    if specialization:
        items = [i for i in items if i.get("specialization") == specialization]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search across name and email
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower() or
                search_lower in str(i.get('email', '')).lower()]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "doctors": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_doctor(store: dict[str, Any], doctor_id: str) -> Optional[dict]:
    return store[_DOCTORS_COLLECTION].get(doctor_id)

def update_doctor(store: dict[str, Any], doctor_id: str, data: DoctorUpdate) -> Optional[dict]:
    record = store[_DOCTORS_COLLECTION].get(doctor_id)
    if not record:
        return None
    
    # Check email uniqueness if email is being changed
    if data.email and data.email != record["email"]:
        for other_doctor in store[_DOCTORS_COLLECTION].values():
            if other_doctor["id"] != doctor_id and other_doctor["email"] == data.email and other_doctor["status"] != "inactive":
                raise HTTPException(status_code=422, detail="Email already exists")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_doctor(store: dict[str, Any], doctor_id: str) -> bool:
    if doctor_id not in store[_DOCTORS_COLLECTION]:
        return False
    # Soft delete by setting status to inactive
    record = store[_DOCTORS_COLLECTION][doctor_id]
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True

# Appointment functions
def _next_appointment_number(store: dict[str, Any]) -> str:
    count = len(store[_APPOINTMENTS_COLLECTION])
    return f"APT-{count + 1:03d}"

def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    # Verify doctor exists
    doctor = store[_DOCTORS_COLLECTION].get(data.doctor_id)
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "appointment_number": _next_appointment_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_APPOINTMENTS_COLLECTION][record_id] = record
    
    # Add computed fields for response
    record["doctor_name"] = f"{doctor['first_name']} {doctor['last_name']}"
    record["doctor_specialization"] = doctor["specialization"]
    return record

def get_appointments(store: dict[str, Any], doctor_id: str = None, status: str = None,
                    date_from: str = None, date_to: str = None, search: str = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_APPOINTMENTS_COLLECTION].values())
    
    # Add doctor details to each appointment
    for item in items:
        doctor = store[_DOCTORS_COLLECTION].get(item.get("doctor_id"))
        if doctor:
            item["doctor_name"] = f"{doctor['first_name']} {doctor['last_name']}"
            item["doctor_specialization"] = doctor["specialization"]
        else:
            item["doctor_name"] = "Unknown Doctor"
            item["doctor_specialization"] = "Unknown"
    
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
            items = [i for i in items if i.get("appointment_date") and 
                    datetime.strptime(str(i["appointment_date"]), "%Y-%m-%d").date() >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = datetime.strptime(date_to, "%Y-%m-%d").date()
            items = [i for i in items if i.get("appointment_date") and 
                    datetime.strptime(str(i["appointment_date"]), "%Y-%m-%d").date() <= to_date]
        except ValueError:
            pass
    
    # Search patient name and phone
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get('patient_name', '')).lower() or
                search_lower in str(i.get('patient_phone', '')).lower()]
    
    # Sort by appointment_date desc
    items.sort(key=lambda i: i.get("appointment_date") or date.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "appointments": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    appointment = store[_APPOINTMENTS_COLLECTION].get(appointment_id)
    if appointment:
        # Add doctor details
        doctor = store[_DOCTORS_COLLECTION].get(appointment.get("doctor_id"))
        if doctor:
            appointment["doctor_name"] = f"{doctor['first_name']} {doctor['last_name']}"
            appointment["doctor_specialization"] = doctor["specialization"]
        else:
            appointment["doctor_name"] = "Unknown Doctor"
            appointment["doctor_specialization"] = "Unknown"
    return appointment

def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Optional[dict]:
    record = store[_APPOINTMENTS_COLLECTION].get(appointment_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add doctor details for response
    doctor = store[_DOCTORS_COLLECTION].get(record.get("doctor_id"))
    if doctor:
        record["doctor_name"] = f"{doctor['first_name']} {doctor['last_name']}"
        record["doctor_specialization"] = doctor["specialization"]
    else:
        record["doctor_name"] = "Unknown Doctor"
        record["doctor_specialization"] = "Unknown"
    
    return record

def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    if appointment_id not in store[_APPOINTMENTS_COLLECTION]:
        return False
    # Cancel appointment by setting status
    record = store[_APPOINTMENTS_COLLECTION][appointment_id]
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    return True

# Bill functions
def _next_bill_number(store: dict[str, Any]) -> str:
    count = len(store[_BILLS_COLLECTION])
    return f"BILL-{count + 1:03d}"

def create_bill(store: dict[str, Any], data: BillCreate) -> dict:
    # Verify appointment exists
    appointment = store[_APPOINTMENTS_COLLECTION].get(data.appointment_id)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    
    # Calculate amounts
    total_amount = data.consultation_fee + data.additional_charges - data.discount
    
    record = {
        "id": record_id,
        "bill_number": _next_bill_number(store),
        "total_amount": total_amount,
        "paid_amount": Decimal('0'),
        "balance_amount": total_amount,
        "due_date": today + timedelta(days=30),
        "paid_date": None,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_BILLS_COLLECTION][record_id] = record
    
    # Add appointment number for response
    record["appointment_number"] = appointment.get("appointment_number", "")
    return record

def get_bills(store: dict[str, Any], status: str = None, patient_name: str = None,
              date_from: str = None, date_to: str = None,
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_BILLS_COLLECTION].values())
    
    # Add appointment details to each bill
    for item in items:
        appointment = store[_APPOINTMENTS_COLLECTION].get(item.get("appointment_id"))
        if appointment:
            item["appointment_number"] = appointment.get("appointment_number", "")
        else:
            item["appointment_number"] = ""
    
    # Check for overdue bills
    today = date.today()
    for item in items:
        if item.get("status") == "pending" and item.get("balance_amount", 0) > 0:
            due_date = item.get("due_date")
            if due_date and isinstance(due_date, date) and due_date < today:
                item["status"] = "overdue"
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by patient_name
    if patient_name:
        patient_name_lower = patient_name.lower()
        items = [i for i in items if patient_name_lower in str(i.get('patient_name', '')).lower()]
    
    # Filter by date range
    if date_from:
        try:
            from_date = datetime.strptime(date_from, "%Y-%m-%d").date()
            items = [i for i in items if i.get("created_at") and 
                    i["created_at"].date() >= from_date]
        except (ValueError, AttributeError):
            pass
    
    if date_to:
        try:
            to_date = datetime.strptime(date_to, "%Y-%m-%d").date()
            items = [i for i in items if i.get("created_at") and 
                    i["created_at"].date() <= to_date]
        except (ValueError, AttributeError):
            pass
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "bills": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_bill(store: dict[str, Any], bill_id: str) -> Optional[dict]:
    bill = store[_BILLS_COLLECTION].get(bill_id)
    if bill:
        # Add appointment details
        appointment = store[_APPOINTMENTS_COLLECTION].get(bill.get("appointment_id"))
        if appointment:
            bill["appointment_number"] = appointment.get("appointment_number", "")
        else:
            bill["appointment_number"] = ""
        
        # Check if overdue
        today = date.today()
        if bill.get("status") == "pending" and bill.get("balance_amount", 0) > 0:
            due_date = bill.get("due_date")
            if due_date and isinstance(due_date, date) and due_date < today:
                bill["status"] = "overdue"
    
    return bill

def update_bill(store: dict[str, Any], bill_id: str, data: BillUpdate) -> Optional[dict]:
    record = store[_BILLS_COLLECTION].get(bill_id)
    if not record:
        return None
    
    # Update fields
    update_dict = data.model_dump(exclude_unset=True)
    for field, value in update_dict.items():
        record[field] = value
    
    # Recalculate amounts if fees/charges changed
    if any(field in update_dict for field in ["consultation_fee", "additional_charges", "discount"]):
        record["total_amount"] = record["consultation_fee"] + record["additional_charges"] - record["discount"]
        record["balance_amount"] = record["total_amount"] - record["paid_amount"]
    
    record["updated_at"] = datetime.utcnow()
    
    # Add appointment details for response
    appointment = store[_APPOINTMENTS_COLLECTION].get(record.get("appointment_id"))
    if appointment:
        record["appointment_number"] = appointment.get("appointment_number", "")
    else:
        record["appointment_number"] = ""
    
    return record

def pay_bill(store: dict[str, Any], bill_id: str, payment_data: PaymentCreate) -> Optional[dict]:
    record = store[_BILLS_COLLECTION].get(bill_id)
    if not record:
        return None
    
    # Validate payment amount
    if payment_data.amount > record["balance_amount"]:
        raise HTTPException(status_code=422, detail="Payment amount exceeds balance")
    
    # Update paid amount
    record["paid_amount"] += payment_data.amount
    record["balance_amount"] = record["total_amount"] - record["paid_amount"]
    
    # Update status and paid date if fully paid
    if record["balance_amount"] <= 0:
        record["status"] = "paid"
        record["paid_date"] = date.today()
    
    record["updated_at"] = datetime.utcnow()
    
    # Add appointment details for response
    appointment = store[_APPOINTMENTS_COLLECTION].get(record.get("appointment_id"))
    if appointment:
        record["appointment_number"] = appointment.get("appointment_number", "")
    else:
        record["appointment_number"] = ""
    
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_DOCTORS_COLLECTION]:
        return  # Already seeded
    
    # Create sample doctors
    doctors_data = [
        {
            "first_name": "Sarah",
            "last_name": "Johnson",
            "email": "sarah.johnson@hospital.com",
            "phone": "+1-555-0101",
            "specialization": "Cardiology",
            "license_number": "MD123456",
            "years_experience": 12,
            "consultation_fee": Decimal('200.00'),
            "status": "active"
        },
        {
            "first_name": "Michael",
            "last_name": "Chen",
            "email": "michael.chen@hospital.com",
            "phone": "+1-555-0102",
            "specialization": "Neurology",
            "license_number": "MD234567",
            "years_experience": 8,
            "consultation_fee": Decimal('250.00'),
            "status": "active"
        },
        {
            "first_name": "Emily",
            "last_name": "Rodriguez",
            "email": "emily.rodriguez@hospital.com",
            "phone": "+1-555-0103",
            "specialization": "Pediatrics",
            "license_number": "MD345678",
            "years_experience": 6,
            "consultation_fee": Decimal('180.00'),
            "status": "active"
        },
        {
            "first_name": "David",
            "last_name": "Wilson",
            "email": "david.wilson@hospital.com",
            "phone": "+1-555-0104",
            "specialization": "Orthopedics",
            "license_number": "MD456789",
            "years_experience": 15,
            "consultation_fee": Decimal('300.00'),
            "status": "on_leave"
        }
    ]
    
    doctor_ids = []
    for doctor_data in doctors_data:
        doctor = create_doctor(store, DoctorCreate(**doctor_data))
        doctor_ids.append(doctor["id"])
    
    # Create sample appointments
    today = date.today()
    appointments_data = [
        {
            "doctor_id": doctor_ids[0],
            "patient_name": "John Smith",
            "patient_phone": "+1-555-1001",
            "patient_email": "john.smith@email.com",
            "appointment_date": today + timedelta(days=1),
            "appointment_time": "09:00",
            "reason": "Chest pain and shortness of breath",
            "notes": "Patient reports symptoms for 2 weeks",
            "status": "scheduled"
        },
        {
            "doctor_id": doctor_ids[1],
            "patient_name": "Maria Garcia",
            "patient_phone": "+1-555-1002",
            "patient_email": "maria.garcia@email.com",
            "appointment_date": today + timedelta(days=2),
            "appointment_time": "14:30",
            "reason": "Headaches and dizziness",
            "notes": "Follow-up appointment",
            "status": "scheduled"
        },
        {
            "doctor_id": doctor_ids[2],
            "patient_name": "Robert Brown",
            "patient_phone": "+1-555-1003",
            "appointment_date": today - timedelta(days=1),
            "appointment_time": "10:15",
            "reason": "Child wellness checkup",
            "notes": "Annual checkup for 5-year-old",
            "status": "completed"
        }
    ]
    
    appointment_ids = []
    for appointment_data in appointments_data:
        appointment = create_appointment(store, AppointmentCreate(**appointment_data))
        appointment_ids.append(appointment["id"])
    
    # Create sample bills
    bills_data = [
        {
            "appointment_id": appointment_ids[2],  # Completed appointment
            "patient_name": "Robert Brown",
            "patient_phone": "+1-555-1003",
            "consultation_fee": Decimal('180.00'),
            "additional_charges": Decimal('50.00'),
            "discount": Decimal('0.00'),
            "notes": "Annual pediatric checkup with vaccinations",
            "status": "pending"
        },
        {
            "appointment_id": appointment_ids[0],  # Scheduled appointment
            "patient_name": "John Smith",
            "patient_phone": "+1-555-1001",
            "consultation_fee": Decimal('200.00'),
            "additional_charges": Decimal('100.00'),
            "discount": Decimal('20.00'),
            "notes": "Cardiology consultation with ECG",
            "status": "pending"
        }
    ]
    
    for bill_data in bills_data:
        create_bill(store, BillCreate(**bill_data))