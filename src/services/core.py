import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union
from src.schemas import (
    PatientCreate, PatientUpdate,
    ProviderCreate, ProviderUpdate,
    AppointmentCreate, AppointmentUpdate, AppointmentStatusUpdate,
    MedicalRecordCreate, MedicalRecordUpdate,
    InvoiceCreate, InvoiceUpdate, PaymentCreate
)


def _next_mrn(store: dict[str, Any]) -> str:
    count = len(store["patients"])
    return f"MRN-{count + 1:06d}"


def _next_invoice_number(store: dict[str, Any]) -> str:
    count = len(store["invoices"])
    return f"INV-{count + 1:06d}"


def _get_patient_name(store: dict[str, Any], patient_id: str) -> Optional[str]:
    patient = store["patients"].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}"
    return None


def _get_provider_name(store: dict[str, Any], provider_id: str) -> Optional[str]:
    provider = store["providers"].get(provider_id)
    if provider:
        return f"{provider['first_name']} {provider['last_name']}"
    return None


# Patient functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "mrn": _next_mrn(store),
        **data.model_dump(),
        "insurance_status": "pending",
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["patients"][record_id] = record
    return record


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store["patients"].get(patient_id)


def get_patients(store: dict[str, Any], search: str = None, status: str = None,
                 insurance_status: str = None, sort_by: str = "last_name",
                 order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["patients"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("mrn", "")).lower() or
            search_lower in str(i.get("phone", "")).lower()
        )]

    if status:
        items = [i for i in items if i.get("status") == status]

    if insurance_status:
        items = [i for i in items if i.get("insurance_status") == insurance_status]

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


def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    if patient_id not in store["patients"]:
        return False
    store["patients"][patient_id]["status"] = "inactive"
    store["patients"][patient_id]["updated_at"] = datetime.utcnow()
    return True


# Provider functions
def create_provider(store: dict[str, Any], data: ProviderCreate) -> Optional[dict]:
    for provider in store["providers"].values():
        if provider.get("npi") == data.npi:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["providers"][record_id] = record
    return record


def get_provider(store: dict[str, Any], provider_id: str) -> Optional[dict]:
    return store["providers"].get(provider_id)


def get_providers(store: dict[str, Any], search: str = None, specialty: str = None,
                  status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["providers"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("npi", "")).lower()
        )]

    if specialty:
        items = [i for i in items if i.get("specialty") == specialty]

    if status:
        items = [i for i in items if i.get("status") == status]

    items.sort(key=lambda i: i.get("last_name") or "")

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


