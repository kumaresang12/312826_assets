import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from fastapi import HTTPException
from src.schemas import DoctorCreate, DoctorUpdate, ScheduleCreate, ScheduleUpdate, BillCreate, BillUpdate

_DOCTORS_COLLECTION = "doctors"
_SCHEDULES_COLLECTION = "schedules"
_BILLS_COLLECTION = "bills"

# Doctor service functions
def create_doctor(store: dict[str, Any], data: DoctorCreate) -> dict:
    # Check for unique email
    existing_doctors = list(store[_DOCTORS_COLLECTION].values())
    if any(doc.get("email") == data.email for doc in existing_doctors):
        raise HTTPException(status_code=422, detail="Email already exists")
    
    # Check for unique license number if provided
    if data.license_number:
        if any(doc.get("license_number") == data.license_number for doc in existing_doctors):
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

def get_doctor(store: dict[str, Any], doctor_id: str) -> Optional[dict]:
    return store[_DOCTORS_COLLECTION].get(doctor_id)

def get_doctors(store: dict[str, Any], search: str = None, specialization: str = None, 
               status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DOCTORS_COLLECTION].values())

    # Search by name or specialization
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("specialization", "")).lower()
        )]

    # Filter by specialization
    if specialization:
        items = [i for i in items if i.get("specialization") == specialization]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))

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

