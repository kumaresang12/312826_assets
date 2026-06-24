import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Tuple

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


def _get_patient_info(store: dict[str, Any], patient_id: str) -> Tuple[Optional[str], Optional[str]]:
    patient = store["patients"].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}", patient["mrn"]
    return None, None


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


def get_patients(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "last_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["patients"].values())

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("mrn", "").lower()
        ]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = order == "desc"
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


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store["patients"].get(patient_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "mrn":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> Tuple[bool, Optional[str]]:
    if patient_id not in store["patients"]:
        return False, "not_found"

    # Check for related appointments
    for appt in store["appointments"].values():
        if appt.get("patient_id") == patient_id:
            return False, "Cannot delete patient with existing appointments"

    # Check for related invoices
    for invoice in store["invoices"].values():
        if invoice.get("patient_id") == patient_id:
            return False, "Cannot delete patient with existing invoices"

    del store["patients"][patient_id]
    return True, None


# Appointment Functions
def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> Tuple[Optional[dict], Optional[str]]:
    if data.patient_id not in store["patients"]:
        return None, "patient_not_found"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    patient_name, patient_mrn = _get_patient_info(store, data.patient_id)

    record = {
        "id": record_id,
        **data.model_dump(),
        "patient_name": patient_name,
        "patient_mrn": patient_mrn,
        "status": "scheduled",
        "created_at": now,
        "updated_at": now,
    }
    store["appointments"][record_id] = record
    return record, None


def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    appt = store["appointments"].get(appointment_id)
    if appt:
        patient_name, patient_mrn = _get_patient_info(store, appt["patient_id"])
        appt["patient_name"] = patient_name
        appt["patient_mrn"] = patient_mrn
    return appt


def get_appointments(
    store: dict[str, Any],
    patient_id: Optional[str] = None,
    status: Optional[str] = None,
    appointment_type: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort_by: str = "scheduled_time",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["appointments"].values())

    # Populate patient info
    for item in items:
        patient_name, patient_mrn = _get_patient_info(store, item["patient_id"])
        item["patient_name"] = patient_name
        item["patient_mrn"] = patient_mrn

    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    if appointment_type:
        items = [i for i in items if i.get("appointment_type") == appointment_type]

    if date_from:
        items = [i for i in items if i.get("scheduled_time") and i["scheduled_time"].date() >= date_from]

    if date_to:
        items = [i for i in items if i.get("scheduled_time") and i["scheduled_time"].date() <= date_to]

    reverse = order == "desc"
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


def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Optional[dict]:
    record = store["appointments"].get(appointment_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "patient_id":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    patient_name, patient_mrn = _get_patient_info(store, record["patient_id"])
    record["patient_name"] = patient_name
    record["patient_mrn"] = patient_mrn
    return record


def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    record = store["appointments"].get(appointment_id)
    if not record:
        return False
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    return True


# Invoice Functions
def _calculate_invoice_totals(line_items: list) -> Tuple[float, float, float]:
    subtotal = sum(item["total"] for item in line_items)
    tax_amount = 0.0
    total_amount = subtotal + tax_amount
    return subtotal, tax_amount, total_amount


def _get_invoice_payments(store: dict[str, Any], invoice_id: str) -> list:
    return [p for p in store["payments"].values() if p.get("invoice_id") == invoice_id]


def _get_invoice_line_items(store: dict[str, Any], invoice_id: str) -> list:
    return [li for li in store["invoice_line_items"].values() if li.get("invoice_id") == invoice_id]


def _build_invoice_response(store: dict[str, Any], invoice: dict) -> dict:
    patient_name, patient_mrn = _get_patient_info(store, invoice["patient_id"])
    line_items = _get_invoice_line_items(store, invoice["id"])
    payments = _get_invoice_payments(store, invoice["id"])
    amount_paid = sum(p["amount"] for p in payments)
    balance_due = invoice["total_amount"] - amount_paid

    return {
        **invoice,
        "patient_name": patient_name,
        "patient_mrn": patient_mrn,
        "line_items": line_items,
        "payments": payments,
        "amount_paid": amount_paid,
        "balance_due": balance_due,
    }


def create_invoice(store: dict[str, Any], data: InvoiceCreate) -> Tuple[Optional[dict], Optional[str]]:
    if data.patient_id not in store["patients"]:
        return None, "patient_not_found"

    if data.appointment_id and data.appointment_id not in store["appointments"]:
        return None, "appointment_not_found"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()

    # Create line items
    line_items = []
    for li_data in data.line_items:
        li_id = str(uuid.uuid4())
        li_total = li_data.quantity * li_data.unit_price
        line_item = {
            "id": li_id,
            "invoice_id": record_id,
            **li_data.model_dump(),
            "total": li_total,
            "created_at": now,
        }
        store["invoice_line_items"][li_id] = line_item
        line_items.append(line_item)

    subtotal, tax_amount, total_amount = _calculate_invoice_totals(line_items)
    due_date = data.due_date if data.due_date else today + timedelta(days=30)

    record = {
        "id": record_id,
        "invoice_number": _next_invoice_number(store),
        "patient_id": data.patient_id,
        "appointment_id": data.appointment_id,
        "invoice_date": today,
        "due_date": due_date,
        "subtotal": subtotal,
        "tax_amount": tax_amount,
        "total_amount": total_amount,
        "status": "pending",
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store["invoices"][record_id] = record

    return _build_invoice_response(store, record), None


def get_invoice(store: dict[str, Any], invoice_id: str) -> Optional[dict]:
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return None
    return _build_invoice_response(store, invoice)


def get_invoices(
    store: dict[str, Any],
    patient_id: Optional[str] = None,
    status: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort_by: str = "invoice_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [_build_invoice_response(store, inv) for inv in store["invoices"].values()]

    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    if date_from:
        items = [i for i in items if i.get("invoice_date") and i["invoice_date"] >= date_from]

    if date_to:
        items = [i for i in items if i.get("invoice_date") and i["invoice_date"] <= date_to]

    reverse = order == "desc"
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


def update_invoice(store: dict[str, Any], invoice_id: str, data: InvoiceUpdate) -> Optional[dict]:
    record = store["invoices"].get(invoice_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    if "line_items" in update_data:
        # Delete old line items
        to_delete = [li_id for li_id, li in store["invoice_line_items"].items() if li.get("invoice_id") == invoice_id]
        for li_id in to_delete:
            del store["invoice_line_items"][li_id]

        # Create new line items
        now = datetime.utcnow()
        line_items = []
        for li_data in data.line_items:
            li_id = str(uuid.uuid4())
            li_total = li_data.quantity * li_data.unit_price
            line_item = {
                "id": li_id,
                "invoice_id": invoice_id,
                **li_data.model_dump(),
                "total": li_total,
                "created_at": now,
            }
            store["invoice_line_items"][li_id] = line_item
            line_items.append(line_item)

        subtotal, tax_amount, total_amount = _calculate_invoice_totals(line_items)
        record["subtotal"] = subtotal
        record["tax_amount"] = tax_amount
        record["total_amount"] = total_amount
        del update_data["line_items"]

    for field, value in update_data.items():
        if field not in ["invoice_number", "invoice_date", "patient_id"]:
            record[field] = value

    record["updated_at"] = datetime.utcnow()
    return _build_invoice_response(store, record)


def delete_invoice(store: dict[str, Any], invoice_id: str) -> Tuple[bool, Optional[str]]:
    if invoice_id not in store["invoices"]:
        return False, "not_found"

    # Check for payments
    payments = _get_invoice_payments(store, invoice_id)
    if payments:
        return False, "Cannot delete invoice with existing payments"

    # Delete line items
    to_delete = [li_id for li_id, li in store["invoice_line_items"].items() if li.get("invoice_id") == invoice_id]
    for li_id in to_delete:
        del store["invoice_line_items"][li_id]

    del store["invoices"][invoice_id]
    return True, None


# Payment Functions
def record_payment(store: dict[str, Any], invoice_id: str, data: PaymentCreate) -> Tuple[Optional[dict], Optional[str]]:
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return None, "invoice_not_found"

    payments = _get_invoice_payments(store, invoice_id)
    amount_paid = sum(p["amount"] for p in payments)
    balance_due = invoice["total_amount"] - amount_paid

    if data.amount > balance_due:
        return None, f"Payment amount exceeds balance due ({balance_due})"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    record = {
        "id": record_id,
        "invoice_id": invoice_id,
        **data.model_dump(),
        "payment_date": now,
        "created_at": now,
    }
    store["payments"][record_id] = record

    # Update invoice status
    new_amount_paid = amount_paid + data.amount
    new_balance_due = invoice["total_amount"] - new_amount_paid

    if new_balance_due <= 0:
        invoice["status"] = "paid"
    elif new_amount_paid > 0:
        invoice["status"] = "partially_paid"

    invoice["updated_at"] = now

    return record, None


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    patients = list(store["patients"].values())
    appointments = list(store["appointments"].values())
    invoices = list(store["invoices"].values())

    today = date.today()
    now = datetime.utcnow()

    # Patient stats
    total_patients = len(patients)
    active_patients = sum(1 for p in patients if p.get("status") == "active")

    # Appointment stats
    todays_appointments = sum(
        1 for a in appointments
        if a.get("scheduled_time") and a["scheduled_time"].date() == today
    )
    pending_appointments = sum(1 for a in appointments if a.get("status") == "scheduled")

    # Financial stats
    total_revenue = 0.0
    outstanding_balance = 0.0
    overdue_invoices = 0

    for inv in invoices:
        payments = _get_invoice_payments(store, inv["id"])
        amount_paid = sum(p["amount"] for p in payments)
        balance_due = inv["total_amount"] - amount_paid

        total_revenue += amount_paid

        if inv.get("status") not in ["cancelled", "paid"]:
            outstanding_balance += balance_due

        if inv.get("status") in ["pending", "partially_paid"] and inv.get("due_date") and inv["due_date"] < today:
            overdue_invoices += 1

    # Recent patients (last 5)
    sorted_patients = sorted(patients, key=lambda p: p.get("created_at") or datetime.min, reverse=True)
    recent_patients = sorted_patients[:5]

    # Upcoming appointments (next 5 scheduled)
    upcoming = [
        a for a in appointments
        if a.get("status") == "scheduled" and a.get("scheduled_time") and a["scheduled_time"] > now
    ]
    upcoming.sort(key=lambda a: a["scheduled_time"])
    upcoming_appointments = upcoming[:5]

    # Populate patient info for appointments
    for appt in upcoming_appointments:
        patient_name, patient_mrn = _get_patient_info(store, appt["patient_id"])
        appt["patient_name"] = patient_name
        appt["patient_mrn"] = patient_mrn

    return {
        "total_patients": total_patients,
        "active_patients": active_patients,
        "todays_appointments": todays_appointments,
        "pending_appointments": pending_appointments,
        "total_revenue": total_revenue,
        "outstanding_balance": outstanding_balance,
        "overdue_invoices": overdue_invoices,
        "recent_patients": recent_patients,
        "upcoming_appointments": upcoming_appointments,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()

    if store["patients"]:
        return

    # Create patients
    patient1 = create_patient(store, PatientCreate(
        first_name="John",
        last_name="Smith",
        date_of_birth=date(1985, 3, 15),
        gender="male",
        email="john.smith@email.com",
        phone="555-0101",
        address="123 Main St, Boston, MA 02101",
        emergency_contact_name="Jane Smith",
        emergency_contact_phone="555-0102",
        insurance_provider="Blue Cross",
        insurance_policy_number="BC12345678",
        allergies="Penicillin",
        notes="Regular checkup patient"
    ))

    patient2 = create_patient(store, PatientCreate(
        first_name="Sarah",
        last_name="Johnson",
        date_of_birth=date(1990, 7, 22),
        gender="female",
        email="sarah.j@email.com",
        phone="555-0201",
        address="456 Oak Ave, Cambridge, MA 02139",
        insurance_provider="Aetna",
        insurance_policy_number="AE98765432"
    ))

    patient3 = create_patient(store, PatientCreate(
        first_name="Michael",
        last_name="Williams",
        date_of_birth=date(1978, 11, 8),
        gender="male",
        phone="555-0301",
        address="789 Pine Rd, Somerville, MA 02144",
        allergies="Latex, Ibuprofen"
    ))

    patient4 = create_patient(store, PatientCreate(
        first_name="Emily",
        last_name="Brown",
        date_of_birth=date(1995, 1, 30),
        gender="female",
        email="emily.brown@email.com",
        phone="555-0401",
        insurance_provider="United Healthcare",
        insurance_policy_number="UH55667788"
    ))

    # Create appointments
    tomorrow = datetime.utcnow() + timedelta(days=1)
    next_week = datetime.utcnow() + timedelta(days=7)

    create_appointment(store, AppointmentCreate(
        patient_id=patient1["id"],
        appointment_type="consultation",
        scheduled_time=tomorrow.replace(hour=9, minute=0, second=0, microsecond=0),
        duration_minutes=30,
        reason="Annual physical examination",
        department="General Medicine",
        provider_name="Dr. Robert Chen"
    ))

    create_appointment(store, AppointmentCreate(
        patient_id=patient2["id"],
        appointment_type="follow_up",
        scheduled_time=tomorrow.replace(hour=10, minute=30, second=0, microsecond=0),
        duration_minutes=20,
        reason="Follow-up on blood work results",
        department="Internal Medicine",
        provider_name="Dr. Lisa Park"
    ))

    create_appointment(store, AppointmentCreate(
        patient_id=patient3["id"],
        appointment_type="procedure",
        scheduled_time=next_week.replace(hour=14, minute=0, second=0, microsecond=0),
        duration_minutes=60,
        reason="Minor surgery - mole removal",
        department="Dermatology",
        provider_name="Dr. James Wilson"
    ))

    create_appointment(store, AppointmentCreate(
        patient_id=patient4["id"],
        appointment_type="telehealth",
        scheduled_time=tomorrow.replace(hour=15, minute=0, second=0, microsecond=0),
        duration_minutes=15,
        reason="Prescription refill consultation",
        department="Family Medicine",
        provider_name="Dr. Maria Garcia"
    ))

    # Create invoices
    invoice1, _ = create_invoice(store, InvoiceCreate(
        patient_id=patient1["id"],
        line_items=[
            {"description": "Office Visit - Level 3", "cpt_code": "99213", "quantity": 1, "unit_price": 150.00},
            {"description": "Blood Panel", "cpt_code": "80053", "quantity": 1, "unit_price": 85.00}
        ],
        notes="Annual checkup billing"
    ))

    invoice2, _ = create_invoice(store, InvoiceCreate(
        patient_id=patient2["id"],
        line_items=[
            {"description": "Office Visit - Level 2", "cpt_code": "99212", "quantity": 1, "unit_price": 100.00}
        ]
    ))

    invoice3, _ = create_invoice(store, InvoiceCreate(
        patient_id=patient3["id"],
        due_date=date.today() - timedelta(days=10),
        line_items=[
            {"description": "Surgical Consultation", "cpt_code": "99243", "quantity": 1, "unit_price": 250.00},
            {"description": "Pre-op Lab Work", "cpt_code": "80048", "quantity": 1, "unit_price": 120.00}
        ]
    ))

    # Record a payment for invoice1
    record_payment(store, invoice1["id"], PaymentCreate(
        amount=100.00,
        payment_method="credit_card",
        reference_number="TXN-001234"
    ))