def update_provider(store: dict[str, Any], provider_id: str, data: ProviderUpdate) -> Optional[dict]:
    record = store["providers"].get(provider_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "npi":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_provider(store: dict[str, Any], provider_id: str) -> bool:
    if provider_id not in store["providers"]:
        return False
    store["providers"][provider_id]["status"] = "inactive"
    store["providers"][provider_id]["updated_at"] = datetime.utcnow()
    return True


# Appointment functions
def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> Union[dict, str]:
    if data.patient_id not in store["patients"]:
        return "Patient not found"
    if data.provider_id not in store["providers"]:
        return "Provider not found"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    patient_name = _get_patient_name(store, data.patient_id)
    provider_name = _get_provider_name(store, data.provider_id)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "patient_name": patient_name,
        "provider_name": provider_name,
        "status": "scheduled",
        "cancellation_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store["appointments"][record_id] = record
    return record


def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    record = store["appointments"].get(appointment_id)
    if record:
        record["patient_name"] = _get_patient_name(store, record["patient_id"])
        record["provider_name"] = _get_provider_name(store, record["provider_id"])
    return record


def get_appointments(store: dict[str, Any], patient_id: str = None, provider_id: str = None,
                     status: str = None, appointment_type: str = None,
                     date_from: str = None, date_to: str = None,
                     sort_by: str = "scheduled_at", order: str = "asc",
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store["appointments"].values())

    for item in items:
        item["patient_name"] = _get_patient_name(store, item["patient_id"])
        item["provider_name"] = _get_provider_name(store, item["provider_id"])

    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]

    if provider_id:
        items = [i for i in items if i.get("provider_id") == provider_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    if appointment_type:
        items = [i for i in items if i.get("appointment_type") == appointment_type]

    if date_from:
        try:
            from_date = datetime.fromisoformat(date_from.replace("Z", "+00:00"))
            items = [i for i in items if i.get("scheduled_at") and i["scheduled_at"] >= from_date]
        except ValueError:
            pass

    if date_to:
        try:
            to_date = datetime.fromisoformat(date_to.replace("Z", "+00:00"))
            to_date = to_date.replace(hour=23, minute=59, second=59)
            items = [i for i in items if i.get("scheduled_at") and i["scheduled_at"] <= to_date]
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


def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Union[dict, str, None]:
    record = store["appointments"].get(appointment_id)
    if not record:
        return None
    
    if record.get("status") in ["completed", "cancelled"]:
        return "Cannot update completed or cancelled appointment"

    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["patient_id", "provider_id"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    if appointment_id not in store["appointments"]:
        return False
    store["appointments"][appointment_id]["status"] = "cancelled"
    store["appointments"][appointment_id]["updated_at"] = datetime.utcnow()
    return True


def update_appointment_status(store: dict[str, Any], appointment_id: str, data: AppointmentStatusUpdate) -> Union[dict, str, None]:
    record = store["appointments"].get(appointment_id)
    if not record:
        return None

    if data.status == "cancelled" and not data.cancellation_reason:
        pass

    record["status"] = data.status
    if data.cancellation_reason:
        record["cancellation_reason"] = data.cancellation_reason
    record["updated_at"] = datetime.utcnow()
    return record


# Medical Record functions
def create_medical_record(store: dict[str, Any], data: MedicalRecordCreate) -> Union[dict, str]:
    if data.patient_id not in store["patients"]:
        return "Patient not found"
    if data.provider_id not in store["providers"]:
        return "Provider not found"
    if data.appointment_id and data.appointment_id not in store["appointments"]:
        return "Appointment not found"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    patient_name = _get_patient_name(store, data.patient_id)
    provider_name = _get_provider_name(store, data.provider_id)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "patient_name": patient_name,
        "provider_name": provider_name,
        "created_at": now,
        "updated_at": now,
    }
    store["medical_records"][record_id] = record
    return record


def get_medical_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store["medical_records"].get(record_id)
    if record:
        record["patient_name"] = _get_patient_name(store, record["patient_id"])
        record["provider_name"] = _get_provider_name(store, record["provider_id"])
    return record


def get_medical_records(store: dict[str, Any], patient_id: str = None, provider_id: str = None,
                        record_type: str = None, date_from: str = None, date_to: str = None,
                        sort_by: str = "record_date", order: str = "desc",
                        page: int = 1, page_size: int = 20) -> dict:
    items = list(store["medical_records"].values())

    for item in items:
        item["patient_name"] = _get_patient_name(store, item["patient_id"])
        item["provider_name"] = _get_provider_name(store, item["provider_id"])

    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]

    if provider_id:
        items = [i for i in items if i.get("provider_id") == provider_id]

    if record_type:
        items = [i for i in items if i.get("record_type") == record_type]

    if date_from:
        try:
            from_date = date.fromisoformat(date_from)
            items = [i for i in items if i.get("record_date") and i["record_date"] >= from_date]
        except ValueError:
            pass

    if date_to:
        try:
            to_date = date.fromisoformat(date_to)
            items = [i for i in items if i.get("record_date") and i["record_date"] <= to_date]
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


