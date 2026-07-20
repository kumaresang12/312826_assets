import uuid
from datetime import datetime, date, timedelta
from decimal import Decimal
from typing import Any, Optional
from fastapi import HTTPException

from src.schemas import (
    CreatePatientRequest, UpdatePatientRequest,
    CreateAppointmentRequest, UpdateAppointmentRequest, 
    CreateInvoiceRequest, UpdateInvoiceRequest,
    CreateMedicationRequest, UpdateMedicationRequest
)
from src.database import get_store

# Collection names
PATIENTS_COLLECTION = "patients"
APPOINTMENTS_COLLECTION = "appointments"
INVOICES_COLLECTION = "invoices"
MEDICATIONS_COLLECTION = "medications"

def _next_patient_number(store: dict[str, Any]) -> str:
    """Generate next patient number in format P-001, P-002, etc."""
    count = len(store[PATIENTS_COLLECTION])
    return f"P-{count + 1:03d}"

def _next_invoice_number(store: dict[str, Any]) -> str:
    """Generate next invoice number in format INV-001, INV-002, etc."""
    count = len(store[INVOICES_COLLECTION])
    return f"INV-{count + 1:03d}"

def _get_patient_name(store: dict[str, Any], patient_id: str) -> str:
    """Get patient full name for display."""
    patient = store[PATIENTS_COLLECTION].get(patient_id)
    if not patient:
        return "Unknown Patient"
    return f"{patient['first_name']} {patient['last_name']}"

def _compute_is_low_stock(stock_quantity: int, min_stock_level: int) -> bool:
    """Compute if medication is low stock."""
    return stock_quantity <= min_stock_level

def _compute_is_overdue(due_date: date, status: str) -> bool:
    """Compute if invoice is overdue."""
    return due_date < date.today() and status != "paid"

