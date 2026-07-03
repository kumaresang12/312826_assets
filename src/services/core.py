import uuid
from datetime import date, datetime, timedelta
from decimal import Decimal
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import PatientCreate, PatientUpdate, InvoiceCreate, InvoiceUpdate, ClaimCreate, ClaimUpdate
from src.database import get_store

_PATIENTS = "patients"
_INVOICES = "invoices" 
_CLAIMS = "claims"

# Patient Functions
def _next_patient_number(store: dict[str, Any]) -> str:
    count = len(store[_PATIENTS])
    return f"PAT-{count + 1:03d}"

def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    # Check SSN uniqueness
    for patient in store[_PATIENTS].values():
        if patient["ssn"] == data.ssn:
            raise HTTPException(status_code=422, detail="SSN already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "patient_number": _next_patient_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_PATIENTS][record_id] = record
    return record

def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store[_PATIENTS].get(patient_id)

def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store[_PATIENTS].get(patient_id)
    if not record:
        return None
    
    # Check SSN uniqueness if being updated
    if data.ssn:
        for pid, patient in store[_PATIENTS].items():
            if pid != patient_id and patient["ssn"] == data.ssn:
                raise HTTPException(status_code=422, detail="SSN already exists")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def get_patients(store: dict[str, Any], search: str = None, insurance_status: str = None,
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PATIENTS].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("first_name", "")).lower() or
               search_lower in str(i.get("last_name", "")).lower() or 
               search_lower in str(i.get("email", "")).lower()
        ]
    
    # Filter by insurance status
    if insurance_status:
        items = [i for i in items if i.get("insurance_status") == insurance_status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

# Invoice Functions
def _next_invoice_number(store: dict[str, Any]) -> str:
    count = len(store[_INVOICES])
    return f"INV-{count + 1:03d}"

def _calculate_invoice_status(invoice: dict) -> str:
    balance = invoice.get("balance", 0)
    if balance <= 0:
        return "paid"
    elif invoice.get("is_overdue", False):
        return "overdue"
    else:
        return invoice.get("status", "draft")

def create_invoice(store: dict[str, Any], data: InvoiceCreate) -> dict:
    # Validate patient exists
    if not store[_PATIENTS].get(data.patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    due_date = data.service_date + timedelta(days=30)
    
    record = {
        "id": record_id,
        "invoice_number": _next_invoice_number(store),
        **data.model_dump(),
        "paid_amount": Decimal("0.00"),
        "balance": data.amount,
        "status": "draft",
        "due_date": due_date,
        "is_overdue": False,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add patient name for display
    patient = store[_PATIENTS][data.patient_id]
    record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    
    store[_INVOICES][record_id] = record
    return record

def get_invoice(store: dict[str, Any], invoice_id: str) -> Optional[dict]:
    invoice = store[_INVOICES].get(invoice_id)
    if not invoice:
        return None
    
    # Update computed fields
    today = date.today()
    invoice["is_overdue"] = invoice["due_date"] < today and invoice["balance"] > 0
    invoice["status"] = _calculate_invoice_status(invoice)
    
    return invoice

def update_invoice(store: dict[str, Any], invoice_id: str, data: InvoiceUpdate) -> Optional[dict]:
    record = store[_INVOICES].get(invoice_id)
    if not record:
        return None
    
    # Validate patient exists if being updated
    if data.patient_id and not store[_PATIENTS].get(data.patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Recalculate balance if amount changed
    if "amount" in update_data:
        record["balance"] = record["amount"] - record.get("paid_amount", 0)
    
    # Update patient name if patient_id changed
    if "patient_id" in update_data:
        patient = store[_PATIENTS][record["patient_id"]]
        record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    
    # Update computed fields
    today = date.today()
    record["is_overdue"] = record["due_date"] < today and record["balance"] > 0
    record["status"] = _calculate_invoice_status(record)
    record["updated_at"] = datetime.utcnow()
    
    return record

def get_invoices(store: dict[str, Any], patient_id: str = None, status: str = None,
                 date_from: str = None, date_to: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_INVOICES].values())
    
    # Update computed fields for all invoices
    today = date.today()
    for item in items:
        item["is_overdue"] = item["due_date"] < today and item["balance"] > 0
        item["status"] = _calculate_invoice_status(item)
    
    # Filter by patient
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by date range
    if date_from:
        from_date = datetime.fromisoformat(date_from).date()
        items = [i for i in items if i.get("service_date") and i["service_date"] >= from_date]
    
    if date_to:
        to_date = datetime.fromisoformat(date_to).date()
        items = [i for i in items if i.get("service_date") and i["service_date"] <= to_date]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

# Claim Functions
def _next_claim_number(store: dict[str, Any]) -> str:
    count = len(store[_CLAIMS])
    return f"CLM-{count + 1:03d}"

def create_claim(store: dict[str, Any], data: ClaimCreate) -> dict:
    # Validate patient and invoice exist
    if not store[_PATIENTS].get(data.patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    if not store[_INVOICES].get(data.invoice_id):
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "claim_number": _next_claim_number(store),
        **data.model_dump(),
        "approved_amount": None,
        "status": "pending",
        "submitted_at": None,
        "processed_at": None,
        "denial_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add patient and invoice names for display
    patient = store[_PATIENTS][data.patient_id]
    record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    
    invoice = store[_INVOICES][data.invoice_id]
    record["invoice_number"] = invoice["invoice_number"]
    
    store[_CLAIMS][record_id] = record
    return record

def get_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    return store[_CLAIMS].get(claim_id)

def update_claim(store: dict[str, Any], claim_id: str, data: ClaimUpdate) -> Optional[dict]:
    record = store[_CLAIMS].get(claim_id)
    if not record:
        return None
    
    # Validate patient and invoice exist if being updated
    if data.patient_id and not store[_PATIENTS].get(data.patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    if data.invoice_id and not store[_INVOICES].get(data.invoice_id):
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Update patient name if patient_id changed
    if "patient_id" in update_data:
        patient = store[_PATIENTS][record["patient_id"]]
        record["patient_name"] = f"{patient['first_name']} {patient['last_name']}"
    
    # Update invoice number if invoice_id changed
    if "invoice_id" in update_data:
        invoice = store[_INVOICES][record["invoice_id"]]
        record["invoice_number"] = invoice["invoice_number"]
    
    record["updated_at"] = datetime.utcnow()
    return record

def submit_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    record = store[_CLAIMS].get(claim_id)
    if not record:
        return None
    
    if record["status"] != "pending":
        raise HTTPException(status_code=422, detail="Only pending claims can be submitted")
    
    record["status"] = "submitted"
    record["submitted_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    return record

def get_claims(store: dict[str, Any], patient_id: str = None, status: str = None, 
               payer_name: str = None, date_from: str = None, date_to: str = None,
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CLAIMS].values())
    
    # Filter by patient
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by payer name
    if payer_name:
        items = [i for i in items if payer_name.lower() in i.get("payer_name", "").lower()]
    
    # Filter by date range (using created_at)
    if date_from:
        from_date = datetime.fromisoformat(date_from + "T00:00:00")
        items = [i for i in items if i.get("created_at") and i["created_at"] >= from_date]
    
    if date_to:
        to_date = datetime.fromisoformat(date_to + "T23:59:59")
        items = [i for i in items if i.get("created_at") and i["created_at"] <= to_date]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

# Revenue Dashboard
def get_revenue_dashboard(store: dict[str, Any], period: str = "30d") -> dict:
    # Calculate date range based on period
    today = date.today()
    if period == "7d":
        start_date = today - timedelta(days=7)
    elif period == "30d":
        start_date = today - timedelta(days=30)
    elif period == "90d":
        start_date = today - timedelta(days=90)
    elif period == "1y":
        start_date = today - timedelta(days=365)
    else:
        start_date = today - timedelta(days=30)
    
    invoices = list(store[_INVOICES].values())
    claims = list(store[_CLAIMS].values())
    
    # Filter invoices by period
    period_invoices = [
        i for i in invoices 
        if i.get("created_at") and i["created_at"].date() >= start_date
    ]
    
    # Calculate metrics
    total_revenue = sum(Decimal(str(i.get("paid_amount", 0))) for i in period_invoices)
    outstanding_ar = sum(Decimal(str(i.get("balance", 0))) for i in invoices if i.get("balance", 0) > 0)
    
    # Days Sales Outstanding (simplified calculation)
    total_sales = sum(Decimal(str(i.get("amount", 0))) for i in period_invoices)
    days_sales_outstanding = Decimal("0.0") if total_sales == 0 else (outstanding_ar / total_sales) * 30
    
    # Claim submission rate
    total_claims = len([c for c in claims if c.get("created_at") and c["created_at"].date() >= start_date])
    submitted_claims = len([c for c in claims if c.get("status") in ["submitted", "approved", "denied"] and c.get("created_at") and c["created_at"].date() >= start_date])
    claim_submission_rate = Decimal("0.0") if total_claims == 0 else (Decimal(submitted_claims) / Decimal(total_claims)) * 100
    
    # Count metrics
    today = date.today()
    pending_invoices_count = len([i for i in invoices if i.get("status") == "draft"])
    overdue_invoices_count = len([i for i in invoices if i.get("due_date") and i["due_date"] < today and i.get("balance", 0) > 0])
    pending_claims_count = len([c for c in claims if c.get("status") == "pending"])
    denied_claims_count = len([c for c in claims if c.get("status") == "denied"])
    
    return {
        "total_revenue": total_revenue,
        "outstanding_ar": outstanding_ar,
        "days_sales_outstanding": days_sales_outstanding,
        "claim_submission_rate": claim_submission_rate,
        "pending_invoices_count": pending_invoices_count,
        "overdue_invoices_count": overdue_invoices_count,
        "pending_claims_count": pending_claims_count,
        "denied_claims_count": denied_claims_count
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_PATIENTS]:
        return  # Already seeded
    
    from src.schemas import PatientCreate, InvoiceCreate, ClaimCreate
    
    # Create sample patients
    patients_data = [
        PatientCreate(
            first_name="John",
            last_name="Smith", 
            date_of_birth=date(1975, 3, 15),
            ssn="123-45-6789",
            phone="(555) 123-4567",
            email="john.smith@email.com",
            address="123 Main St, Anytown, ST 12345",
            insurance_provider="Blue Cross Blue Shield",
            insurance_policy_number="BC123456789",
            insurance_status="active"
        ),
        PatientCreate(
            first_name="Sarah",
            last_name="Johnson",
            date_of_birth=date(1982, 7, 22),
            ssn="987-65-4321", 
            phone="(555) 987-6543",
            email="sarah.johnson@email.com",
            address="456 Oak Ave, Somewhere, ST 67890",
            insurance_provider="Aetna",
            insurance_policy_number="AET987654321",
            insurance_status="active"
        ),
        PatientCreate(
            first_name="Michael",
            last_name="Williams",
            date_of_birth=date(1965, 11, 8),
            ssn="456-78-9123",
            phone="(555) 456-7890",
            email="m.williams@email.com", 
            address="789 Pine St, Elsewhere, ST 54321",
            insurance_provider="Cigna",
            insurance_policy_number="CIG456789123",
            insurance_status="pending"
        )
    ]
    
    created_patients = []
    for patient_data in patients_data:
        patient = create_patient(store, patient_data)
        created_patients.append(patient)
    
    # Create sample invoices
    invoices_data = [
        InvoiceCreate(
            patient_id=created_patients[0]["id"],
            service_date=date.today() - timedelta(days=15),
            amount=Decimal("1250.00"),
            description="Annual physical examination and blood work",
            procedure_codes=["99213", "36415"],
            diagnosis_codes=["Z00.00"],
            notes="Routine annual checkup completed"
        ),
        InvoiceCreate(
            patient_id=created_patients[1]["id"],
            service_date=date.today() - timedelta(days=45),
            amount=Decimal("850.00"),
            description="X-ray imaging and consultation",
            procedure_codes=["73060", "99214"],
            diagnosis_codes=["M25.511"],
            notes="Follow-up for knee pain"
        ),
        InvoiceCreate(
            patient_id=created_patients[0]["id"],
            service_date=date.today() - timedelta(days=60),
            amount=Decimal("2100.00"),
            description="Minor surgical procedure",
            procedure_codes=["12001", "99213"],
            diagnosis_codes=["S61.001A"],
            notes="Laceration repair completed successfully"
        ),
        InvoiceCreate(
            patient_id=created_patients[2]["id"],
            service_date=date.today() - timedelta(days=35),
            amount=Decimal("450.00"),
            description="Specialist consultation",
            procedure_codes=["99243"],
            diagnosis_codes=["I10"],
            notes="Cardiology consultation for hypertension"
        )
    ]
    
    created_invoices = []
    for invoice_data in invoices_data:
        invoice = create_invoice(store, invoice_data)
        created_invoices.append(invoice)
    
    # Create sample claims
    claims_data = [
        ClaimCreate(
            patient_id=created_patients[0]["id"],
            invoice_id=created_invoices[0]["id"],
            payer_name="Blue Cross Blue Shield",
            claim_amount=Decimal("1250.00"),
            procedure_codes=["99213", "36415"],
            diagnosis_codes=["Z00.00"],
            notes="Annual physical - routine claim"
        ),
        ClaimCreate(
            patient_id=created_patients[1]["id"],
            invoice_id=created_invoices[1]["id"],
            payer_name="Aetna",
            claim_amount=Decimal("850.00"),
            procedure_codes=["73060", "99214"],
            diagnosis_codes=["M25.511"],
            notes="Knee pain follow-up claim"
        ),
        ClaimCreate(
            patient_id=created_patients[0]["id"],
            invoice_id=created_invoices[2]["id"],
            payer_name="Blue Cross Blue Shield",
            claim_amount=Decimal("2100.00"),
            procedure_codes=["12001", "99213"],
            diagnosis_codes=["S61.001A"],
            notes="Surgical procedure claim"
        )
    ]
    
    for claim_data in claims_data:
        create_claim(store, claim_data)