def update_doctor(store: dict[str, Any], doctor_id: str, data: DoctorUpdate) -> Optional[dict]:
    record = store[_DOCTORS_COLLECTION].get(doctor_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if being updated
    if "email" in update_data:
        existing_doctors = list(store[_DOCTORS_COLLECTION].values())
        if any(doc.get("email") == update_data["email"] and doc.get("id") != doctor_id 
               for doc in existing_doctors):
            raise HTTPException(status_code=422, detail="Email already exists")
    
    # Check license number uniqueness if being updated
    if "license_number" in update_data and update_data["license_number"]:
        existing_doctors = list(store[_DOCTORS_COLLECTION].values())
        if any(doc.get("license_number") == update_data["license_number"] and doc.get("id") != doctor_id
               for doc in existing_doctors):
            raise HTTPException(status_code=422, detail="License number already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_doctor(store: dict[str, Any], doctor_id: str) -> bool:
    if doctor_id not in store[_DOCTORS_COLLECTION]:
        return False
    
    # Check for existing schedules
    schedules = list(store[_SCHEDULES_COLLECTION].values())
    future_schedules = [s for s in schedules if 
                       s.get("doctor_id") == doctor_id and 
                       s.get("date") and 
                       datetime.strptime(str(s["date"]), "%Y-%m-%d").date() >= date.today()]
    
    if future_schedules:
        raise HTTPException(status_code=422, detail="Cannot delete doctor with future schedules")
    
    # Soft delete by setting status to inactive
    record = store[_DOCTORS_COLLECTION][doctor_id]
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True

# Schedule service functions
def create_schedule(store: dict[str, Any], data: ScheduleCreate) -> dict:
    # Verify doctor exists
    if not store[_DOCTORS_COLLECTION].get(data.doctor_id):
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    # Get doctor name for response
    doctor = store[_DOCTORS_COLLECTION][data.doctor_id]
    doctor_name = doctor.get("name", "")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "doctor_name": doctor_name,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_SCHEDULES_COLLECTION][record_id] = record
    return record

def get_schedule(store: dict[str, Any], schedule_id: str) -> Optional[dict]:
    schedule = store[_SCHEDULES_COLLECTION].get(schedule_id)
    if schedule:
        # Add doctor name if not present
        if "doctor_name" not in schedule:
            doctor = store[_DOCTORS_COLLECTION].get(schedule.get("doctor_id"))
            schedule["doctor_name"] = doctor.get("name", "") if doctor else ""
    return schedule

def get_schedules(store: dict[str, Any], doctor_id: str = None, date_from: date = None,
                 date_to: date = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_SCHEDULES_COLLECTION].values())

    # Add doctor names to all schedules
    for item in items:
        if "doctor_name" not in item:
            doctor = store[_DOCTORS_COLLECTION].get(item.get("doctor_id"))
            item["doctor_name"] = doctor.get("name", "") if doctor else ""

    # Filter by doctor_id
    if doctor_id:
        items = [i for i in items if i.get("doctor_id") == doctor_id]

    # Filter by date range
    if date_from:
        items = [i for i in items if i.get("date") and 
                datetime.strptime(str(i["date"]), "%Y-%m-%d").date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("date") and 
                datetime.strptime(str(i["date"]), "%Y-%m-%d").date() <= date_to]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort by date and start time
    items.sort(key=lambda i: (i.get("date", ""), i.get("start_time", "")))

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "schedules": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_schedule(store: dict[str, Any], schedule_id: str, data: ScheduleUpdate) -> Optional[dict]:
    record = store[_SCHEDULES_COLLECTION].get(schedule_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify doctor exists if doctor_id is being updated
    if "doctor_id" in update_data:
        if not store[_DOCTORS_COLLECTION].get(update_data["doctor_id"]):
            raise HTTPException(status_code=404, detail="Doctor not found")
        # Update doctor name
        doctor = store[_DOCTORS_COLLECTION][update_data["doctor_id"]]
        record["doctor_name"] = doctor.get("name", "")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_schedule(store: dict[str, Any], schedule_id: str) -> bool:
    if schedule_id not in store[_SCHEDULES_COLLECTION]:
        return False
    
    schedule = store[_SCHEDULES_COLLECTION][schedule_id]
    
    # Hard delete if available, soft delete if booked
    if schedule.get("status") == "available":
        del store[_SCHEDULES_COLLECTION][schedule_id]
    else:
        schedule["status"] = "blocked"
        schedule["updated_at"] = datetime.utcnow()
    
    return True

# Bill service functions
def _next_bill_number(store: dict[str, Any]) -> str:
    count = len(store[_BILLS_COLLECTION])
    return f"BILL-{count + 1:04d}"

def create_bill(store: dict[str, Any], data: BillCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "bill_number": _next_bill_number(store),
        "is_overdue": False,  # New bills are never overdue
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    # Convert Decimal to float for JSON serialization
    if isinstance(record.get("amount"), Decimal):
        record["amount"] = float(record["amount"])
    
    store[_BILLS_COLLECTION][record_id] = record
    return record

def get_bill(store: dict[str, Any], bill_id: str) -> Optional[dict]:
    bill = store[_BILLS_COLLECTION].get(bill_id)
    if bill:
        # Compute is_overdue field
        bill["is_overdue"] = _is_overdue(bill)
    return bill

def _is_overdue(bill: dict) -> bool:
    """Check if a bill is overdue"""
    if bill.get("status") in ["paid", "cancelled"]:
        return False
    
    due_date = bill.get("due_date")
    if not due_date:
        return False
    
    # Convert string date to date object if needed
    if isinstance(due_date, str):
        try:
            due_date = datetime.strptime(due_date, "%Y-%m-%d").date()
        except ValueError:
            return False
    elif isinstance(due_date, datetime):
        due_date = due_date.date()
    
    return due_date < date.today()

def get_bills(store: dict[str, Any], search: str = None, status: str = None,
             date_from: date = None, date_to: date = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_BILLS_COLLECTION].values())

    # Add is_overdue to all bills
    for item in items:
        item["is_overdue"] = _is_overdue(item)

    # Search by patient name or bill number
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("patient_name", "")).lower() or
            search_lower in str(i.get("bill_number", "")).lower()
        )]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by date range (using created_at)
    if date_from:
        items = [i for i in items if i.get("created_at") and 
                i["created_at"].date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("created_at") and 
                i["created_at"].date() <= date_to]

    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)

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

def update_bill(store: dict[str, Any], bill_id: str, data: BillUpdate) -> Optional[dict]:
    record = store[_BILLS_COLLECTION].get(bill_id)
    if not record:
        return None
    
    # Prevent editing paid bills (except notes)
    if record.get("status") == "paid":
        update_data = data.model_dump(exclude_unset=True)
        if any(field != "notes" for field in update_data.keys()):
            raise HTTPException(status_code=422, detail="Cannot modify paid bills except notes")
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Convert Decimal to float for JSON serialization
    if "amount" in update_data and isinstance(update_data["amount"], Decimal):
        update_data["amount"] = float(update_data["amount"])
    
    for field, value in update_data.items():
        if field != "bill_number":  # bill_number is immutable
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["is_overdue"] = _is_overdue(record)
    return record

