"""Core business logic and in-memory CRUD operations."""
import uuid
import re
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union

from src.schemas import (
    CustomerCreate, CustomerUpdate, CustomerValidationRequest, ValidationResponse, ValidationError,
    BillingRecordCreate, BillingRecordUpdate,
    ClaimCreate, ClaimUpdate,
)
from src.database import get_store

# Collection names
CUSTOMERS = "customers"
BILLING_RECORDS = "billing_records"
CLAIMS = "claims"


# Helper functions
def _next_customer_number(store: dict[str, Any]) -> str:
    """Generate next customer number."""
    count = len(store[CUSTOMERS])
    return f"CUST-{count + 1:06d}"


def _next_invoice_number(store: dict[str, Any]) -> str:
    """Generate next invoice number."""
    count = len(store[BILLING_RECORDS])
    return f"INV-{count + 1:06d}"


def _next_claim_number(store: dict[str, Any]) -> str:
    """Generate next claim number."""
    count = len(store[CLAIMS])
    return f"CLM-{count + 1:06d}"


def _is_email_unique(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    """Check if email is unique among customers."""
    for cust_id, cust in store[CUSTOMERS].items():
        if cust["email"].lower() == email.lower() and cust_id != exclude_id:
            return False
    return True


def _get_customer_name(store: dict[str, Any], customer_id: str) -> str:
    """Get customer name by ID."""
    customer = store[CUSTOMERS].get(customer_id)
    return customer["full_name"] if customer else "Unknown"


def _compute_is_overdue(record: dict) -> bool:
    """Compute if billing record is overdue."""
    if record["status"] in ["paid", "cancelled"]:
        return False
    due_date = record["due_date"]
    if isinstance(due_date, str):
        due_date = datetime.fromisoformat(due_date).date()
    return due_date < date.today() and record["status"] in ["draft", "pending"]


def _enrich_billing_record(store: dict[str, Any], record: dict) -> dict:
    """Enrich billing record with computed fields."""
    enriched = dict(record)
    enriched["customer_name"] = _get_customer_name(store, record["customer_id"])
    enriched["total_amount"] = record["amount"] + record["tax_amount"]
    enriched["is_overdue"] = _compute_is_overdue(record)
    return enriched


def _enrich_claim(store: dict[str, Any], record: dict) -> dict:
    """Enrich claim with computed fields."""
    enriched = dict(record)
    enriched["customer_name"] = _get_customer_name(store, record["customer_id"])
    return enriched


# Customer CRUD
def create_customer(store: dict[str, Any], data: CustomerCreate) -> dict:
    """Create a new customer."""
    from fastapi import HTTPException
    
    # Validate email uniqueness
    if not _is_email_unique(store, data.email):
        raise HTTPException(status_code=400, detail="Email already exists")
    
    # Validate date of birth is in past
    if data.date_of_birth >= date.today():
        raise HTTPException(status_code=400, detail="Date of birth must be in the past")
    
    # Validate SSN last four if provided
    if data.ssn_last_four and not re.match(r'^\d{4}$', data.ssn_last_four):
        raise HTTPException(status_code=400, detail="SSN last four must be exactly 4 digits")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "customer_number": _next_customer_number(store),
        **data.model_dump(),
        "status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    store[CUSTOMERS][record_id] = record
    return record


def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    """Get customer by ID."""
    return store[CUSTOMERS].get(customer_id)


def list_customers(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List customers with filtering and pagination."""
    items = list(store[CUSTOMERS].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("full_name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "full_name":
        items.sort(key=lambda i: i.get("full_name", "").lower(), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdate) -> Optional[dict]:
    """Update customer information."""
    from fastapi import HTTPException
    
    record = store[CUSTOMERS].get(customer_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate email uniqueness if being changed
    if "email" in update_data and update_data["email"] != record["email"]:
        if not _is_email_unique(store, update_data["email"], customer_id):
            raise HTTPException(status_code=400, detail="Email already exists")
    
    # customer_number and date_of_birth are immutable
    update_data.pop("customer_number", None)
    update_data.pop("date_of_birth", None)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record


def delete_customer(store: dict[str, Any], customer_id: str) -> bool:
    """Delete customer and cascade to related records."""
    if customer_id not in store[CUSTOMERS]:
        return False
    
    # Cascade delete billing records
    billing_to_delete = [
        bid for bid, br in store[BILLING_RECORDS].items()
        if br.get("customer_id") == customer_id
    ]
    for bid in billing_to_delete:
        del store[BILLING_RECORDS][bid]
    
    # Cascade delete claims
    claims_to_delete = [
        cid for cid, cl in store[CLAIMS].items()
        if cl.get("customer_id") == customer_id
    ]
    for cid in claims_to_delete:
        del store[CLAIMS][cid]
    
    del store[CUSTOMERS][customer_id]
    return True


def validate_customer_form(
    store: dict[str, Any],
    customer_id: str,
    data: CustomerValidationRequest,
) -> ValidationResponse:
    """Validate customer form fields."""
    errors = []
    
    # If validating a specific field
    if data.field_name and data.field_value is not None:
        field_name = data.field_name
        field_value = data.field_value
        
        if field_name == "email":
            if not re.match(r'^[\w\.-]+@[\w\.-]+\.\w+$', field_value):
                errors.append(ValidationError(field="email", message="Invalid email format", rule="email_format"))
            elif not _is_email_unique(store, field_value, customer_id):
                errors.append(ValidationError(field="email", message="Email already exists", rule="unique"))
        
        elif field_name == "ssn_last_four":
            if field_value and not re.match(r'^\d{4}$', field_value):
                errors.append(ValidationError(field="ssn_last_four", message="Must be exactly 4 digits", rule="pattern"))
        
        elif field_name == "full_name":
            if len(field_value) < 2:
                errors.append(ValidationError(field="full_name", message="Name must be at least 2 characters", rule="min_length"))
        
        elif field_name == "phone":
            if not re.match(r'^[\d\s\-\+\(\)]+$', field_value):
                errors.append(ValidationError(field="phone", message="Invalid phone format", rule="phone_format"))
        
        elif field_name == "date_of_birth":
            try:
                dob = datetime.fromisoformat(field_value).date()
                if dob >= date.today():
                    errors.append(ValidationError(field="date_of_birth", message="Date of birth must be in the past", rule="past_date"))
            except ValueError:
                errors.append(ValidationError(field="date_of_birth", message="Invalid date format", rule="date_format"))
    
    # If validating all fields
    if data.all_fields:
        fields = data.all_fields
        
        if "email" in fields:
            email = fields["email"]
            if email and not re.match(r'^[\w\.-]+@[\w\.-]+\.\w+$', email):
                errors.append(ValidationError(field="email", message="Invalid email format", rule="email_format"))
            elif email and not _is_email_unique(store, email, customer_id):
                errors.append(ValidationError(field="email", message="Email already exists", rule="unique"))
        
        if "ssn_last_four" in fields:
            ssn = fields["ssn_last_four"]
            if ssn and not re.match(r'^\d{4}$', ssn):
                errors.append(ValidationError(field="ssn_last_four", message="Must be exactly 4 digits", rule="pattern"))
        
        if "full_name" in fields:
            name = fields["full_name"]
            if name and len(name) < 2:
                errors.append(ValidationError(field="full_name", message="Name must be at least 2 characters", rule="min_length"))
        
        if "date_of_birth" in fields:
            try:
                dob_str = fields["date_of_birth"]
                if dob_str:
                    dob = datetime.fromisoformat(dob_str).date() if isinstance(dob_str, str) else dob_str
                    if dob >= date.today():
                        errors.append(ValidationError(field="date_of_birth", message="Date of birth must be in the past", rule="past_date"))
            except (ValueError, TypeError):
                errors.append(ValidationError(field="date_of_birth", message="Invalid date format", rule="date_format"))
    
    return ValidationResponse(is_valid=len(errors) == 0, errors=errors)


# Billing Record CRUD
def create_billing_record(store: dict[str, Any], data: BillingRecordCreate) -> dict:
    """Create a new billing record."""
    from fastapi import HTTPException
    
    # Verify customer exists
    if data.customer_id not in store[CUSTOMERS]:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    # Validate billing period
    if data.billing_period_end < data.billing_period_start:
        raise HTTPException(status_code=400, detail="Billing period end must be >= start")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "invoice_number": _next_invoice_number(store),
        **data.model_dump(),
        "status": "draft",
        "paid_date": None,
        "created_at": now,
        "updated_at": now,
    }
    store[BILLING_RECORDS][record_id] = record
    return _enrich_billing_record(store, record)


def get_billing_record(store: dict[str, Any], billing_id: str) -> Optional[dict]:
    """Get billing record by ID."""
    record = store[BILLING_RECORDS].get(billing_id)
    if not record:
        return None
    return _enrich_billing_record(store, record)


def list_billing_records(
    store: dict[str, Any],
    customer_id: Optional[str] = None,
    status: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List billing records with filtering and pagination."""
    items = [_enrich_billing_record(store, r) for r in store[BILLING_RECORDS].values()]
    
    # Filter by customer
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by date range on due_date
    if date_from:
        items = [
            i for i in items
            if i.get("due_date") and (
                i["due_date"] >= date_from if isinstance(i["due_date"], date)
                else datetime.fromisoformat(str(i["due_date"])).date() >= date_from
            )
        ]
    if date_to:
        items = [
            i for i in items
            if i.get("due_date") and (
                i["due_date"] <= date_to if isinstance(i["due_date"], date)
                else datetime.fromisoformat(str(i["due_date"])).date() <= date_to
            )
        ]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "due_date":
        items.sort(key=lambda i: i.get("due_date") or date.min, reverse=reverse)
    elif sort_by == "amount":
        items.sort(key=lambda i: i.get("amount", 0), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def update_billing_record(store: dict[str, Any], billing_id: str, data: BillingRecordUpdate) -> Optional[dict]:
    """Update billing record."""
    record = store[BILLING_RECORDS].get(billing_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # invoice_number and customer_id are immutable
    update_data.pop("invoice_number", None)
    update_data.pop("customer_id", None)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_billing_record(store, record)


def delete_billing_record(store: dict[str, Any], billing_id: str) -> bool:
    """Delete billing record."""
    if billing_id not in store[BILLING_RECORDS]:
        return False
    del store[BILLING_RECORDS][billing_id]
    return True


# Claim CRUD
def create_claim(store: dict[str, Any], data: ClaimCreate) -> dict:
    """Create a new claim."""
    from fastapi import HTTPException
    
    # Verify customer exists
    if data.customer_id not in store[CUSTOMERS]:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "claim_number": _next_claim_number(store),
        **data.model_dump(),
        "status": "draft",
        "approved_amount": None,
        "submitted_at": None,
        "reviewed_at": None,
        "reviewer_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[CLAIMS][record_id] = record
    return _enrich_claim(store, record)


def get_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    """Get claim by ID."""
    record = store[CLAIMS].get(claim_id)
    if not record:
        return None
    return _enrich_claim(store, record)


def list_claims(
    store: dict[str, Any],
    customer_id: Optional[str] = None,
    status: Optional[str] = None,
    claim_type: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List claims with filtering and pagination."""
    items = [_enrich_claim(store, r) for r in store[CLAIMS].values()]
    
    # Filter by customer
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by claim type
    if claim_type:
        items = [i for i in items if i.get("claim_type") == claim_type]
    
    # Search by claim number or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("claim_number", "").lower()
            or search_lower in i.get("description", "").lower()
        ]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "submitted_at":
        items.sort(key=lambda i: i.get("submitted_at") or datetime.min, reverse=reverse)
    elif sort_by == "claim_amount":
        items.sort(key=lambda i: i.get("claim_amount", 0), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def update_claim(store: dict[str, Any], claim_id: str, data: ClaimUpdate) -> Union[dict, str, None]:
    """Update claim information."""
    record = store[CLAIMS].get(claim_id)
    if not record:
        return None
    
    # Cannot update approved or closed claims
    if record["status"] in ["approved", "closed"]:
        return "immutable"
    
    update_data = data.model_dump(exclude_unset=True)
    
    # claim_number and customer_id are immutable
    update_data.pop("claim_number", None)
    update_data.pop("customer_id", None)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_claim(store, record)


def delete_claim(store: dict[str, Any], claim_id: str) -> Union[bool, str, None]:
    """Delete a claim (only if draft)."""
    record = store[CLAIMS].get(claim_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return "not_draft"
    
    del store[CLAIMS][claim_id]
    return True


def submit_claim(store: dict[str, Any], claim_id: str) -> Union[dict, str, None]:
    """Submit a draft claim for review."""
    record = store[CLAIMS].get(claim_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return "not_draft"
    
    # Validate required fields
    required = ["customer_id", "claim_type", "service_date", "claim_amount", "description", "provider_name"]
    missing = [f for f in required if not record.get(f)]
    if missing:
        return "missing_fields"
    
    record["status"] = "submitted"
    record["submitted_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_claim(store, record)


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    customers = list(store[CUSTOMERS].values())
    billing_records = list(store[BILLING_RECORDS].values())
    claims = list(store[CLAIMS].values())
    
    # Customer stats
    total_customers = len(customers)
    active_customers = sum(1 for c in customers if c.get("status") == "active")
    pending_customers = sum(1 for c in customers if c.get("status") == "pending")
    
    # Billing stats
    total_billing_records = len(billing_records)
    pending_invoices = sum(1 for b in billing_records if b.get("status") == "pending")
    overdue_invoices = sum(1 for b in billing_records if _compute_is_overdue(b))
    
    # Claim stats
    total_claims = len(claims)
    pending_claims = sum(1 for c in claims if c.get("status") in ["submitted", "under_review"])
    approved_claims = sum(1 for c in claims if c.get("status") == "approved")
    
    # Revenue stats
    total_revenue = sum(
        b.get("amount", 0) + b.get("tax_amount", 0)
        for b in billing_records
        if b.get("status") == "paid"
    )
    outstanding_balance = sum(
        b.get("amount", 0) + b.get("tax_amount", 0)
        for b in billing_records
        if b.get("status") in ["pending", "draft", "overdue"]
    )
    
    return {
        "total_customers": total_customers,
        "active_customers": active_customers,
        "pending_customers": pending_customers,
        "total_billing_records": total_billing_records,
        "pending_invoices": pending_invoices,
        "overdue_invoices": overdue_invoices,
        "total_claims": total_claims,
        "pending_claims": pending_claims,
        "approved_claims": approved_claims,
        "total_revenue": total_revenue,
        "outstanding_balance": outstanding_balance,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[CUSTOMERS]:
        return  # Already seeded
    
    # Create sample customers
    customer1_data = CustomerCreate(
        full_name="John Smith",
        email="john.smith@example.com",
        phone="555-123-4567",
        date_of_birth=date(1985, 6, 15),
        ssn_last_four="1234",
        address_line1="123 Main Street",
        address_line2="Apt 4B",
        city="Springfield",
        state="IL",
        zip_code="62701",
        country="USA",
        employer_name="Acme Corporation",
        employment_status="employed",
        annual_income=75000.00,
        preferred_contact_method="email",
    )
    customer1 = create_customer(store, customer1_data)
    # Activate customer1
    store[CUSTOMERS][customer1["id"]]["status"] = "active"
    
    customer2_data = CustomerCreate(
        full_name="Sarah Johnson",
        email="sarah.j@example.com",
        phone="555-987-6543",
        date_of_birth=date(1990, 3, 22),
        ssn_last_four="5678",
        address_line1="456 Oak Avenue",
        city="Chicago",
        state="IL",
        zip_code="60601",
        country="USA",
        employer_name="Tech Innovations Inc",
        employment_status="employed",
        annual_income=95000.00,
        preferred_contact_method="phone",
    )
    customer2 = create_customer(store, customer2_data)
    store[CUSTOMERS][customer2["id"]]["status"] = "active"
    
    customer3_data = CustomerCreate(
        full_name="Michael Williams",
        email="m.williams@example.com",
        phone="555-456-7890",
        date_of_birth=date(1978, 11, 8),
        address_line1="789 Pine Road",
        city="Austin",
        state="TX",
        zip_code="78701",
        country="USA",
        employment_status="self_employed",
        annual_income=120000.00,
        preferred_contact_method="mail",
    )
    customer3 = create_customer(store, customer3_data)
    
    customer4_data = CustomerCreate(
        full_name="Emily Davis",
        email="emily.davis@example.com",
        phone="555-321-0987",
        date_of_birth=date(1995, 7, 30),
        ssn_last_four="9012",
        address_line1="321 Elm Street",
        city="Seattle",
        state="WA",
        zip_code="98101",
        country="USA",
        employer_name="Northwest Healthcare",
        employment_status="employed",
        annual_income=65000.00,
        preferred_contact_method="email",
    )
    customer4 = create_customer(store, customer4_data)
    store[CUSTOMERS][customer4["id"]]["status"] = "active"
    
    # Create sample billing records
    today = date.today()
    
    billing1_data = BillingRecordCreate(
        customer_id=customer1["id"],
        billing_period_start=today - timedelta(days=60),
        billing_period_end=today - timedelta(days=31),
        amount=250.00,
        tax_amount=20.00,
        due_date=today - timedelta(days=15),
        payment_method="credit_card",
        notes="Monthly premium - January",
    )
    billing1 = create_billing_record(store, billing1_data)
    store[BILLING_RECORDS][billing1["id"]]["status"] = "paid"
    store[BILLING_RECORDS][billing1["id"]]["paid_date"] = today - timedelta(days=20)
    
    billing2_data = BillingRecordCreate(
        customer_id=customer1["id"],
        billing_period_start=today - timedelta(days=30),
        billing_period_end=today,
        amount=250.00,
        tax_amount=20.00,
        due_date=today + timedelta(days=15),
        payment_method="auto_pay",
        notes="Monthly premium - February",
    )
    billing2 = create_billing_record(store, billing2_data)
    store[BILLING_RECORDS][billing2["id"]]["status"] = "pending"
    
    billing3_data = BillingRecordCreate(
        customer_id=customer2["id"],
        billing_period_start=today - timedelta(days=30),
        billing_period_end=today,
        amount=350.00,
        tax_amount=28.00,
        due_date=today - timedelta(days=5),
        payment_method="bank_transfer",
        notes="Monthly premium - overdue notice sent",
    )
    billing3 = create_billing_record(store, billing3_data)
    store[BILLING_RECORDS][billing3["id"]]["status"] = "pending"
    
    billing4_data = BillingRecordCreate(
        customer_id=customer4["id"],
        billing_period_start=today - timedelta(days=30),
        billing_period_end=today,
        amount=180.00,
        tax_amount=14.40,
        due_date=today + timedelta(days=20),
        notes="Monthly premium - new customer",
    )
    create_billing_record(store, billing4_data)
    
    # Create sample claims
    claim1_data = ClaimCreate(
        customer_id=customer1["id"],
        claim_type="medical",
        service_date=today - timedelta(days=14),
        provider_name="Springfield Medical Center",
        provider_npi="1234567890",
        diagnosis_code="J06.9",
        procedure_code="99213",
        claim_amount=450.00,
        description="Office visit for upper respiratory infection. Patient presented with cough, congestion, and mild fever.",
        supporting_documents=["receipt_001.pdf", "prescription_001.pdf"],
    )
    claim1 = create_claim(store, claim1_data)
    store[CLAIMS][claim1["id"]]["status"] = "approved"
    store[CLAIMS][claim1["id"]]["approved_amount"] = 380.00
    store[CLAIMS][claim1["id"]]["submitted_at"] = datetime.utcnow() - timedelta(days=10)
    store[CLAIMS][claim1["id"]]["reviewed_at"] = datetime.utcnow() - timedelta(days=3)
    store[CLAIMS][claim1["id"]]["reviewer_notes"] = "Claim approved. Deductible applied."
    
    claim2_data = ClaimCreate(
        customer_id=customer2["id"],
        claim_type="dental",
        service_date=today - timedelta(days=7),
        provider_name="Chicago Dental Associates",
        provider_npi="0987654321",
        procedure_code="D0120",
        claim_amount=150.00,
        description="Routine dental cleaning and examination.",
        supporting_documents=["dental_receipt.pdf"],
    )
    claim2 = create_claim(store, claim2_data)
    store[CLAIMS][claim2["id"]]["status"] = "submitted"
    store[CLAIMS][claim2["id"]]["submitted_at"] = datetime.utcnow() - timedelta(days=2)
    
    claim3_data = ClaimCreate(
        customer_id=customer2["id"],
        claim_type="vision",
        service_date=today - timedelta(days=21),
        provider_name="EyeCare Vision Center",
        provider_npi="5678901234",
        procedure_code="92004",
        claim_amount=275.00,
        description="Comprehensive eye exam and new prescription glasses.",
        supporting_documents=["vision_exam.pdf", "glasses_receipt.pdf"],
    )
    claim3 = create_claim(store, claim3_data)
    store[CLAIMS][claim3["id"]]["status"] = "under_review"
    store[CLAIMS][claim3["id"]]["submitted_at"] = datetime.utcnow() - timedelta(days=14)
    
    claim4_data = ClaimCreate(
        customer_id=customer4["id"],
        claim_type="pharmacy",
        service_date=today - timedelta(days=3),
        provider_name="Northwest Pharmacy",
        provider_npi="3456789012",
        claim_amount=85.00,
        description="Prescription medication for blood pressure management.",
    )
    create_claim(store, claim4_data)
    
    claim5_data = ClaimCreate(
        customer_id=customer1["id"],
        claim_type="medical",
        service_date=today - timedelta(days=45),
        provider_name="Springfield Medical Center",
        provider_npi="1234567890",
        diagnosis_code="M54.5",
        procedure_code="97110",
        claim_amount=320.00,
        description="Physical therapy session for lower back pain.",
        supporting_documents=["pt_notes.pdf"],
    )
    claim5 = create_claim(store, claim5_data)
    store[CLAIMS][claim5["id"]]["status"] = "rejected"
    store[CLAIMS][claim5["id"]]["submitted_at"] = datetime.utcnow() - timedelta(days=40)
    store[CLAIMS][claim5["id"]]["reviewed_at"] = datetime.utcnow() - timedelta(days=30)
    store[CLAIMS][claim5["id"]]["reviewer_notes"] = "Claim rejected. Prior authorization required for physical therapy services."