# Patient CRUD operations
def create_patient(store: dict[str, Any], data: CreatePatientRequest) -> dict:
    """Create a new patient."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "patient_number": _next_patient_number(store),
        "status": "active",  # default status
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[PATIENTS_COLLECTION][record_id] = record
    return record

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    """Get a patient by ID."""
    return store[PATIENTS_COLLECTION].get(patient_id)

def get_patients(store: dict[str, Any], search: str = None, status: str = None,
                sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    """Get all patients with filtering and pagination."""
    items = list(store[PATIENTS_COLLECTION].values())
    
    # Search by name or phone
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower() or
               search_lower in i.get("last_name", "").lower() or
               search_lower in i.get("phone", "").lower()
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    sort_key = sort_by if sort_by in ["first_name", "last_name", "created_at"] else "created_at"
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_count": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_patient(store: dict[str, Any], patient_id: str, data: UpdatePatientRequest) -> Optional[dict]:
    """Update a patient."""
    record = store[PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    """Delete a patient (soft delete by setting status to inactive)."""
    record = store[PATIENTS_COLLECTION].get(patient_id)
    if not record:
        return False
    
    # Check if patient has active appointments
    active_appointments = [
        appt for appt in store[APPOINTMENTS_COLLECTION].values()
        if appt.get("patient_id") == patient_id and appt.get("status") in ["scheduled"]
    ]
    
    if active_appointments:
        # Soft delete: set status to inactive
        record["status"] = "inactive"
        record["updated_at"] = datetime.utcnow()
    else:
        # Hard delete if no active appointments
        del store[PATIENTS_COLLECTION][patient_id]
    
    return True

# Appointment CRUD operations
def create_appointment(store: dict[str, Any], data: CreateAppointmentRequest) -> dict:
    """Create a new appointment."""
    # Validate patient exists
    if data.patient_id not in store[PATIENTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Validate appointment is not in the past
    if data.appointment_date.date() < date.today():
        raise HTTPException(status_code=422, detail="Appointment cannot be scheduled in the past")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "status": "scheduled",  # default status
        "patient_name": _get_patient_name(store, data.patient_id),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[APPOINTMENTS_COLLECTION][record_id] = record
    return record

def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    """Get an appointment by ID."""
    appointment = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if appointment:
        # Ensure patient_name is up to date
        appointment["patient_name"] = _get_patient_name(store, appointment["patient_id"])
    return appointment

def get_appointments(store: dict[str, Any], patient_id: str = None, status: str = None,
                    date_from: str = None, date_to: str = None,
                    sort_by: str = "appointment_date", order: str = "desc",
                    page: int = 1, page_size: int = 20) -> dict:
    """Get all appointments with filtering and pagination."""
    items = list(store[APPOINTMENTS_COLLECTION].values())
    
    # Update patient names
    for item in items:
        item["patient_name"] = _get_patient_name(store, item["patient_id"])
    
    # Filter by patient_id
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by date range
    if date_from:
        try:
            from_date = datetime.fromisoformat(date_from.replace('Z', '+00:00')).date()
            items = [i for i in items if datetime.fromisoformat(i["appointment_date"].replace('Z', '+00:00')).date() >= from_date]
        except (ValueError, AttributeError):
            pass
    
    if date_to:
        try:
            to_date = datetime.fromisoformat(date_to.replace('Z', '+00:00')).date()
            items = [i for i in items if datetime.fromisoformat(i["appointment_date"].replace('Z', '+00:00')).date() <= to_date]
        except (ValueError, AttributeError):
            pass
    
    # Sort
    reverse = (order == "desc")
    sort_key = sort_by if sort_by in ["appointment_date", "created_at"] else "appointment_date"
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_count": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_appointment(store: dict[str, Any], appointment_id: str, data: UpdateAppointmentRequest) -> Optional[dict]:
    """Update an appointment."""
    record = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not record:
        return None
    
    # Validate appointment date if being updated
    update_data = data.model_dump(exclude_unset=True)
    if "appointment_date" in update_data:
        if update_data["appointment_date"].date() < date.today():
            raise HTTPException(status_code=422, detail="Appointment cannot be scheduled in the past")
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    return record

def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    """Delete an appointment."""
    if appointment_id not in store[APPOINTMENTS_COLLECTION]:
        return False
    del store[APPOINTMENTS_COLLECTION][appointment_id]
    return True

# Invoice CRUD operations
def create_invoice(store: dict[str, Any], data: CreateInvoiceRequest) -> dict:
    """Create a new invoice."""
    # Validate patient exists
    if data.patient_id not in store[PATIENTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    
    total_amount = data.subtotal + data.tax_amount
    patient_balance = total_amount - (data.insurance_coverage or 0)
    
    record = {
        "id": record_id,
        "invoice_number": _next_invoice_number(store),
        "issue_date": today,
        "status": "draft",  # default status
        "total_amount": total_amount,
        "patient_balance": patient_balance,
        "patient_name": _get_patient_name(store, data.patient_id),
        "is_overdue": _compute_is_overdue(data.due_date, "draft"),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[INVOICES_COLLECTION][record_id] = record
    return record

def get_invoice(store: dict[str, Any], invoice_id: str) -> Optional[dict]:
    """Get an invoice by ID."""
    invoice = store[INVOICES_COLLECTION].get(invoice_id)
    if invoice:
        # Update computed fields
        invoice["patient_name"] = _get_patient_name(store, invoice["patient_id"])
        invoice["is_overdue"] = _compute_is_overdue(
            date.fromisoformat(invoice["due_date"]) if isinstance(invoice["due_date"], str) else invoice["due_date"],
            invoice["status"]
        )
    return invoice

def get_invoices(store: dict[str, Any], patient_id: str = None, status: str = None,
                sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    """Get all invoices with filtering and pagination."""
    items = list(store[INVOICES_COLLECTION].values())
    
    # Update computed fields
    for item in items:
        item["patient_name"] = _get_patient_name(store, item["patient_id"])
        item["is_overdue"] = _compute_is_overdue(
            date.fromisoformat(item["due_date"]) if isinstance(item["due_date"], str) else item["due_date"],
            item["status"]
        )
    
    # Filter by patient_id
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    sort_key = sort_by if sort_by in ["invoice_number", "due_date", "total_amount"] else "created_at"
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_count": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_invoice(store: dict[str, Any], invoice_id: str, data: UpdateInvoiceRequest) -> Optional[dict]:
    """Update an invoice."""
    record = store[INVOICES_COLLECTION].get(invoice_id)
    if not record:
        return None
    
    # Validate status transitions
    current_status = record.get("status")
    update_data = data.model_dump(exclude_unset=True)
    
    if "status" in update_data:
        new_status = update_data["status"]
        # Paid invoices cannot be modified except status changes to cancelled
        if current_status == "paid" and new_status != "cancelled":
            raise HTTPException(status_code=422, detail="Paid invoices cannot be modified")
    
    # If paid status, prevent other modifications
    if current_status == "paid" and any(k != "status" for k in update_data.keys()):
        raise HTTPException(status_code=422, detail="Paid invoices cannot be modified")
    
    for field, value in update_data.items():
        record[field] = value
    
    # Recompute totals if amounts changed
    if any(k in update_data for k in ["subtotal", "tax_amount", "insurance_coverage"]):
        record["total_amount"] = record["subtotal"] + record["tax_amount"]
        record["patient_balance"] = record["total_amount"] - record.get("insurance_coverage", 0)
    
    record["updated_at"] = datetime.utcnow()
    record["patient_name"] = _get_patient_name(store, record["patient_id"])
    record["is_overdue"] = _compute_is_overdue(
        date.fromisoformat(record["due_date"]) if isinstance(record["due_date"], str) else record["due_date"],
        record["status"]
    )
    
    return record

# Medication CRUD operations
def create_medication(store: dict[str, Any], data: CreateMedicationRequest) -> dict:
    """Create a new medication."""
    # Check for duplicate name
    existing_names = {med.get("name", "").lower() for med in store[MEDICATIONS_COLLECTION].values()}
    if data.name.lower() in existing_names:
        raise HTTPException(status_code=422, detail="Medication name already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "is_low_stock": _compute_is_low_stock(data.stock_quantity, data.min_stock_level),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[MEDICATIONS_COLLECTION][record_id] = record
    return record

def get_medication(store: dict[str, Any], medication_id: str) -> Optional[dict]:
    """Get a medication by ID."""
    medication = store[MEDICATIONS_COLLECTION].get(medication_id)
    if medication:
        # Update computed field
        medication["is_low_stock"] = _compute_is_low_stock(
            medication["stock_quantity"], 
            medication["min_stock_level"]
        )
    return medication

def get_medications(store: dict[str, Any], search: str = None, category: str = None,
                   low_stock: bool = None, sort_by: str = "name", order: str = "asc",
                   page: int = 1, page_size: int = 20) -> dict:
    """Get all medications with filtering and pagination."""
    items = list(store[MEDICATIONS_COLLECTION].values())
    
    # Update computed fields
    for item in items:
        item["is_low_stock"] = _compute_is_low_stock(
            item["stock_quantity"], 
            item["min_stock_level"]
        )
    
    # Search by name or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower() or
               search_lower in i.get("description", "").lower()
        ]
    
    # Filter by category
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Filter by low stock
    if low_stock is not None:
        items = [i for i in items if i.get("is_low_stock") == low_stock]
    
    # Sort
    reverse = (order == "desc")
    sort_key = sort_by if sort_by in ["name", "stock_quantity", "unit_price"] else "name"
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_count": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_medication(store: dict[str, Any], medication_id: str, data: UpdateMedicationRequest) -> Optional[dict]:
    """Update a medication."""
    record = store[MEDICATIONS_COLLECTION].get(medication_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if name is being updated
    if "name" in update_data:
        existing_names = {
            med.get("name", "").lower() 
            for med_id, med in store[MEDICATIONS_COLLECTION].items()
            if med_id != medication_id
        }
        if update_data["name"].lower() in existing_names:
            raise HTTPException(status_code=422, detail="Medication name already exists")
    
    for field, value in update_data.items():
        record[field] = value
    
    # Recompute low stock flag if stock levels changed
    if any(k in update_data for k in ["stock_quantity", "min_stock_level"]):
        record["is_low_stock"] = _compute_is_low_stock(
            record["stock_quantity"], 
            record["min_stock_level"]
        )
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_medication(store: dict[str, Any], medication_id: str) -> bool:
    """Delete a medication."""
    if medication_id not in store[MEDICATIONS_COLLECTION]:
        return False
    del store[MEDICATIONS_COLLECTION][medication_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed patients
    if not store[PATIENTS_COLLECTION]:
        patients_data = [
            CreatePatientRequest(
                first_name="John",
                last_name="Smith",
                date_of_birth=date(1980, 5, 15),
                gender="male",
                phone="555-0101",
                email="john.smith@email.com",
                address="123 Main St, Anytown, ST 12345",
                emergency_contact="Jane Smith - 555-0102",
                insurance_number="INS123456"
            ),
            CreatePatientRequest(
                first_name="Sarah",
                last_name="Johnson",
                date_of_birth=date(1992, 8, 22),
                gender="female", 
                phone="555-0201",
                email="sarah.johnson@email.com",
                address="456 Oak Ave, Somewhere, ST 67890",
                emergency_contact="Mike Johnson - 555-0202",
                insurance_number="INS789012"
            ),
            CreatePatientRequest(
                first_name="Robert",
                last_name="Williams",
                date_of_birth=date(1975, 12, 3),
                gender="male",
                phone="555-0301",
                email="robert.williams@email.com",
                address="789 Pine Rd, Elsewhere, ST 11111",
                emergency_contact="Linda Williams - 555-0302"
            ),
            CreatePatientRequest(
                first_name="Maria",
                last_name="Garcia",
                date_of_birth=date(1988, 3, 18),
                gender="female",
                phone="555-0401",
                email="maria.garcia@email.com",
                address="321 Elm St, Nowhere, ST 22222",
                emergency_contact="Carlos Garcia - 555-0402",
                insurance_number="INS345678"
            )
        ]
        
        created_patients = []
        for patient_data in patients_data:
            created_patients.append(create_patient(store, patient_data))
    
    # Seed appointments
    if not store[APPOINTMENTS_COLLECTION]:
        patient_ids = list(store[PATIENTS_COLLECTION].keys())
        appointments_data = [
            CreateAppointmentRequest(
                patient_id=patient_ids[0],
                appointment_date=datetime.now() + timedelta(days=7, hours=10),
                duration_minutes=30,
                purpose="Annual checkup",
                doctor_name="Dr. Anderson",
                notes="Routine annual physical examination"
            ),
            CreateAppointmentRequest(
                patient_id=patient_ids[1],
                appointment_date=datetime.now() + timedelta(days=3, hours=14),
                duration_minutes=45,
                purpose="Follow-up consultation",
                doctor_name="Dr. Martinez",
                notes="Follow-up for blood pressure medication"
            ),
            CreateAppointmentRequest(
                patient_id=patient_ids[2],
                appointment_date=datetime.now() + timedelta(days=14, hours=9),
                duration_minutes=60,
                purpose="Specialist referral",
                doctor_name="Dr. Thompson",
                notes="Cardiology consultation referral"
            )
        ]
        
        for appointment_data in appointments_data:
            create_appointment(store, appointment_data)
    
    # Seed invoices
    if not store[INVOICES_COLLECTION]:
        patient_ids = list(store[PATIENTS_COLLECTION].keys())
        invoices_data = [
            CreateInvoiceRequest(
                patient_id=patient_ids[0],
                due_date=date.today() + timedelta(days=30),
                description="Annual physical examination and lab work",
                subtotal=Decimal("250.00"),
                tax_amount=Decimal("20.00"),
                insurance_coverage=Decimal("200.00")
            ),
            CreateInvoiceRequest(
                patient_id=patient_ids[1],
                due_date=date.today() + timedelta(days=15),
                description="Consultation and blood pressure monitoring",
                subtotal=Decimal("150.00"),
                tax_amount=Decimal("12.00"),
                insurance_coverage=Decimal("120.00")
            ),
            CreateInvoiceRequest(
                patient_id=patient_ids[2],
                due_date=date.today() + timedelta(days=45),
                description="Cardiology specialist consultation",
                subtotal=Decimal("400.00"),
                tax_amount=Decimal("32.00"),
                insurance_coverage=Decimal("350.00")
            )
        ]
        
        for invoice_data in invoices_data:
            create_invoice(store, invoice_data)
    
    # Seed medications
    if not store[MEDICATIONS_COLLECTION]:
        medications_data = [
            CreateMedicationRequest(
                name="Amoxicillin 500mg",
                description="Antibiotic for treating bacterial infections",
                category="antibiotics",
                unit_price=Decimal("12.50"),
                stock_quantity=150,
                min_stock_level=20,
                expiry_date=date.today() + timedelta(days=730),
                manufacturer="PharmaCorp Inc."
            ),
            CreateMedicationRequest(
                name="Ibuprofen 200mg",
                description="Pain reliever and anti-inflammatory medication",
                category="analgesics",
                unit_price=Decimal("8.25"),
                stock_quantity=75,
                min_stock_level=50,
                expiry_date=date.today() + timedelta(days=365),
                manufacturer="MedSupply Ltd."
            ),
            CreateMedicationRequest(
                name="Lisinopril 10mg",
                description="ACE inhibitor for blood pressure control",
                category="cardiovascular",
                unit_price=Decimal("15.00"),
                stock_quantity=200,
                min_stock_level=30,
                expiry_date=date.today() + timedelta(days=900),
                manufacturer="CardioMeds LLC"
            ),
            CreateMedicationRequest(
                name="Metformin 500mg",
                description="Diabetes medication for blood sugar control",
                category="diabetes",
                unit_price=Decimal("18.75"),
                stock_quantity=10,
                min_stock_level=25,
                expiry_date=date.today() + timedelta(days=545),
                manufacturer="DiabetesCare Corp"
            ),
            CreateMedicationRequest(
                name="Vitamin D3 1000IU",
                description="Vitamin D supplement for bone health",
                category="other",
                unit_price=Decimal("6.99"),
                stock_quantity=300,
                min_stock_level=40,
                expiry_date=date.today() + timedelta(days=1095),
                manufacturer="Wellness Vitamins"
            )
        ]
        
        for medication_data in medications_data:
            create_medication(store, medication_data)