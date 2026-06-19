import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    PatientCreate, PatientUpdate,
    DoctorCreate, DoctorUpdate,
    AppointmentCreate, AppointmentUpdate,
    InvoiceCreate, InvoiceUpdate,
)
from src.database import get_store


def _next_patient_number(store: dict[str, Any]) -> str:
    count = len(store["patients"])
    return f"PAT-{count + 1:05d}"


def _next_invoice_number(store: dict[str, Any]) -> str:
    count = len(store["invoices"])
    return f"INV-{count + 1:05d}"


def _get_patient_name(store: dict[str, Any], patient_id: str) -> str:
    patient = store["patients"].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}"
    return ""


def _get_doctor_name(store: dict[str, Any], doctor_id: str) -> str:
    doctor = store["doctors"].get(doctor_id)
    if doctor:
        return f"{doctor['first_name']} {doctor['last_name']}"
    return ""


def _check_email_unique_patient(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    for pid, patient in store["patients"].items():
        if patient["email"].lower() == email.lower() and pid != exclude_id:
            return False
    return True


def _check_email_unique_doctor(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    for did, doctor in store["doctors"].items():
        if doctor["email"].lower() == email.lower() and did != exclude_id:
            return False
    return True


def _check_license_unique_doctor(store: dict[str, Any], license_number: str, exclude_id: Optional[str] = None) -> bool:
    if not license_number:
        return True
    for did, doctor in store["doctors"].items():
        if doctor.get("license_number") and doctor["license_number"].lower() == license_number.lower() and did != exclude_id:
            return False
    return True


def _time_to_minutes(time_str: str) -> int:
    parts = time_str.split(":")
    return int(parts[0]) * 60 + int(parts[1])


def _check_appointment_conflict(store: dict[str, Any], doctor_id: str, appt_date: date, appt_time: str, duration: int, exclude_id: Optional[str] = None) -> bool:
    new_start = _time_to_minutes(appt_time)
    new_end = new_start + duration
    
    for aid, appt in store["appointments"].items():
        if aid == exclude_id:
            continue
        if appt["doctor_id"] != doctor_id:
            continue
        if appt["appointment_date"] != appt_date:
            continue
        if appt["status"] in ("cancelled", "no_show"):
            continue
        
        existing_start = _time_to_minutes(appt["appointment_time"])
        existing_end = existing_start + appt["duration_minutes"]
        
        if not (new_end <= existing_start or new_start >= existing_end):
            return True
    
    return False


def _calculate_invoice_totals(items: list) -> tuple:
    processed_items = []
    subtotal = 0.0
    
    for item in items:
        if hasattr(item, "model_dump"):
            item_dict = item.model_dump()
        else:
            item_dict = dict(item)
        
        line_total = round(item_dict["quantity"] * item_dict["unit_price"], 2)
        processed_items.append({
            "description": item_dict["description"],
            "quantity": item_dict["quantity"],
            "unit_price": item_dict["unit_price"],
            "line_total": line_total,
        })
        subtotal += line_total
    
    subtotal = round(subtotal, 2)
    tax_amount = round(subtotal * 0.10, 2)
    total_amount = round(subtotal + tax_amount, 2)
    
    return processed_items, subtotal, tax_amount, total_amount


# Patient CRUD
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    if not _check_email_unique_patient(store, data.email):
        return {"error": "Email already exists", "status_code": 400}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "patient_number": _next_patient_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["patients"][record_id] = record
    return record


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store["patients"].get(patient_id)


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store["patients"].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != record["email"]:
        if not _check_email_unique_patient(store, update_data["email"], patient_id):
            return {"error": "Email already exists", "status_code": 400}
    
    for field, value in update_data.items():
        if field != "patient_number":
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> Optional[bool]:
    if patient_id not in store["patients"]:
        return None
    
    for appt in store["appointments"].values():
        if appt["patient_id"] == patient_id:
            return False
    
    for invoice in store["invoices"].values():
        if invoice["patient_id"] == patient_id:
            return False
    
    del store["patients"][patient_id]
    return True


def list_patients(store: dict[str, Any], search: str = None, gender: str = None, blood_type: str = None,
                  sort_by: str = "created_at", order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["patients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("email", "").lower() or
            search_lower in i.get("phone", "").lower()
        )]
    
    if gender:
        items = [i for i in items if i.get("gender") == gender]
    
    if blood_type:
        items = [i for i in items if i.get("blood_type") == blood_type]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


# Doctor CRUD
def create_doctor(store: dict[str, Any], data: DoctorCreate) -> dict:
    if not _check_email_unique_doctor(store, data.email):
        return {"error": "Email already exists", "status_code": 400}
    
    if data.license_number and not _check_license_unique_doctor(store, data.license_number):
        return {"error": "License number already exists", "status_code": 400}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["doctors"][record_id] = record
    return record


def get_doctor(store: dict[str, Any], doctor_id: str) -> Optional[dict]:
    return store["doctors"].get(doctor_id)


def update_doctor(store: dict[str, Any], doctor_id: str, data: DoctorUpdate) -> Optional[dict]:
    record = store["doctors"].get(doctor_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != record["email"]:
        if not _check_email_unique_doctor(store, update_data["email"], doctor_id):
            return {"error": "Email already exists", "status_code": 400}
    
    if "license_number" in update_data and update_data["license_number"] != record.get("license_number"):
        if not _check_license_unique_doctor(store, update_data["license_number"], doctor_id):
            return {"error": "License number already exists", "status_code": 400}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_doctor(store: dict[str, Any], doctor_id: str) -> Optional[bool]:
    if doctor_id not in store["doctors"]:
        return None
    
    today = date.today()
    for appt in store["appointments"].values():
        if appt["doctor_id"] == doctor_id and appt["status"] == "scheduled":
            if appt["appointment_date"] >= today:
                return False
    
    del store["doctors"][doctor_id]
    return True


def list_doctors(store: dict[str, Any], search: str = None, specialty: str = None, status: str = None,
                 sort_by: str = "created_at", order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["doctors"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("email", "").lower()
        )]
    
    if specialty:
        items = [i for i in items if i.get("specialty") == specialty]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


# Appointment CRUD
def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    patient = store["patients"].get(data.patient_id)
    if not patient:
        return {"error": "Patient not found", "status_code": 404}
    
    doctor = store["doctors"].get(data.doctor_id)
    if not doctor:
        return {"error": "Doctor not found", "status_code": 404}
    
    if doctor.get("status") != "active":
        return {"error": "Doctor is not active", "status_code": 422}
    
    if _check_appointment_conflict(store, data.doctor_id, data.appointment_date, data.appointment_time, data.duration_minutes):
        return {"error": "Appointment conflicts with existing appointment", "status_code": 400}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "patient_name": _get_patient_name(store, data.patient_id),
        "doctor_name": _get_doctor_name(store, data.doctor_id),
        "created_at": now,
        "updated_at": now,
    }
    store["appointments"][record_id] = record
    return record


def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    record = store["appointments"].get(appointment_id)
    if record:
        record["patient_name"] = _get_patient_name(store, record["patient_id"])
        record["doctor_name"] = _get_doctor_name(store, record["doctor_id"])
    return record


def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Optional[dict]:
    record = store["appointments"].get(appointment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    appt_date = update_data.get("appointment_date", record["appointment_date"])
    appt_time = update_data.get("appointment_time", record["appointment_time"])
    duration = update_data.get("duration_minutes", record["duration_minutes"])
    
    if "appointment_date" in update_data or "appointment_time" in update_data or "duration_minutes" in update_data:
        if _check_appointment_conflict(store, record["doctor_id"], appt_date, appt_time, duration, appointment_id):
            return {"error": "Appointment conflicts with existing appointment", "status_code": 400}
    
    for field, value in update_data.items():
        if field not in ("patient_id", "doctor_id"):
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    record["doctor_name"] = _get_doctor_name(store, record["doctor_id"])
    return record


def delete_appointment(store: dict[str, Any], appointment_id: str) -> Optional[bool]:
    if appointment_id not in store["appointments"]:
        return None
    
    for invoice in store["invoices"].values():
        if invoice.get("appointment_id") == appointment_id:
            return False
    
    del store["appointments"][appointment_id]
    return True


def list_appointments(store: dict[str, Any], patient_id: str = None, doctor_id: str = None, status: str = None,
                      date_from: str = None, date_to: str = None, sort_by: str = "appointment_date",
                      order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["appointments"].values())
    
    for item in items:
        item["patient_name"] = _get_patient_name(store, item["patient_id"])
        item["doctor_name"] = _get_doctor_name(store, item["doctor_id"])
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if doctor_id:
        items = [i for i in items if i.get("doctor_id") == doctor_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from:
        date_from_obj = date.fromisoformat(date_from)
        items = [i for i in items if i.get("appointment_date") >= date_from_obj]
    
    if date_to:
        date_to_obj = date.fromisoformat(date_to)
        items = [i for i in items if i.get("appointment_date") <= date_to_obj]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


# Invoice CRUD
def create_invoice(store: dict[str, Any], data: InvoiceCreate) -> dict:
    patient = store["patients"].get(data.patient_id)
    if not patient:
        return {"error": "Patient not found", "status_code": 404}
    
    if data.appointment_id:
        appointment = store["appointments"].get(data.appointment_id)
        if not appointment:
            return {"error": "Appointment not found", "status_code": 404}
    
    if data.due_date < data.issue_date:
        return {"error": "Due date must be >= issue date", "status_code": 400}
    
    processed_items, subtotal, tax_amount, total_amount = _calculate_invoice_totals(data.items)
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "invoice_number": _next_invoice_number(store),
        "patient_id": data.patient_id,
        "patient_name": _get_patient_name(store, data.patient_id),
        "appointment_id": data.appointment_id,
        "issue_date": data.issue_date,
        "due_date": data.due_date,
        "items": processed_items,
        "subtotal": subtotal,
        "tax_amount": tax_amount,
        "total_amount": total_amount,
        "notes": data.notes,
        "status": data.status,
        "created_at": now,
        "updated_at": now,
    }
    store["invoices"][record_id] = record
    return record


def get_invoice(store: dict[str, Any], invoice_id: str) -> Optional[dict]:
    record = store["invoices"].get(invoice_id)
    if record:
        record["patient_name"] = _get_patient_name(store, record["patient_id"])
    return record


def update_invoice(store: dict[str, Any], invoice_id: str, data: InvoiceUpdate) -> Optional[dict]:
    record = store["invoices"].get(invoice_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    issue_date = update_data.get("issue_date", record["issue_date"])
    due_date = update_data.get("due_date", record["due_date"])
    
    if due_date < issue_date:
        return {"error": "Due date must be >= issue date", "status_code": 400}
    
    if "items" in update_data:
        processed_items, subtotal, tax_amount, total_amount = _calculate_invoice_totals(update_data["items"])
        record["items"] = processed_items
        record["subtotal"] = subtotal
        record["tax_amount"] = tax_amount
        record["total_amount"] = total_amount
    
    for field, value in update_data.items():
        if field not in ("patient_id", "invoice_number", "items"):
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    return record


def delete_invoice(store: dict[str, Any], invoice_id: str) -> Optional[bool]:
    record = store["invoices"].get(invoice_id)
    if not record:
        return None
    
    if record.get("status") == "paid":
        return False
    
    del store["invoices"][invoice_id]
    return True


def list_invoices(store: dict[str, Any], patient_id: str = None, appointment_id: str = None, status: str = None,
                  date_from: str = None, date_to: str = None, sort_by: str = "created_at",
                  order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["invoices"].values())
    
    for item in items:
        item["patient_name"] = _get_patient_name(store, item["patient_id"])
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if appointment_id:
        items = [i for i in items if i.get("appointment_id") == appointment_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from:
        date_from_obj = date.fromisoformat(date_from)
        items = [i for i in items if i.get("issue_date") >= date_from_obj]
    
    if date_to:
        date_to_obj = date.fromisoformat(date_to)
        items = [i for i in items if i.get("issue_date") <= date_to_obj]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["patients"]:
        return
    
    # Create sample patients
    from src.schemas import PatientCreate, DoctorCreate, AppointmentCreate, InvoiceCreate, InvoiceItem
    
    patients_data = [
        PatientCreate(
            first_name="John",
            last_name="Smith",
            date_of_birth=date(1985, 3, 15),
            gender="male",
            blood_type="A+",
            phone="+1-555-0101",
            email="john.smith@email.com",
            address="123 Main Street, New York, NY 10001",
            emergency_contact_name="Jane Smith",
            emergency_contact_phone="+1-555-0102",
            medical_notes="No known allergies"
        ),
        PatientCreate(
            first_name="Maria",
            last_name="Garcia",
            date_of_birth=date(1990, 7, 22),
            gender="female",
            blood_type="O-",
            phone="+1-555-0201",
            email="maria.garcia@email.com",
            address="456 Oak Avenue, Los Angeles, CA 90001",
            emergency_contact_name="Carlos Garcia",
            emergency_contact_phone="+1-555-0202",
            medical_notes="Allergic to penicillin"
        ),
        PatientCreate(
            first_name="Robert",
            last_name="Johnson",
            date_of_birth=date(1978, 11, 8),
            gender="male",
            blood_type="B+",
            phone="+1-555-0301",
            email="robert.johnson@email.com",
            address="789 Pine Road, Chicago, IL 60601",
            emergency_contact_name="Susan Johnson",
            emergency_contact_phone="+1-555-0302",
            medical_notes="Diabetes type 2"
        ),
        PatientCreate(
            first_name="Emily",
            last_name="Brown",
            date_of_birth=date(1995, 5, 30),
            gender="female",
            blood_type="AB+",
            phone="+1-555-0401",
            email="emily.brown@email.com",
            address="321 Elm Street, Houston, TX 77001",
            emergency_contact_name="Michael Brown",
            emergency_contact_phone="+1-555-0402",
            medical_notes="Asthma"
        ),
    ]
    
    patient_ids = []
    for p in patients_data:
        result = create_patient(store, p)
        patient_ids.append(result["id"])
    
    # Create sample doctors
    doctors_data = [
        DoctorCreate(
            first_name="Dr. Sarah",
            last_name="Williams",
            specialty="general_practice",
            phone="+1-555-1001",
            email="sarah.williams@hospital.com",
            license_number="MD-12345",
            consultation_fee=150.00,
            status="active"
        ),
        DoctorCreate(
            first_name="Dr. James",
            last_name="Anderson",
            specialty="cardiology",
            phone="+1-555-1002",
            email="james.anderson@hospital.com",
            license_number="MD-12346",
            consultation_fee=250.00,
            status="active"
        ),
        DoctorCreate(
            first_name="Dr. Lisa",
            last_name="Martinez",
            specialty="pediatrics",
            phone="+1-555-1003",
            email="lisa.martinez@hospital.com",
            license_number="MD-12347",
            consultation_fee=175.00,
            status="active"
        ),
        DoctorCreate(
            first_name="Dr. Michael",
            last_name="Thompson",
            specialty="neurology",
            phone="+1-555-1004",
            email="michael.thompson@hospital.com",
            license_number="MD-12348",
            consultation_fee=300.00,
            status="on_leave"
        ),
    ]
    
    doctor_ids = []
    for d in doctors_data:
        result = create_doctor(store, d)
        doctor_ids.append(result["id"])
    
    # Create sample appointments
    today = date.today()
    
    appointments_data = [
        AppointmentCreate(
            patient_id=patient_ids[0],
            doctor_id=doctor_ids[0],
            appointment_date=today + timedelta(days=1),
            appointment_time="09:00",
            duration_minutes=30,
            reason="Annual checkup",
            notes="Patient reports feeling well",
            status="scheduled"
        ),
        AppointmentCreate(
            patient_id=patient_ids[1],
            doctor_id=doctor_ids[1],
            appointment_date=today + timedelta(days=2),
            appointment_time="10:30",
            duration_minutes=45,
            reason="Heart palpitations",
            notes="Follow-up from previous visit",
            status="scheduled"
        ),
        AppointmentCreate(
            patient_id=patient_ids[2],
            doctor_id=doctor_ids[0],
            appointment_date=today - timedelta(days=3),
            appointment_time="14:00",
            duration_minutes=30,
            reason="Diabetes follow-up",
            notes="Blood sugar levels improved",
            status="completed"
        ),
        AppointmentCreate(
            patient_id=patient_ids[3],
            doctor_id=doctor_ids[2],
            appointment_date=today + timedelta(days=5),
            appointment_time="11:00",
            duration_minutes=30,
            reason="Asthma management",
            notes="Review inhaler usage",
            status="scheduled"
        ),
    ]
    
    appointment_ids = []
    for a in appointments_data:
        result = create_appointment(store, a)
        if "id" in result:
            appointment_ids.append(result["id"])
    
    # Create sample invoices
    invoices_data = [
        InvoiceCreate(
            patient_id=patient_ids[0],
            appointment_id=appointment_ids[2] if len(appointment_ids) > 2 else None,
            issue_date=today - timedelta(days=3),
            due_date=today + timedelta(days=27),
            items=[
                InvoiceItem(description="General Consultation", quantity=1, unit_price=150.00),
                InvoiceItem(description="Blood Test", quantity=1, unit_price=75.00),
            ],
            notes="Payment due within 30 days",
            status="pending"
        ),
        InvoiceCreate(
            patient_id=patient_ids[1],
            issue_date=today - timedelta(days=10),
            due_date=today - timedelta(days=5),
            items=[
                InvoiceItem(description="Cardiology Consultation", quantity=1, unit_price=250.00),
                InvoiceItem(description="ECG", quantity=1, unit_price=100.00),
                InvoiceItem(description="Echocardiogram", quantity=1, unit_price=350.00),
            ],
            notes="Urgent follow-up required",
            status="paid"
        ),
        InvoiceCreate(
            patient_id=patient_ids[2],
            issue_date=today - timedelta(days=45),
            due_date=today - timedelta(days=15),
            items=[
                InvoiceItem(description="General Consultation", quantity=1, unit_price=150.00),
                InvoiceItem(description="HbA1c Test", quantity=1, unit_price=50.00),
            ],
            notes="Insurance claim submitted",
            status="overdue"
        ),
    ]
    
    for inv in invoices_data:
        create_invoice(store, inv)