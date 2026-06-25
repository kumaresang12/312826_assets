import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    PatientCreate, PatientUpdate,
    DoctorCreate, DoctorUpdate,
    AppointmentCreate, AppointmentUpdate,
    InvoiceCreate, InvoiceUpdate,
    PaymentCreate
)


# Helper functions
def _next_patient_mrn(store: dict[str, Any]) -> str:
    count = len(store["patients"])
    return f"PAT-{count + 1:05d}"


def _next_invoice_number(store: dict[str, Any]) -> str:
    count = len(store["invoices"])
    return f"INV-{count + 1:05d}"


def _get_patient_name(store: dict[str, Any], patient_id: str) -> str:
    patient = store["patients"].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}"
    return "Unknown"


def _get_doctor_info(store: dict[str, Any], doctor_id: str) -> tuple:
    doctor = store["doctors"].get(doctor_id)
    if doctor:
        return f"{doctor['first_name']} {doctor['last_name']}", doctor['specialization']
    return "Unknown", "Unknown"


def _check_email_unique_patient(store: dict[str, Any], email: str, exclude_id: str = None) -> bool:
    for pid, patient in store["patients"].items():
        if patient["email"].lower() == email.lower() and pid != exclude_id:
            return False
    return True


def _check_email_unique_doctor(store: dict[str, Any], email: str, exclude_id: str = None) -> bool:
    for did, doctor in store["doctors"].items():
        if doctor["email"].lower() == email.lower() and did != exclude_id:
            return False
    return True


def _check_license_unique(store: dict[str, Any], license_number: str, exclude_id: str = None) -> bool:
    for did, doctor in store["doctors"].items():
        if doctor["license_number"] == license_number and did != exclude_id:
            return False
    return True


def _check_appointment_conflict(store: dict[str, Any], doctor_id: str, appointment_datetime: datetime, duration_minutes: int, exclude_id: str = None) -> bool:
    end_time = appointment_datetime + timedelta(minutes=duration_minutes)
    for aid, apt in store["appointments"].items():
        if apt["doctor_id"] == doctor_id and aid != exclude_id and apt["status"] not in ["cancelled", "no_show"]:
            apt_start = apt["appointment_datetime"]
            apt_end = apt_start + timedelta(minutes=apt["duration_minutes"])
            if not (end_time <= apt_start or appointment_datetime >= apt_end):
                return True
    return False


def _enrich_appointment(store: dict[str, Any], appointment: dict) -> dict:
    patient_name = _get_patient_name(store, appointment["patient_id"])
    doctor_name, doctor_specialization = _get_doctor_info(store, appointment["doctor_id"])
    return {
        **appointment,
        "patient_name": patient_name,
        "doctor_name": doctor_name,
        "doctor_specialization": doctor_specialization
    }


def _calculate_invoice_totals(store: dict[str, Any], invoice_id: str) -> dict:
    items = [item for item in store["invoice_items"].values() if item["invoice_id"] == invoice_id]
    subtotal = sum(item["total_price"] for item in items)
    tax_amount = round(subtotal * 0.10, 2)
    total_amount = round(subtotal + tax_amount, 2)
    
    payments = [p for p in store["payments"].values() if p["invoice_id"] == invoice_id and p["status"] == "completed"]
    paid_amount = sum(p["amount"] for p in payments)
    balance_due = round(total_amount - paid_amount, 2)
    
    return {
        "subtotal": subtotal,
        "tax_amount": tax_amount,
        "total_amount": total_amount,
        "paid_amount": paid_amount,
        "balance_due": balance_due
    }


def _enrich_invoice(store: dict[str, Any], invoice: dict) -> dict:
    patient_name = _get_patient_name(store, invoice["patient_id"])
    items = [item for item in store["invoice_items"].values() if item["invoice_id"] == invoice["id"]]
    totals = _calculate_invoice_totals(store, invoice["id"])
    return {
        **invoice,
        **totals,
        "patient_name": patient_name,
        "items": items
    }


