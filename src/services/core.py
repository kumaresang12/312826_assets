import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    PatientCreate, PatientUpdate,
    AppointmentCreate, AppointmentUpdate,
    InvoiceCreate, InvoiceUpdate,
    PaymentCreate
)
from src.database import get_store


def _next_patient_number(store: dict[str, Any]) -> str:
    count = len(store["patients"])
    return f"PAT-{count + 1:06d}"


def _next_appointment_number(store: dict[str, Any]) -> str:
    count = len(store["appointments"])
    return f"APT-{count + 1:06d}"


def _next_invoice_number(store: dict[str, Any]) -> str:
    count = len(store["invoices"])
    return f"INV-{count + 1:06d}"


def _check_email_unique(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    for pid, patient in store["patients"].items():
        if patient["email"].lower() == email.lower() and pid != exclude_id:
            return False
    return True


def _get_patient_name(store: dict[str, Any], patient_id: str) -> str:
    patient = store["patients"].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}"
    return ""


def _calculate_invoice_totals(store: dict[str, Any], invoice_id: str) -> dict:
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return {}
    
    items = [item for item in store["invoice_items"].values() if item["invoice_id"] == invoice_id]
    subtotal = sum(item["amount"] for item in items)
    total_amount = subtotal + invoice["tax_amount"] - invoice["discount_amount"]
    
    payments = [p for p in store["payments"].values() if p["invoice_id"] == invoice_id]
    amount_paid = sum(p["amount"] for p in payments)
    balance_due = total_amount - amount_paid
    
    return {
        "subtotal": round(subtotal, 2),
        "total_amount": round(total_amount, 2),
        "amount_paid": round(amount_paid, 2),
        "balance_due": round(balance_due, 2)
    }


def _update_invoice_status(store: dict[str, Any], invoice_id: str) -> None:
    invoice = store["invoices"].get(invoice_id)
    if not invoice or invoice["status"] == "cancelled":
        return
    
    totals = _calculate_invoice_totals(store, invoice_id)
    if totals["balance_due"] <= 0:
        invoice["status"] = "paid"
    elif totals["amount_paid"] > 0:
        invoice["status"] = "partially_paid"


# Patient functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    if not _check_email_unique(store, data.email):
        return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "patient_number": _next_patient_number(store),
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["patients"][record_id] = record
    return record


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store["patients"].get(patient_id)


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
            search_lower in i.get("phone", "").lower()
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
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store["patients"].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data:
        if not _check_email_unique(store, update_data["email"], patient_id):
            return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    record = store["patients"].get(patient_id)
    if not record:
        return False
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True


# Appointment functions
def _check_appointment_overlap(store: dict[str, Any], patient_id: str, appointment_date: date,
                                appointment_time: str, duration_minutes: int, exclude_id: str = None) -> bool:
    for aid, appt in store["appointments"].items():
        if aid == exclude_id:
            continue
        if appt["patient_id"] != patient_id:
            continue
        if appt["appointment_date"] != appointment_date:
            continue
        if appt["status"] == "cancelled":
            continue
        
        existing_start = datetime.strptime(appt["appointment_time"], "%H:%M")
        existing_end = existing_start + timedelta(minutes=appt["duration_minutes"])
        new_start = datetime.strptime(appointment_time, "%H:%M")
        new_end = new_start + timedelta(minutes=duration_minutes)
        
        if not (new_end <= existing_start or new_start >= existing_end):
            return True
    return False


