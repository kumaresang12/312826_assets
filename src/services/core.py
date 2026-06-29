import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    PatientCreate, PatientUpdate,
    AppointmentCreate, AppointmentUpdate,
    InvoiceCreate, InvoiceUpdate,
    PaymentCreate
)


def _next_mrn(store: dict[str, Any]) -> str:
    count = len(store["patients"])
    return f"MRN-{count + 1:06d}"


def _next_invoice_number(store: dict[str, Any]) -> str:
    count = len(store["invoices"])
    return f"INV-{count + 1:06d}"


# Patient Functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "mrn": _next_mrn(store),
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
            search_lower in i.get("mrn", "").lower() or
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
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "mrn":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> Optional[bool]:
    if patient_id not in store["patients"]:
        return None
    
    active_appointments = [
        a for a in store["appointments"].values()
        if a.get("patient_id") == patient_id and a.get("status") not in ["cancelled", "completed", "no_show"]
    ]
    
    unpaid_invoices = [
        inv for inv in store["invoices"].values()
        if inv.get("patient_id") == patient_id and inv.get("status") not in ["paid", "cancelled"]
    ]
    
    if active_appointments or unpaid_invoices:
        return False
    
    record = store["patients"][patient_id]
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True


# Appointment Functions
def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> Optional[dict]:
    patient = store["patients"].get(data.patient_id)
    if not patient:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "patient_name": f"{patient['first_name']} {patient['last_name']}",
        "patient_mrn": patient["mrn"],
        "status": "scheduled",
        "created_at": now,
        "updated_at": now,
    }
    store["appointments"][record_id] = record
    return record