# Patient Functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    if not _check_email_unique_patient(store, data.email):
        return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "mrn": _next_patient_mrn(store),
        **data.model_dump(),
        "status": "active",
        "no_show_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["patients"][record_id] = record
    return record


def get_patients(store: dict[str, Any], search: str = None, status: str = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["patients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("email", "").lower() or
            search_lower in i.get("mrn", "").lower()
        )]
    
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
        "page_size": page_size
    }


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store["patients"].get(patient_id)


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store["patients"].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data and not _check_email_unique_patient(store, update_data["email"], patient_id):
        return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    if patient_id not in store["patients"]:
        return False
    
    for apt in store["appointments"].values():
        if apt["patient_id"] == patient_id and apt["status"] in ["scheduled", "confirmed"]:
            apt["status"] = "cancelled"
            apt["cancellation_reason"] = "Patient deleted"
            apt["updated_at"] = datetime.utcnow()
    
    del store["patients"][patient_id]
    return True


# Doctor Functions
def create_doctor(store: dict[str, Any], data: DoctorCreate) -> dict:
    if not _check_email_unique_doctor(store, data.email):
        return {"error": "Email already exists"}
    if not _check_license_unique(store, data.license_number):
        return {"error": "License number already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    data_dict = data.model_dump()
    
    record = {
        "id": record_id,
        **data_dict,
        "working_hours_start": data_dict.get("working_hours_start") or "09:00",
        "working_hours_end": data_dict.get("working_hours_end") or "17:00",
        "working_days": data_dict.get("working_days") or ["monday", "tuesday", "wednesday", "thursday", "friday"],
        "consultation_fee": data_dict.get("consultation_fee") or 0.0,
        "rating": 0.0,
        "total_reviews": 0,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["doctors"][record_id] = record
    return record


def get_doctors(store: dict[str, Any], search: str = None, specialization: str = None,
                status: str = None, sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store["doctors"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("specialization", "").lower()
        )]
    
    if specialization:
        items = [i for i in items if i.get("specialization", "").lower() == specialization.lower()]
    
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
        "page_size": page_size
    }


def get_doctor(store: dict[str, Any], doctor_id: str) -> Optional[dict]:
    return store["doctors"].get(doctor_id)


def update_doctor(store: dict[str, Any], doctor_id: str, data: DoctorUpdate) -> Optional[dict]:
    record = store["doctors"].get(doctor_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data and not _check_email_unique_doctor(store, update_data["email"], doctor_id):
        return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_doctor(store: dict[str, Any], doctor_id: str) -> Optional[Any]:
    if doctor_id not in store["doctors"]:
        return None
    
    now = datetime.utcnow()
    for apt in store["appointments"].values():
        if apt["doctor_id"] == doctor_id and apt["status"] in ["scheduled", "confirmed"]:
            if apt["appointment_datetime"] > now:
                return {"error": "Cannot delete doctor with future appointments"}
    
    del store["doctors"][doctor_id]
    return True


def get_doctor_availability(store: dict[str, Any], doctor_id: str, query_date: date) -> Optional[dict]:
    doctor = store["doctors"].get(doctor_id)
    if not doctor:
        return None
    
    day_name = query_date.strftime("%A").lower()
    if day_name not in doctor.get("working_days", []):
        return {
            "doctor_id": doctor_id,
            "date": query_date,
            "slots": []
        }
    
    start_parts = doctor.get("working_hours_start", "09:00").split(":")
    end_parts = doctor.get("working_hours_end", "17:00").split(":")
    start_hour, start_min = int(start_parts[0]), int(start_parts[1])
    end_hour, end_min = int(end_parts[0]), int(end_parts[1])
    
    slots = []
    current_time = datetime.combine(query_date, datetime.min.time().replace(hour=start_hour, minute=start_min))
    end_time = datetime.combine(query_date, datetime.min.time().replace(hour=end_hour, minute=end_min))
    
    while current_time < end_time:
        slot_end = current_time + timedelta(minutes=30)
        if slot_end > end_time:
            break
        
        is_available = not _check_appointment_conflict(store, doctor_id, current_time, 30)
        
        slots.append({
            "start_time": current_time.strftime("%H:%M"),
            "end_time": slot_end.strftime("%H:%M"),
            "available": is_available
        })
        current_time = slot_end
    
    return {
        "doctor_id": doctor_id,
        "date": query_date,
        "slots": slots
    }


# Appointment Functions
def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    if data.patient_id not in store["patients"]:
        return {"error": "Patient not found"}
    if data.doctor_id not in store["doctors"]:
        return {"error": "Doctor not found"}
    
    now = datetime.utcnow()
    min_date = now + timedelta(days=1)
    max_date = now + timedelta(days=30)
    
    if data.appointment_datetime < min_date or data.appointment_datetime > max_date:
        return {"error": "Appointment must be between 1-30 days in the future"}
    
    duration = data.duration_minutes or 30
    if _check_appointment_conflict(store, data.doctor_id, data.appointment_datetime, duration):
        return {"error": "Time slot not available - doctor is already booked"}
    
    record_id = str(uuid.uuid4())
    data_dict = data.model_dump()
    record = {
        "id": record_id,
        **data_dict,
        "duration_minutes": duration,
        "status": "scheduled",
        "cancellation_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store["appointments"][record_id] = record
    return _enrich_appointment(store, record)


def get_appointments(store: dict[str, Any], patient_id: str = None, doctor_id: str = None,
                     status: str = None, date_from: date = None, date_to: date = None,
                     appointment_type: str = None, sort_by: str = "appointment_datetime",
                     order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["appointments"].values())
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    if doctor_id:
        items = [i for i in items if i.get("doctor_id") == doctor_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if appointment_type:
        items = [i for i in items if i.get("appointment_type") == appointment_type]
    if date_from:
        items = [i for i in items if i.get("appointment_datetime") and i["appointment_datetime"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("appointment_datetime") and i["appointment_datetime"].date() <= date_to]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_appointment(store, apt) for apt in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    appointment = store["appointments"].get(appointment_id)
    if not appointment:
        return None
    return _enrich_appointment(store, appointment)


def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Optional[dict]:
    record = store["appointments"].get(appointment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "appointment_datetime" in update_data:
        new_datetime = update_data["appointment_datetime"]
        duration = update_data.get("duration_minutes", record["duration_minutes"])
        if _check_appointment_conflict(store, record["doctor_id"], new_datetime, duration, appointment_id):
            return {"error": "Time slot not available - doctor is already booked"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_appointment(store, record)


def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    record = store["appointments"].get(appointment_id)
    if not record:
        return False
    
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    return True


def check_in_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    record = store["appointments"].get(appointment_id)
    if not record:
        return None
    
    if record["status"] not in ["scheduled", "confirmed"]:
        return {"error": f"Cannot check in appointment with status: {record['status']}"}
    
    record["status"] = "checked_in"
    record["updated_at"] = datetime.utcnow()
    return _enrich_appointment(store, record)


def mark_no_show(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    record = store["appointments"].get(appointment_id)
    if not record:
        return None
    
    now = datetime.utcnow()
    if record["appointment_datetime"] > now:
        return {"error": "Cannot mark future appointment as no-show"}
    
    record["status"] = "no_show"
    record["updated_at"] = now
    
    patient = store["patients"].get(record["patient_id"])
    if patient:
        patient["no_show_count"] = patient.get("no_show_count", 0) + 1
        patient["updated_at"] = now
    
    return _enrich_appointment(store, record)


# Invoice Functions
def create_invoice(store: dict[str, Any], data: InvoiceCreate) -> dict:
    if data.patient_id not in store["patients"]:
        return {"error": "Patient not found"}
    if data.appointment_id and data.appointment_id not in store["appointments"]:
        return {"error": "Appointment not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    due_date_val = data.due_date or (now + timedelta(days=30)).date()
    
    record = {
        "id": record_id,
        "invoice_number": _next_invoice_number(store),
        "patient_id": data.patient_id,
        "appointment_id": data.appointment_id,
        "due_date": due_date_val,
        "notes": data.notes,
        "status": "draft",
        "created_at": now,
        "updated_at": now,
    }
    store["invoices"][record_id] = record
    
    for item_data in data.items:
        item_id = str(uuid.uuid4())
        total_price = round(item_data.quantity * item_data.unit_price, 2)
        item = {
            "id": item_id,
            "invoice_id": record_id,
            "description": item_data.description,
            "quantity": item_data.quantity,
            "unit_price": item_data.unit_price,
            "total_price": total_price,
            "created_at": now
        }
        store["invoice_items"][item_id] = item
    
    return _enrich_invoice(store, record)


def get_invoices(store: dict[str, Any], patient_id: str = None, status: str = None,
                 date_from: date = None, date_to: date = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["invoices"].values())
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if date_from:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= date_to]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_invoice(store, inv) for inv in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_invoice(store: dict[str, Any], invoice_id: str) -> Optional[dict]:
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return None
    return _enrich_invoice(store, invoice)


def update_invoice(store: dict[str, Any], invoice_id: str, data: InvoiceUpdate) -> Optional[dict]:
    record = store["invoices"].get(invoice_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_invoice(store, record)


def delete_invoice(store: dict[str, Any], invoice_id: str) -> Optional[Any]:
    record = store["invoices"].get(invoice_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": "Only draft invoices can be deleted"}
    
    items_to_delete = [iid for iid, item in store["invoice_items"].items() if item["invoice_id"] == invoice_id]
    for iid in items_to_delete:
        del store["invoice_items"][iid]
    
    del store["invoices"][invoice_id]
    return True


# Payment Functions
def create_payment(store: dict[str, Any], invoice_id: str, data: PaymentCreate) -> dict:
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return {"error": "Invoice not found"}
    
    totals = _calculate_invoice_totals(store, invoice_id)
    if data.amount > totals["balance_due"]:
        return {"error": f"Payment amount ({data.amount}) exceeds balance due ({totals['balance_due']})"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "invoice_id": invoice_id,
        "amount": data.amount,
        "payment_method": data.payment_method,
        "transaction_reference": data.transaction_reference,
        "notes": data.notes,
        "status": "completed",
        "created_at": now
    }
    store["payments"][record_id] = record
    
    new_totals = _calculate_invoice_totals(store, invoice_id)
    if new_totals["balance_due"] == 0:
        invoice["status"] = "paid"
    elif new_totals["paid_amount"] > 0:
        invoice["status"] = "partially_paid"
    invoice["updated_at"] = now
    
    return record


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    now = datetime.utcnow()
    today = now.date()
    week_start = today - timedelta(days=today.weekday())
    week_end = week_start + timedelta(days=6)
    month_start = today.replace(day=1)
    
    active_patients = [p for p in store["patients"].values() if p.get("status") == "active"]
    active_doctors = [d for d in store["doctors"].values() if d.get("status") == "active"]
    
    appointments = list(store["appointments"].values())
    appointments_today = [a for a in appointments if a.get("appointment_datetime") and a["appointment_datetime"].date() == today]
    appointments_this_week = [a for a in appointments if a.get("appointment_datetime") and week_start <= a["appointment_datetime"].date() <= week_end]
    
    pending_invoices = [i for i in store["invoices"].values() if i.get("status") in ["draft", "pending", "partially_paid"]]
    
    completed_payments = [p for p in store["payments"].values() 
                         if p.get("status") == "completed" and p.get("created_at") and p["created_at"].date() >= month_start]
    revenue_this_month = sum(p.get("amount", 0) for p in completed_payments)
    
    completed_appointments = [a for a in appointments if a.get("status") in ["completed", "no_show"]]
    no_show_appointments = [a for a in appointments if a.get("status") == "no_show"]
    no_show_rate = 0.0
    if completed_appointments:
        no_show_rate = round(len(no_show_appointments) / len(completed_appointments) * 100, 2)
    
    recent_appointments = sorted(appointments, key=lambda x: x.get("appointment_datetime") or datetime.min, reverse=True)[:5]
    enriched_recent = [_enrich_appointment(store, apt) for apt in recent_appointments]
    
    return {
        "total_patients": len(active_patients),
        "total_doctors": len(active_doctors),
        "appointments_today": len(appointments_today),
        "appointments_this_week": len(appointments_this_week),
        "pending_invoices": len(pending_invoices),
        "revenue_this_month": round(revenue_this_month, 2),
        "no_show_rate": no_show_rate,
        "recent_appointments": enriched_recent
    }


# Seed Data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store["patients"]:
        return
    
    now = datetime.utcnow()
    
    # Create patients
    patients_data = [
        PatientCreate(
            first_name="John", last_name="Smith", email="john.smith@email.com",
            phone="555-0101", date_of_birth=date(1985, 3, 15), gender="male",
            address="123 Main St, Springfield", blood_type="A+",
            allergies="Penicillin", emergency_contact_name="Jane Smith",
            emergency_contact_phone="555-0102", insurance_provider="BlueCross",
            insurance_policy_number="BC123456"
        ),
        PatientCreate(
            first_name="Emily", last_name="Johnson", email="emily.johnson@email.com",
            phone="555-0103", date_of_birth=date(1990, 7, 22), gender="female",
            address="456 Oak Ave, Springfield", blood_type="O-",
            emergency_contact_name="Michael Johnson", emergency_contact_phone="555-0104",
            insurance_provider="Aetna", insurance_policy_number="AE789012"
        ),
        PatientCreate(
            first_name="Robert", last_name="Williams", email="robert.williams@email.com",
            phone="555-0105", date_of_birth=date(1978, 11, 8), gender="male",
            address="789 Pine Rd, Springfield", blood_type="B+",
            insurance_provider="UnitedHealth", insurance_policy_number="UH345678"
        ),
        PatientCreate(
            first_name="Sarah", last_name="Davis", email="sarah.davis@email.com",
            phone="555-0106", date_of_birth=date(1995, 1, 30), gender="female",
            address="321 Elm St, Springfield", blood_type="AB+",
            allergies="Latex, Aspirin", emergency_contact_name="Tom Davis",
            emergency_contact_phone="555-0107"
        ),
    ]
    
    patient_ids = []
    for pdata in patients_data:
        result = create_patient(store, pdata)
        patient_ids.append(result["id"])
    
    # Create doctors
    doctors_data = [
        DoctorCreate(
            first_name="Michael", last_name="Chen", email="dr.chen@hospital.com",
            phone="555-0201", specialization="Cardiology", license_number="MD-12345",
            qualifications="MD, FACC - Harvard Medical School",
            consultation_fee=250.00, working_hours_start="08:00", working_hours_end="16:00",
            working_days=["monday", "tuesday", "wednesday", "thursday", "friday"]
        ),
        DoctorCreate(
            first_name="Amanda", last_name="Rodriguez", email="dr.rodriguez@hospital.com",
            phone="555-0202", specialization="Pediatrics", license_number="MD-23456",
            qualifications="MD, FAAP - Johns Hopkins",
            consultation_fee=200.00, working_hours_start="09:00", working_hours_end="17:00",
            working_days=["monday", "tuesday", "wednesday", "thursday"]
        ),
        DoctorCreate(
            first_name="James", last_name="Wilson", email="dr.wilson@hospital.com",
            phone="555-0203", specialization="Orthopedics", license_number="MD-34567",
            qualifications="MD, FAAOS - Stanford",
            consultation_fee=300.00, working_hours_start="07:00", working_hours_end="15:00",
            working_days=["monday", "tuesday", "wednesday", "friday"]
        ),
        DoctorCreate(
            first_name="Lisa", last_name="Thompson", email="dr.thompson@hospital.com",
            phone="555-0204", specialization="Dermatology", license_number="MD-45678",
            qualifications="MD, FAAD - UCLA",
            consultation_fee=180.00, working_hours_start="10:00", working_hours_end="18:00",
            working_days=["tuesday", "wednesday", "thursday", "friday"]
        ),
    ]
    
    doctor_ids = []
    for ddata in doctors_data:
        result = create_doctor(store, ddata)
        doctor_ids.append(result["id"])
    
    # Create appointments
    appointments_data = [
        AppointmentCreate(
            patient_id=patient_ids[0], doctor_id=doctor_ids[0],
            appointment_datetime=now + timedelta(days=3, hours=2),
            appointment_type="in_person", duration_minutes=30,
            reason_for_visit="Annual cardiac checkup",
            symptoms="Occasional chest discomfort"
        ),
        AppointmentCreate(
            patient_id=patient_ids[1], doctor_id=doctor_ids[1],
            appointment_datetime=now + timedelta(days=5, hours=4),
            appointment_type="telehealth", duration_minutes=30,
            reason_for_visit="Follow-up consultation"
        ),
        AppointmentCreate(
            patient_id=patient_ids[2], doctor_id=doctor_ids[2],
            appointment_datetime=now + timedelta(days=7, hours=1),
            appointment_type="in_person", duration_minutes=45,
            reason_for_visit="Knee pain evaluation",
            symptoms="Swelling and stiffness in right knee"
        ),
        AppointmentCreate(
            patient_id=patient_ids[3], doctor_id=doctor_ids[3],
            appointment_datetime=now + timedelta(days=10, hours=3),
            appointment_type="in_person", duration_minutes=30,
            reason_for_visit="Skin rash examination",
            symptoms="Red, itchy rash on arms"
        ),
    ]
    
    appointment_ids = []
    for adata in appointments_data:
        result = create_appointment(store, adata)
        if "id" in result:
            appointment_ids.append(result["id"])
    
    # Create invoices
    invoices_data = [
        InvoiceCreate(
            patient_id=patient_ids[0],
            due_date=now.date() + timedelta(days=30),
            notes="Cardiac consultation and ECG",
            items=[
                {"description": "Cardiac Consultation", "quantity": 1, "unit_price": 250.00},
                {"description": "ECG Test", "quantity": 1, "unit_price": 150.00}
            ]
        ),
        InvoiceCreate(
            patient_id=patient_ids[1],
            due_date=now.date() + timedelta(days=30),
            notes="Pediatric consultation",
            items=[
                {"description": "Telehealth Consultation", "quantity": 1, "unit_price": 175.00}
            ]
        ),
        InvoiceCreate(
            patient_id=patient_ids[2],
            due_date=now.date() + timedelta(days=30),
            notes="Orthopedic evaluation",
            items=[
                {"description": "Orthopedic Consultation", "quantity": 1, "unit_price": 300.00},
                {"description": "X-Ray (Knee)", "quantity": 2, "unit_price": 125.00},
                {"description": "Knee Brace", "quantity": 1, "unit_price": 85.00}
            ]
        ),
    ]
    
    invoice_ids = []
    for idata in invoices_data:
        result = create_invoice(store, idata)
        if "id" in result:
            invoice_ids.append(result["id"])
            store["invoices"][result["id"]]["status"] = "pending"
    
    # Create a payment for the first invoice
    if invoice_ids:
        payment_data = PaymentCreate(
            amount=200.00,
            payment_method="credit_card",
            transaction_reference="TXN-001234",
            notes="Partial payment"
        )
        create_payment(store, invoice_ids[0], payment_data)