def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    if data.patient_id not in store["patients"]:
        return {"error": "Patient not found"}
    
    if _check_appointment_overlap(store, data.patient_id, data.appointment_date,
                                   data.appointment_time, data.duration_minutes):
        return {"error": "Appointment overlaps with existing appointment"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    patient_name = _get_patient_name(store, data.patient_id)
    record = {
        "id": record_id,
        "appointment_number": _next_appointment_number(store),
        **data.model_dump(),
        "patient_name": patient_name,
        "status": "scheduled",
        "created_at": now,
        "updated_at": now,
    }
    store["appointments"][record_id] = record
    return record


def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    appt = store["appointments"].get(appointment_id)
    if appt:
        appt["patient_name"] = _get_patient_name(store, appt["patient_id"])
    return appt


def get_appointments(store: dict[str, Any], patient_id: str = None, status: str = None,
                     appointment_type: str = None, date_from: str = None, date_to: str = None,
                     sort_by: str = "appointment_date", order: str = "asc",
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store["appointments"].values())
    
    for item in items:
        item["patient_name"] = _get_patient_name(store, item["patient_id"])
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if appointment_type:
        items = [i for i in items if i.get("appointment_type") == appointment_type]
    
    if date_from:
        try:
            from_date = date.fromisoformat(date_from)
            items = [i for i in items if i.get("appointment_date") and i["appointment_date"] >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = date.fromisoformat(date_to)
            items = [i for i in items if i.get("appointment_date") and i["appointment_date"] <= to_date]
        except ValueError:
            pass
    
    reverse = (order == "desc")
    if sort_by == "appointment_date":
        items.sort(key=lambda i: (i.get("appointment_date") or date.min, i.get("appointment_time") or ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Optional[dict]:
    record = store["appointments"].get(appointment_id)
    if not record:
        return None
    
    if record["status"] == "cancelled" and data.status and data.status == "scheduled":
        return {"error": "Cannot reactivate cancelled appointment"}
    
    update_data = data.model_dump(exclude_unset=True)
    
    new_date = update_data.get("appointment_date", record["appointment_date"])
    new_time = update_data.get("appointment_time", record["appointment_time"])
    new_duration = update_data.get("duration_minutes", record["duration_minutes"])
    
    if "appointment_date" in update_data or "appointment_time" in update_data or "duration_minutes" in update_data:
        if _check_appointment_overlap(store, record["patient_id"], new_date, new_time, new_duration, appointment_id):
            return {"error": "Appointment overlaps with existing appointment"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    return record


def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    record = store["appointments"].get(appointment_id)
    if not record:
        return False
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    return True


def update_appointment_status(store: dict[str, Any], appointment_id: str, status: str) -> Optional[dict]:
    record = store["appointments"].get(appointment_id)
    if not record:
        return None
    
    if record["status"] == "cancelled" and status == "scheduled":
        return {"error": "Cannot reactivate cancelled appointment"}
    
    record["status"] = status
    record["updated_at"] = datetime.utcnow()
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    return record


# Invoice functions
def create_invoice(store: dict[str, Any], data: InvoiceCreate) -> dict:
    if data.patient_id not in store["patients"]:
        return {"error": "Patient not found"}
    
    if data.appointment_id and data.appointment_id not in store["appointments"]:
        return {"error": "Appointment not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    patient_name = _get_patient_name(store, data.patient_id)
    
    invoice_data = data.model_dump(exclude={"items"})
    record = {
        "id": record_id,
        "invoice_number": _next_invoice_number(store),
        **invoice_data,
        "patient_name": patient_name,
        "status": "draft",
        "created_at": now,
        "updated_at": now,
    }
    store["invoices"][record_id] = record
    
    items_list = []
    for item_data in data.items:
        item_id = str(uuid.uuid4())
        amount = round(item_data.quantity * item_data.unit_price, 2)
        item = {
            "id": item_id,
            "invoice_id": record_id,
            "description": item_data.description,
            "quantity": item_data.quantity,
            "unit_price": item_data.unit_price,
            "amount": amount
        }
        store["invoice_items"][item_id] = item
        items_list.append(item)
    
    totals = _calculate_invoice_totals(store, record_id)
    record.update(totals)
    record["items"] = items_list
    
    return record


def get_invoice(store: dict[str, Any], invoice_id: str) -> Optional[dict]:
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return None
    
    invoice["patient_name"] = _get_patient_name(store, invoice["patient_id"])
    items = [item for item in store["invoice_items"].values() if item["invoice_id"] == invoice_id]
    invoice["items"] = items
    
    totals = _calculate_invoice_totals(store, invoice_id)
    invoice.update(totals)
    
    return invoice


def get_invoices(store: dict[str, Any], patient_id: str = None, appointment_id: str = None,
                 status: str = None, date_from: str = None, date_to: str = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = []
    for invoice_id, invoice in store["invoices"].items():
        invoice_copy = invoice.copy()
        invoice_copy["patient_name"] = _get_patient_name(store, invoice_copy["patient_id"])
        invoice_copy["items"] = [item for item in store["invoice_items"].values() if item["invoice_id"] == invoice_id]
        totals = _calculate_invoice_totals(store, invoice_id)
        invoice_copy.update(totals)
        items.append(invoice_copy)
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if appointment_id:
        items = [i for i in items if i.get("appointment_id") == appointment_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from:
        try:
            from_date = date.fromisoformat(date_from)
            items = [i for i in items if i.get("invoice_date") and i["invoice_date"] >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = date.fromisoformat(date_to)
            items = [i for i in items if i.get("invoice_date") and i["invoice_date"] <= to_date]
        except ValueError:
            pass
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_invoice(store: dict[str, Any], invoice_id: str, data: InvoiceUpdate) -> Optional[dict]:
    record = store["invoices"].get(invoice_id)
    if not record:
        return None
    
    if record["status"] not in ["draft", "pending"]:
        return {"error": "Invoice can only be edited if status is draft or pending"}
    
    update_data = data.model_dump(exclude_unset=True)
    items_data = update_data.pop("items", None)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    if items_data is not None:
        for item_id in list(store["invoice_items"].keys()):
            if store["invoice_items"][item_id]["invoice_id"] == invoice_id:
                del store["invoice_items"][item_id]
        
        for item_data in items_data:
            item_id = str(uuid.uuid4())
            amount = round(item_data.quantity * item_data.unit_price, 2)
            item = {
                "id": item_id,
                "invoice_id": invoice_id,
                "description": item_data.description,
                "quantity": item_data.quantity,
                "unit_price": item_data.unit_price,
                "amount": amount
            }
            store["invoice_items"][item_id] = item
    
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    record["items"] = [item for item in store["invoice_items"].values() if item["invoice_id"] == invoice_id]
    totals = _calculate_invoice_totals(store, invoice_id)
    record.update(totals)
    
    return record


def delete_invoice(store: dict[str, Any], invoice_id: str) -> Optional[dict]:
    record = store["invoices"].get(invoice_id)
    if not record:
        return None
    
    payments = [p for p in store["payments"].values() if p["invoice_id"] == invoice_id]
    if payments:
        return {"error": "Cannot cancel invoice with existing payments"}
    
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    return {"success": True}


def record_payment(store: dict[str, Any], invoice_id: str, data: PaymentCreate) -> dict:
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return {"error": "Invoice not found"}
    
    if invoice["status"] == "cancelled":
        return {"error": "Cannot record payment on cancelled invoice"}
    
    totals = _calculate_invoice_totals(store, invoice_id)
    if data.amount > totals["balance_due"]:
        return {"error": f"Payment amount exceeds balance due ({totals['balance_due']})"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "invoice_id": invoice_id,
        **data.model_dump(),
        "created_at": now,
    }
    store["payments"][record_id] = record
    
    _update_invoice_status(store, invoice_id)
    
    return record


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    patients = list(store["patients"].values())
    total_patients = len(patients)
    active_patients = sum(1 for p in patients if p.get("status") == "active")
    
    today = date.today()
    appointments = list(store["appointments"].values())
    todays_appointments = sum(1 for a in appointments if a.get("appointment_date") == today)
    pending_appointments = sum(1 for a in appointments if a.get("status") == "scheduled")
    completed_today = sum(1 for a in appointments if a.get("appointment_date") == today and a.get("status") == "completed")
    
    invoices = list(store["invoices"].values())
    pending_invoices = sum(1 for i in invoices if i.get("status") in ["pending", "draft", "partially_paid"])
    
    first_of_month = today.replace(day=1)
    payments = list(store["payments"].values())
    total_revenue_this_month = sum(
        p["amount"] for p in payments
        if p.get("payment_date") and p["payment_date"] >= first_of_month
    )
    
    outstanding_balance = 0.0
    for invoice in invoices:
        if invoice["status"] not in ["paid", "cancelled"]:
            totals = _calculate_invoice_totals(store, invoice["id"])
            outstanding_balance += totals.get("balance_due", 0)
    
    return {
        "total_patients": total_patients,
        "active_patients": active_patients,
        "todays_appointments": todays_appointments,
        "pending_appointments": pending_appointments,
        "completed_today": completed_today,
        "pending_invoices": pending_invoices,
        "total_revenue_this_month": round(total_revenue_this_month, 2),
        "outstanding_balance": round(outstanding_balance, 2)
    }


def get_today_appointments(store: dict[str, Any], limit: int = 10) -> dict:
    today = date.today()
    appointments = [a for a in store["appointments"].values() if a.get("appointment_date") == today]
    
    for appt in appointments:
        appt["patient_name"] = _get_patient_name(store, appt["patient_id"])
    
    appointments.sort(key=lambda a: a.get("appointment_time") or "")
    
    return {"items": appointments[:limit]}


def get_recent_patients(store: dict[str, Any], limit: int = 5) -> dict:
    patients = list(store["patients"].values())
    patients.sort(key=lambda p: p.get("created_at") or datetime.min, reverse=True)
    return {"items": patients[:limit]}


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store["patients"]:
        return
    
    today = date.today()
    
    # Create sample patients
    patient1 = create_patient(store, PatientCreate(
        first_name="Rajesh",
        last_name="Sharma",
        date_of_birth=date(1985, 3, 15),
        gender="male",
        email="rajesh.sharma@email.com",
        phone="+91-9876543210",
        address="123 Main Street, Nagpur, Maharashtra 440001",
        emergency_contact_name="Priya Sharma",
        emergency_contact_phone="+91-9876543211",
        insurance_provider="Star Health Insurance",
        insurance_policy_number="STR-2024-001234"
    ))
    
    patient2 = create_patient(store, PatientCreate(
        first_name="Anita",
        last_name="Deshmukh",
        date_of_birth=date(1990, 7, 22),
        gender="female",
        email="anita.deshmukh@email.com",
        phone="+91-9876543220",
        address="456 College Road, Nagpur, Maharashtra 440010",
        emergency_contact_name="Vikram Deshmukh",
        emergency_contact_phone="+91-9876543221"
    ))
    
    patient3 = create_patient(store, PatientCreate(
        first_name="Suresh",
        last_name="Patil",
        date_of_birth=date(1978, 11, 5),
        gender="male",
        email="suresh.patil@email.com",
        phone="+91-9876543230",
        address="789 Hospital Lane, Nagpur, Maharashtra 440020",
        insurance_provider="ICICI Lombard",
        insurance_policy_number="ICL-2024-005678"
    ))
    
    patient4 = create_patient(store, PatientCreate(
        first_name="Meera",
        last_name="Joshi",
        date_of_birth=date(1995, 1, 30),
        gender="female",
        email="meera.joshi@email.com",
        phone="+91-9876543240",
        address="321 University Campus, Nagpur, Maharashtra 440015"
    ))
    
    # Create sample appointments
    appt1 = create_appointment(store, AppointmentCreate(
        patient_id=patient1["id"],
        appointment_date=today,
        appointment_time="09:00",
        duration_minutes=30,
        appointment_type="in_person",
        reason="Annual health checkup"
    ))
    
    appt2 = create_appointment(store, AppointmentCreate(
        patient_id=patient2["id"],
        appointment_date=today,
        appointment_time="10:30",
        duration_minutes=45,
        appointment_type="in_person",
        reason="Follow-up consultation for fever"
    ))
    
    appt3 = create_appointment(store, AppointmentCreate(
        patient_id=patient3["id"],
        appointment_date=today + timedelta(days=1),
        appointment_time="11:00",
        duration_minutes=30,
        appointment_type="telemedicine",
        reason="Blood pressure monitoring"
    ))
    
    appt4 = create_appointment(store, AppointmentCreate(
        patient_id=patient4["id"],
        appointment_date=today + timedelta(days=2),
        appointment_time="14:00",
        duration_minutes=30,
        appointment_type="in_person",
        reason="Skin allergy consultation"
    ))
    
    # Create sample invoices
    invoice1 = create_invoice(store, InvoiceCreate(
        patient_id=patient1["id"],
        appointment_id=appt1["id"],
        invoice_date=today,
        due_date=today + timedelta(days=30),
        items=[
            {"description": "Consultation Fee", "quantity": 1, "unit_price": 500.00},
            {"description": "Blood Test - Complete Blood Count", "quantity": 1, "unit_price": 350.00},
            {"description": "Urine Analysis", "quantity": 1, "unit_price": 200.00}
        ],
        tax_amount=52.50
    ))
    
    invoice2 = create_invoice(store, InvoiceCreate(
        patient_id=patient2["id"],
        appointment_id=appt2["id"],
        invoice_date=today,
        due_date=today + timedelta(days=15),
        items=[
            {"description": "Consultation Fee", "quantity": 1, "unit_price": 500.00},
            {"description": "Medicines", "quantity": 1, "unit_price": 250.00}
        ],
        tax_amount=37.50,
        discount_amount=50.00
    ))
    
    invoice3 = create_invoice(store, InvoiceCreate(
        patient_id=patient3["id"],
        invoice_date=today - timedelta(days=5),
        due_date=today + timedelta(days=10),
        items=[
            {"description": "Telemedicine Consultation", "quantity": 1, "unit_price": 400.00}
        ],
        tax_amount=20.00
    ))
    
    # Update invoice statuses
    store["invoices"][invoice1["id"]]["status"] = "pending"
    store["invoices"][invoice2["id"]]["status"] = "pending"
    store["invoices"][invoice3["id"]]["status"] = "pending"
    
    # Record a payment
    record_payment(store, invoice3["id"], PaymentCreate(
        payment_date=today - timedelta(days=3),
        amount=420.00,
        payment_method="credit_card",
        reference_number="TXN-2024-001"
    ))