def delete_bill(store: dict[str, Any], bill_id: str) -> bool:
    if bill_id not in store[_BILLS_COLLECTION]:
        return False
    
    bill = store[_BILLS_COLLECTION][bill_id]
    
    # Only allow deletion of draft/sent bills
    if bill.get("status") not in ["draft", "sent"]:
        raise HTTPException(status_code=422, detail="Can only delete draft or sent bills")
    
    # Soft delete by setting status to cancelled
    bill["status"] = "cancelled"
    bill["updated_at"] = datetime.utcnow()
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Seed doctors
    if not store[_DOCTORS_COLLECTION]:
        doctors_data = [
            DoctorCreate(
                name="Dr. Sarah Johnson",
                specialization="cardiology",
                email="sarah.johnson@hospital.com",
                phone="+1-555-0101",
                license_number="MD-CARD-001",
                status="active"
            ),
            DoctorCreate(
                name="Dr. Michael Chen",
                specialization="neurology",
                email="michael.chen@hospital.com",
                phone="+1-555-0102",
                license_number="MD-NEURO-002",
                status="active"
            ),
            DoctorCreate(
                name="Dr. Emily Rodriguez",
                specialization="pediatrics",
                email="emily.rodriguez@hospital.com",
                phone="+1-555-0103",
                license_number="MD-PED-003",
                status="active"
            ),
            DoctorCreate(
                name="Dr. James Wilson",
                specialization="orthopedics",
                email="james.wilson@hospital.com",
                phone="+1-555-0104",
                license_number="MD-ORTHO-004",
                status="on_leave"
            )
        ]
        
        created_doctors = []
        for doctor_data in doctors_data:
            doctor = create_doctor(store, doctor_data)
            created_doctors.append(doctor)

    # Seed schedules
    if not store[_SCHEDULES_COLLECTION]:
        doctors = list(store[_DOCTORS_COLLECTION].values())
        if doctors:
            today = date.today()
            schedules_data = [
                ScheduleCreate(
                    doctor_id=doctors[0]["id"],
                    date=today + timedelta(days=1),
                    start_time="09:00",
                    end_time="12:00",
                    status="available",
                    notes="Morning consultation slots"
                ),
                ScheduleCreate(
                    doctor_id=doctors[0]["id"],
                    date=today + timedelta(days=1),
                    start_time="14:00",
                    end_time="17:00",
                    status="available",
                    notes="Afternoon consultation slots"
                ),
                ScheduleCreate(
                    doctor_id=doctors[1]["id"],
                    date=today + timedelta(days=2),
                    start_time="10:00",
                    end_time="13:00",
                    status="booked",
                    notes="Neurological assessments"
                ),
                ScheduleCreate(
                    doctor_id=doctors[2]["id"],
                    date=today + timedelta(days=3),
                    start_time="08:00",
                    end_time="11:00",
                    status="available",
                    notes="Pediatric checkups"
                )
            ]
            
            for schedule_data in schedules_data:
                create_schedule(store, schedule_data)

    # Seed bills
    if not store[_BILLS_COLLECTION]:
        bills_data = [
            BillCreate(
                patient_name="John Smith",
                patient_email="john.smith@email.com",
                patient_phone="+1-555-1001",
                services="General consultation and blood work",
                amount=Decimal("250.00"),
                due_date=date.today() + timedelta(days=30),
                status="sent",
                notes="Insurance pre-approved"
            ),
            BillCreate(
                patient_name="Maria Garcia",
                patient_email="maria.garcia@email.com",
                patient_phone="+1-555-1002",
                services="Cardiology consultation and ECG",
                amount=Decimal("450.00"),
                due_date=date.today() + timedelta(days=15),
                status="draft",
                notes="Awaiting insurance verification"
            ),
            BillCreate(
                patient_name="Robert Brown",
                patient_email="robert.brown@email.com",
                patient_phone="+1-555-1003",
                services="Pediatric wellness checkup and vaccinations",
                amount=Decimal("175.00"),
                due_date=date.today() - timedelta(days=5),
                status="overdue",
                notes="Multiple reminder calls made"
            ),
            BillCreate(
                patient_name="Lisa Davis",
                patient_email="lisa.davis@email.com",
                patient_phone="+1-555-1004",
                services="Orthopedic consultation and X-rays",
                amount=Decimal("380.00"),
                due_date=date.today() - timedelta(days=30),
                status="paid",
                notes="Payment received via credit card"
            )
        ]
        
        for bill_data in bills_data:
            create_bill(store, bill_data)