def update_medical_record(store: dict[str, Any], record_id: str, data: MedicalRecordUpdate) -> Optional[dict]:
    record = store["medical_records"].get(record_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["patient_id", "provider_id", "record_type"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_medical_record(store: dict[str, Any], record_id: str) -> bool:
    if record_id not in store["medical_records"]:
        return False
    del store["medical_records"][record_id]
    return True


# Invoice functions
def create_invoice(store: dict[str, Any], data: InvoiceCreate) -> Union[dict, str]:
    if data.patient_id not in store["patients"]:
        return "Patient not found"
    if data.appointment_id and data.appointment_id not in store["appointments"]:
        return "Appointment not found"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    patient_name = _get_patient_name(store, data.patient_id)

    line_items = []
    subtotal = 0.0
    for item in data.line_items:
        total = item.quantity * item.unit_price
        line_items.append({
            "description": item.description,
            "cpt_code": item.cpt_code,
            "quantity": item.quantity,
            "unit_price": item.unit_price,
            "total": total
        })
        subtotal += total

    tax_amount = 0.0
    total_amount = subtotal + tax_amount

    record = {
        "id": record_id,
        "invoice_number": _next_invoice_number(store),
        "patient_id": data.patient_id,
        "patient_name": patient_name,
        "appointment_id": data.appointment_id,
        "invoice_date": data.invoice_date,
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
    record = store["invoices"].get(invoice_id)
    if record:
        record["patient_name"] = _get_patient_name(store, record["patient_id"])
    return record


def get_invoices(store: dict[str, Any], patient_id: str = None, status: str = None,
                 date_from: str = None, date_to: str = None,
                 sort_by: str = "invoice_date", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["invoices"].values())

    for item in items:
        item["patient_name"] = _get_patient_name(store, item["patient_id"])

    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]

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
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)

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


def update_invoice(store: dict[str, Any], invoice_id: str, data: InvoiceUpdate) -> Union[dict, str, None]:
    record = store["invoices"].get(invoice_id)
    if not record:
        return None
    
    if record.get("status") in ["paid", "cancelled"]:
        return "Cannot update paid or cancelled invoice"

    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_invoice(store: dict[str, Any], invoice_id: str) -> bool:
    if invoice_id not in store["invoices"]:
        return False
    store["invoices"][invoice_id]["status"] = "cancelled"
    store["invoices"][invoice_id]["updated_at"] = datetime.utcnow()
    return True


def record_payment(store: dict[str, Any], invoice_id: str, data: PaymentCreate) -> Union[dict, str, None]:
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return None
    
    if data.amount > invoice["balance_due"]:
        return "Payment amount exceeds balance due"

    payment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    payment = {
        "id": payment_id,
        "invoice_id": invoice_id,
        "amount": data.amount,
        "payment_method": data.payment_method,
        "reference_number": data.reference_number,
        "notes": data.notes,
        "created_at": now,
    }
    store["payments"][payment_id] = payment

    invoice["amount_paid"] += data.amount
    invoice["balance_due"] = invoice["total_amount"] - invoice["amount_paid"]
    invoice["updated_at"] = now

    if invoice["balance_due"] <= 0:
        invoice["status"] = "paid"
    elif invoice["amount_paid"] > 0:
        invoice["status"] = "partially_paid"

    return invoice


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    patients = list(store["patients"].values())
    providers = list(store["providers"].values())
    appointments = list(store["appointments"].values())
    invoices = list(store["invoices"].values())

    total_patients = len(patients)
    active_patients = sum(1 for p in patients if p.get("status") == "active")
    total_providers = len(providers)

    today = datetime.utcnow().date()
    week_start = today - timedelta(days=today.weekday())
    week_end = week_start + timedelta(days=6)

    appointments_today = 0
    appointments_this_week = 0
    for appt in appointments:
        scheduled_at = appt.get("scheduled_at")
        if scheduled_at:
            appt_date = scheduled_at.date() if isinstance(scheduled_at, datetime) else scheduled_at
            if appt_date == today:
                appointments_today += 1
            if week_start <= appt_date <= week_end:
                appointments_this_week += 1

    pending_invoices = sum(1 for inv in invoices if inv.get("status") == "pending")
    overdue_invoices = sum(1 for inv in invoices if inv.get("status") == "overdue" or (
        inv.get("status") in ["pending", "partially_paid"] and 
        inv.get("due_date") and inv["due_date"] < today
    ))

    month_start = today.replace(day=1)
    total_revenue_this_month = 0.0
    for payment in store["payments"].values():
        created_at = payment.get("created_at")
        if created_at:
            payment_date = created_at.date() if isinstance(created_at, datetime) else created_at
            if payment_date >= month_start:
                total_revenue_this_month += payment.get("amount", 0.0)

    return {
        "total_patients": total_patients,
        "active_patients": active_patients,
        "total_providers": total_providers,
        "appointments_today": appointments_today,
        "appointments_this_week": appointments_this_week,
        "pending_invoices": pending_invoices,
        "overdue_invoices": overdue_invoices,
        "total_revenue_this_month": total_revenue_this_month
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["patients"]:
        return

    today = date.today()
    now = datetime.utcnow()

    # Create patients
    patient1 = create_patient(store, PatientCreate(
        first_name="John",
        last_name="Smith",
        date_of_birth=date(1985, 3, 15),
        gender="male",
        email="john.smith@email.com",
        phone="555-123-4567",
        address_line1="123 Main Street",
        city="Springfield",
        state="IL",
        zip_code="62701",
        insurance_provider="Blue Cross Blue Shield",
        insurance_policy_number="BCBS-123456",
        emergency_contact_name="Jane Smith",
        emergency_contact_phone="555-987-6543"
    ))
    
    patient2 = create_patient(store, PatientCreate(
        first_name="Emily",
        last_name="Johnson",
        date_of_birth=date(1990, 7, 22),
        gender="female",
        email="emily.johnson@email.com",
        phone="555-234-5678",
        address_line1="456 Oak Avenue",
        city="Chicago",
        state="IL",
        zip_code="60601",
        insurance_provider="Aetna",
        insurance_policy_number="AET-789012",
        emergency_contact_name="Michael Johnson",
        emergency_contact_phone="555-876-5432"
    ))

    patient3 = create_patient(store, PatientCreate(
        first_name="Robert",
        last_name="Williams",
        date_of_birth=date(1978, 11, 8),
        gender="male",
        email="robert.williams@email.com",
        phone="555-345-6789",
        address_line1="789 Pine Road",
        city="Naperville",
        state="IL",
        zip_code="60540",
        insurance_provider="United Healthcare",
        insurance_policy_number="UHC-345678"
    ))

    # Create providers
    provider1 = create_provider(store, ProviderCreate(
        first_name="Sarah",
        last_name="Anderson",
        npi="1234567890",
        specialty="Family Medicine",
        email="dr.anderson@clinic.com",
        phone="555-456-7890",
        license_number="IL-12345",
        license_state="IL"
    ))

    provider2 = create_provider(store, ProviderCreate(
        first_name="Michael",
        last_name="Chen",
        npi="0987654321",
        specialty="Internal Medicine",
        email="dr.chen@clinic.com",
        phone="555-567-8901",
        license_number="IL-67890",
        license_state="IL"
    ))

    provider3 = create_provider(store, ProviderCreate(
        first_name="Lisa",
        last_name="Martinez",
        npi="1122334455",
        specialty="Pediatrics",
        email="dr.martinez@clinic.com",
        phone="555-678-9012",
        license_number="IL-11223",
        license_state="IL"
    ))

    # Create appointments
    appt1 = create_appointment(store, AppointmentCreate(
        patient_id=patient1["id"],
        provider_id=provider1["id"],
        scheduled_at=datetime(today.year, today.month, today.day, 9, 0),
        duration_minutes=30,
        appointment_type="in_person",
        reason="Annual physical examination",
        notes="Patient requested morning appointment"
    ))

    appt2 = create_appointment(store, AppointmentCreate(
        patient_id=patient2["id"],
        provider_id=provider2["id"],
        scheduled_at=datetime(today.year, today.month, today.day, 14, 30),
        duration_minutes=45,
        appointment_type="telehealth",
        reason="Follow-up on lab results"
    ))

    appt3 = create_appointment(store, AppointmentCreate(
        patient_id=patient3["id"],
        provider_id=provider1["id"],
        scheduled_at=datetime.now() + timedelta(days=3),
        duration_minutes=30,
        appointment_type="in_person",
        reason="Blood pressure monitoring"
    ))

    # Create medical records
    create_medical_record(store, MedicalRecordCreate(
        patient_id=patient1["id"],
        provider_id=provider1["id"],
        record_type="clinical_note",
        record_date=today - timedelta(days=30),
        title="Annual Physical Examination",
        content="Patient presents for routine annual physical. Vitals within normal limits. No acute concerns.",
        diagnosis_codes="Z00.00"
    ))

    create_medical_record(store, MedicalRecordCreate(
        patient_id=patient2["id"],
        provider_id=provider2["id"],
        record_type="lab_result",
        record_date=today - timedelta(days=7),
        title="Complete Blood Count Results",
        content="All values within normal range. WBC: 7.2, RBC: 4.8, Hemoglobin: 14.2"
    ))

    create_medical_record(store, MedicalRecordCreate(
        patient_id=patient1["id"],
        provider_id=provider1["id"],
        record_type="prescription",
        record_date=today - timedelta(days=14),
        title="Medication Prescription",
        content="Prescribed for hypertension management",
        medications="Lisinopril 10mg daily"
    ))

    # Create invoices
    inv1 = create_invoice(store, InvoiceCreate(
        patient_id=patient1["id"],
        invoice_date=today - timedelta(days=30),
        due_date=today,
        line_items=[
            {"description": "Office Visit - Established Patient", "cpt_code": "99213", "quantity": 1, "unit_price": 150.00},
            {"description": "Blood Draw", "cpt_code": "36415", "quantity": 1, "unit_price": 25.00}
        ],
        notes="Co-pay collected at visit"
    ))

    inv2 = create_invoice(store, InvoiceCreate(
        patient_id=patient2["id"],
        invoice_date=today - timedelta(days=7),
        due_date=today + timedelta(days=23),
        line_items=[
            {"description": "Telehealth Consultation", "cpt_code": "99441", "quantity": 1, "unit_price": 75.00},
            {"description": "Lab Work - CBC", "cpt_code": "85025", "quantity": 1, "unit_price": 45.00}
        ]
    ))

    inv3 = create_invoice(store, InvoiceCreate(
        patient_id=patient3["id"],
        invoice_date=today - timedelta(days=60),
        due_date=today - timedelta(days=30),
        line_items=[
            {"description": "Office Visit - New Patient", "cpt_code": "99203", "quantity": 1, "unit_price": 200.00}
        ]
    ))

    # Update invoice statuses and record payments
    store["invoices"][inv1["id"]]["status"] = "pending"
    store["invoices"][inv2["id"]]["status"] = "pending"
    store["invoices"][inv3["id"]]["status"] = "overdue"

    record_payment(store, inv1["id"], PaymentCreate(
        amount=50.00,
        payment_method="credit_card",
        reference_number="CC-12345"
    ))