def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    appointment = store["appointments"].get(appointment_id)
    if not appointment:
        return None
    patient = store["patients"].get(appointment.get("patient_id"))
    if patient:
        appointment["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
        appointment["patient_mrn"] = patient["mrn"]
    return appointment


def get_appointments(store: dict[str, Any], patient_id: str = None, doctor_name: str = None,
                     status: str = None, date_from: str = None, date_to: str = None,
                     sort_by: str = "appointment_datetime", order: str = "asc",
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store["appointments"].values())
    
    for item in items:
        patient = store["patients"].get(item.get("patient_id"))
        if patient:
            item["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
            item["patient_mrn"] = patient["mrn"]
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if doctor_name:
        doctor_lower = doctor_name.lower()
        items = [i for i in items if doctor_lower in i.get("doctor_name", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from:
        date_from_dt = datetime.fromisoformat(date_from)
        items = [i for i in items if i.get("appointment_datetime") and i["appointment_datetime"] >= date_from_dt]
    
    if date_to:
        date_to_dt = datetime.fromisoformat(date_to)
        date_to_dt = date_to_dt.replace(hour=23, minute=59, second=59)
        items = [i for i in items if i.get("appointment_datetime") and i["appointment_datetime"] <= date_to_dt]
    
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


def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Optional[dict]:
    record = store["appointments"].get(appointment_id)
    if not record:
        return None
    
    if record.get("status") == "cancelled" and data.status and data.status != "cancelled":
        pass
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    patient = store["patients"].get(record.get("patient_id"))
    if patient:
        record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
        record["patient_mrn"] = patient["mrn"]
    
    return record


def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    if appointment_id not in store["appointments"]:
        return False
    del store["appointments"][appointment_id]
    return True


# Invoice Functions
def create_invoice(store: dict[str, Any], data: InvoiceCreate) -> Any:
    patient = store["patients"].get(data.patient_id)
    if not patient:
        return "patient_not_found"
    
    if data.appointment_id:
        appointment = store["appointments"].get(data.appointment_id)
        if not appointment:
            return "appointment_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    
    line_items = []
    subtotal = 0.0
    for item_data in data.line_items:
        item_id = str(uuid.uuid4())
        item_total = item_data.quantity * item_data.unit_price
        line_item = {
            "id": item_id,
            "invoice_id": record_id,
            "description": item_data.description,
            "cpt_code": item_data.cpt_code,
            "quantity": item_data.quantity,
            "unit_price": item_data.unit_price,
            "total": round(item_total, 2),
            "created_at": now,
        }
        store["invoice_line_items"][item_id] = line_item
        line_items.append(line_item)
        subtotal += item_total
    
    subtotal = round(subtotal, 2)
    tax_amount = 0.0
    total_amount = round(subtotal + tax_amount, 2)
    
    record = {
        "id": record_id,
        "invoice_number": _next_invoice_number(store),
        "patient_id": data.patient_id,
        "patient_name": f"{patient['first_name']} {patient['last_name']}",
        "patient_mrn": patient["mrn"],
        "appointment_id": data.appointment_id,
        "invoice_date": today,
        "due_date": data.due_date,
        "line_items": line_items,
        "subtotal": subtotal,
        "tax_amount": tax_amount,
        "total_amount": total_amount,
        "amount_paid": 0.0,
        "balance_due": total_amount,
        "status": "draft",
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store["invoices"][record_id] = record
    return record


def get_invoice(store: dict[str, Any], invoice_id: str) -> Optional[dict]:
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return None
    
    patient = store["patients"].get(invoice.get("patient_id"))
    if patient:
        invoice["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
        invoice["patient_mrn"] = patient["mrn"]
    
    invoice["balance_due"] = round(invoice["total_amount"] - invoice["amount_paid"], 2)
    return invoice


def get_invoices(store: dict[str, Any], patient_id: str = None, status: str = None,
                 date_from: str = None, date_to: str = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["invoices"].values())
    
    for item in items:
        patient = store["patients"].get(item.get("patient_id"))
        if patient:
            item["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
            item["patient_mrn"] = patient["mrn"]
        item["balance_due"] = round(item["total_amount"] - item["amount_paid"], 2)
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from:
        date_from_dt = date.fromisoformat(date_from)
        items = [i for i in items if i.get("invoice_date") and i["invoice_date"] >= date_from_dt]
    
    if date_to:
        date_to_dt = date.fromisoformat(date_to)
        items = [i for i in items if i.get("invoice_date") and i["invoice_date"] <= date_to_dt]
    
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
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field in ["status", "notes", "due_date"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    patient = store["patients"].get(record.get("patient_id"))
    if patient:
        record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
        record["patient_mrn"] = patient["mrn"]
    
    record["balance_due"] = round(record["total_amount"] - record["amount_paid"], 2)
    return record


def delete_invoice(store: dict[str, Any], invoice_id: str) -> Optional[bool]:
    record = store["invoices"].get(invoice_id)
    if not record:
        return None
    
    if record.get("status") != "draft":
        return False
    
    for item_id in list(store["invoice_line_items"].keys()):
        if store["invoice_line_items"][item_id].get("invoice_id") == invoice_id:
            del store["invoice_line_items"][item_id]
    
    del store["invoices"][invoice_id]
    return True


def record_payment(store: dict[str, Any], invoice_id: str, data: PaymentCreate) -> Any:
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return "invoice_not_found"
    
    balance_due = round(invoice["total_amount"] - invoice["amount_paid"], 2)
    if data.amount > balance_due:
        return "amount_exceeds_balance"
    
    payment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    payment = {
        "id": payment_id,
        "invoice_id": invoice_id,
        "amount": data.amount,
        "payment_method": data.payment_method,
        "reference_number": data.reference_number,
        "payment_date": now,
        "notes": data.notes,
        "created_at": now,
    }
    store["payments"][payment_id] = payment
    
    invoice["amount_paid"] = round(invoice["amount_paid"] + data.amount, 2)
    new_balance = round(invoice["total_amount"] - invoice["amount_paid"], 2)
    invoice["balance_due"] = new_balance
    
    if new_balance <= 0:
        invoice["status"] = "paid"
    elif invoice["amount_paid"] > 0:
        invoice["status"] = "partially_paid"
    
    invoice["updated_at"] = now
    
    patient = store["patients"].get(invoice.get("patient_id"))
    if patient:
        invoice["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
        invoice["patient_mrn"] = patient["mrn"]
    
    return invoice


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    patients = list(store["patients"].values())
    appointments = list(store["appointments"].values())
    invoices = list(store["invoices"].values())
    
    total_patients = len(patients)
    active_patients = sum(1 for p in patients if p.get("status") == "active")
    
    today = date.today()
    todays_appointments = sum(
        1 for a in appointments
        if a.get("appointment_datetime") and a["appointment_datetime"].date() == today
    )
    
    pending_appointments = sum(
        1 for a in appointments
        if a.get("status") in ["scheduled", "confirmed"]
    )
    
    total_invoices = len(invoices)
    pending_invoices = sum(1 for inv in invoices if inv.get("status") == "pending")
    overdue_invoices = sum(
        1 for inv in invoices
        if inv.get("due_date") and inv["due_date"] < today and inv.get("status") not in ["paid", "cancelled"]
    )
    
    total_revenue = round(sum(inv.get("amount_paid", 0) for inv in invoices), 2)
    outstanding_balance = round(sum(
        inv.get("total_amount", 0) - inv.get("amount_paid", 0)
        for inv in invoices
        if inv.get("status") not in ["paid", "cancelled"]
    ), 2)
    
    return {
        "total_patients": total_patients,
        "active_patients": active_patients,
        "todays_appointments": todays_appointments,
        "pending_appointments": pending_appointments,
        "total_invoices": total_invoices,
        "pending_invoices": pending_invoices,
        "overdue_invoices": overdue_invoices,
        "total_revenue": total_revenue,
        "outstanding_balance": outstanding_balance,
    }


# Seed Data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store["patients"]:
        return
    
    today = date.today()
    
    patient1 = create_patient(store, PatientCreate(
        first_name="John",
        last_name="Smith",
        date_of_birth=date(1985, 3, 15),
        gender="male",
        phone="555-0101",
        email="john.smith@email.com",
        address="123 Main St, Springfield, IL 62701",
        emergency_contact_name="Jane Smith",
        emergency_contact_phone="555-0102",
        allergies="Penicillin",
        medical_history="Hypertension, Type 2 Diabetes",
        insurance_provider="Blue Cross Blue Shield",
        insurance_policy_number="BCBS-123456"
    ))
    
    patient2 = create_patient(store, PatientCreate(
        first_name="Emily",
        last_name="Johnson",
        date_of_birth=date(1990, 7, 22),
        gender="female",
        phone="555-0201",
        email="emily.j@email.com",
        address="456 Oak Ave, Springfield, IL 62702",
        emergency_contact_name="Robert Johnson",
        emergency_contact_phone="555-0202",
        allergies=None,
        medical_history="Asthma",
        insurance_provider="Aetna",
        insurance_policy_number="AET-789012"
    ))
    
    patient3 = create_patient(store, PatientCreate(
        first_name="Michael",
        last_name="Williams",
        date_of_birth=date(1978, 11, 5),
        gender="male",
        phone="555-0301",
        email="m.williams@email.com",
        address="789 Pine Rd, Springfield, IL 62703",
        allergies="Sulfa drugs, Latex",
        insurance_provider="United Healthcare",
        insurance_policy_number="UHC-345678"
    ))
    
    patient4 = create_patient(store, PatientCreate(
        first_name="Sarah",
        last_name="Davis",
        date_of_birth=date(1995, 1, 30),
        gender="female",
        phone="555-0401",
        address="321 Elm St, Springfield, IL 62704"
    ))
    
    appt1 = create_appointment(store, AppointmentCreate(
        patient_id=patient1["id"],
        doctor_name="Dr. Robert Chen",
        department="cardiology",
        appointment_datetime=datetime.combine(today + timedelta(days=1), datetime.min.time().replace(hour=9, minute=0)),
        duration_minutes=30,
        appointment_type="follow_up",
        reason="Quarterly cardiac checkup",
        notes="Review blood pressure logs"
    ))
    
    appt2 = create_appointment(store, AppointmentCreate(
        patient_id=patient2["id"],
        doctor_name="Dr. Lisa Martinez",
        department="general_medicine",
        appointment_datetime=datetime.combine(today + timedelta(days=2), datetime.min.time().replace(hour=10, minute=30)),
        duration_minutes=30,
        appointment_type="consultation",
        reason="Annual physical examination"
    ))
    
    appt3 = create_appointment(store, AppointmentCreate(
        patient_id=patient3["id"],
        doctor_name="Dr. James Wilson",
        department="orthopedics",
        appointment_datetime=datetime.combine(today + timedelta(days=3), datetime.min.time().replace(hour=14, minute=0)),
        duration_minutes=45,
        appointment_type="procedure",
        reason="Knee pain evaluation",
        notes="X-ray ordered"
    ))
    
    appt4 = create_appointment(store, AppointmentCreate(
        patient_id=patient1["id"],
        doctor_name="Dr. Amanda Foster",
        department="general_medicine",
        appointment_datetime=datetime.combine(today, datetime.min.time().replace(hour=11, minute=0)),
        duration_minutes=30,
        appointment_type="lab_work",
        reason="Routine blood work"
    ))
    
    invoice1 = create_invoice(store, InvoiceCreate(
        patient_id=patient1["id"],
        appointment_id=None,
        line_items=[
            {"description": "Office Visit - Level 3", "cpt_code": "99213", "quantity": 1, "unit_price": 150.00},
            {"description": "ECG/EKG", "cpt_code": "93000", "quantity": 1, "unit_price": 75.00}
        ],
        notes="Follow-up cardiac visit",
        due_date=today + timedelta(days=30)
    ))
    
    invoice2 = create_invoice(store, InvoiceCreate(
        patient_id=patient2["id"],
        line_items=[
            {"description": "Comprehensive Physical Exam", "cpt_code": "99395", "quantity": 1, "unit_price": 250.00},
            {"description": "Lab Panel - Complete", "cpt_code": "80053", "quantity": 1, "unit_price": 120.00}
        ],
        due_date=today + timedelta(days=30)
    ))
    update_invoice(store, invoice2["id"], InvoiceUpdate(status="pending"))
    
    invoice3 = create_invoice(store, InvoiceCreate(
        patient_id=patient3["id"],
        line_items=[
            {"description": "X-Ray - Knee (2 views)", "cpt_code": "73560", "quantity": 1, "unit_price": 180.00},
            {"description": "Specialist Consultation", "cpt_code": "99243", "quantity": 1, "unit_price": 200.00}
        ],
        due_date=today - timedelta(days=10)
    ))
    update_invoice(store, invoice3["id"], InvoiceUpdate(status="overdue"))
    
    invoice4 = create_invoice(store, InvoiceCreate(
        patient_id=patient4["id"],
        line_items=[
            {"description": "Office Visit - New Patient", "cpt_code": "99203", "quantity": 1, "unit_price": 175.00}
        ],
        due_date=today + timedelta(days=15)
    ))
    update_invoice(store, invoice4["id"], InvoiceUpdate(status="pending"))
    record_payment(store, invoice4["id"], PaymentCreate(
        amount=100.00,
        payment_method="credit_card",
        reference_number="CC-4521"
    ))