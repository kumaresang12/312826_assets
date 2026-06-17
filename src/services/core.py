import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    CustomerCreate, CustomerUpdate,
    LoanApplicationCreate, LoanApplicationUpdate,
    LoanApprovalRequest, LoanRejectionRequest,
    RepaymentCreate, RepaymentUpdate, RecordPaymentRequest
)

_CUSTOMERS = "customers"
_LOAN_APPLICATIONS = "loan_applications"
_REPAYMENTS = "repayments"


def _next_customer_number(store: dict[str, Any]) -> str:
    count = len(store[_CUSTOMERS])
    return f"CUST-{count + 1:06d}"


def _next_application_number(store: dict[str, Any]) -> str:
    count = len(store[_LOAN_APPLICATIONS])
    return f"LOAN-{count + 1:06d}"


def _calculate_emi(principal: float, annual_rate: float, tenure_months: int) -> float:
    """Calculate EMI using standard formula: P * r * (1+r)^n / ((1+r)^n - 1)"""
    if annual_rate == 0:
        return principal / tenure_months
    monthly_rate = annual_rate / 12 / 100
    factor = (1 + monthly_rate) ** tenure_months
    emi = principal * monthly_rate * factor / (factor - 1)
    return round(emi, 2)


# Customer Functions
def create_customer(store: dict[str, Any], data: CustomerCreate) -> dict:
    # Check email uniqueness
    for customer in store[_CUSTOMERS].values():
        if customer["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
        if customer["pan_number"].upper() == data.pan_number.upper():
            return {"error": "PAN number already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "customer_number": _next_customer_number(store),
        "full_name": data.full_name,
        "email": data.email,
        "phone": data.phone,
        "pan_number": data.pan_number.upper(),
        "date_of_birth": data.date_of_birth,
        "address": data.address,
        "city": data.city,
        "state": data.state,
        "pincode": data.pincode,
        "annual_income": data.annual_income,
        "employment_type": data.employment_type,
        "kyc_status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    store[_CUSTOMERS][record_id] = record
    return record


def get_customers(
    store: dict[str, Any],
    search: str = None,
    kyc_status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_CUSTOMERS].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("full_name", "").lower()
            or search_lower in i.get("email", "").lower()
            or search_lower in i.get("phone", "").lower()
        ]
    
    # KYC status filter
    if kyc_status:
        items = [i for i in items if i.get("kyc_status") == kyc_status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    return store[_CUSTOMERS].get(customer_id)


def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdate) -> Optional[dict]:
    record = store[_CUSTOMERS].get(customer_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if changed
    if "email" in update_data and update_data["email"].lower() != record["email"].lower():
        for customer in store[_CUSTOMERS].values():
            if customer["id"] != customer_id and customer["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_customer(store: dict[str, Any], customer_id: str) -> dict:
    if customer_id not in store[_CUSTOMERS]:
        return {"error": "Customer not found"}
    
    # Check for associated loan applications
    for app in store[_LOAN_APPLICATIONS].values():
        if app["customer_id"] == customer_id:
            return {"error": "Cannot delete customer with existing loan applications"}
    
    del store[_CUSTOMERS][customer_id]
    return {"success": True}


# Loan Application Functions
def create_loan_application(store: dict[str, Any], data: LoanApplicationCreate) -> dict:
    # Verify customer exists
    customer = store[_CUSTOMERS].get(data.customer_id)
    if not customer:
        return {"error": "Customer not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        "customer_id": data.customer_id,
        "customer_name": customer["full_name"],
        "loan_type": data.loan_type,
        "requested_amount": data.requested_amount,
        "approved_amount": None,
        "interest_rate": None,
        "tenure_months": data.tenure_months,
        "emi_amount": None,
        "purpose": data.purpose,
        "collateral_details": data.collateral_details,
        "status": "draft",
        "credit_score": None,
        "risk_rating": None,
        "rejection_reason": None,
        "approved_by": None,
        "approved_at": None,
        "disbursed_at": None,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[_LOAN_APPLICATIONS][record_id] = record
    return record


def get_loan_applications(
    store: dict[str, Any],
    search: str = None,
    customer_id: str = None,
    loan_type: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_LOAN_APPLICATIONS].values())
    
    # Enrich with customer name
    for item in items:
        customer = store[_CUSTOMERS].get(item["customer_id"])
        item["customer_name"] = customer["full_name"] if customer else "Unknown"
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("application_number", "").lower()]
    
    # Customer ID filter
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    # Loan type filter
    if loan_type:
        items = [i for i in items if i.get("loan_type") == loan_type]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if record:
        customer = store[_CUSTOMERS].get(record["customer_id"])
        record["customer_name"] = customer["full_name"] if customer else "Unknown"
    return record


def update_loan_application(store: dict[str, Any], application_id: str, data: LoanApplicationUpdate) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    # Only allow updates when status is draft or submitted
    if record["status"] not in ["draft", "submitted"]:
        return {"error": "Cannot update application in current status"}
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Re-enrich customer name
    customer = store[_CUSTOMERS].get(record["customer_id"])
    record["customer_name"] = customer["full_name"] if customer else "Unknown"
    
    return record


def delete_loan_application(store: dict[str, Any], application_id: str) -> dict:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return {"error": "Loan application not found"}
    
    # Only allow deletion when status is draft
    if record["status"] != "draft":
        return {"error": "Can only delete applications in draft status"}
    
    # Cascade delete repayments
    repayment_ids_to_delete = [
        rid for rid, rep in store[_REPAYMENTS].items()
        if rep["loan_application_id"] == application_id
    ]
    for rid in repayment_ids_to_delete:
        del store[_REPAYMENTS][rid]
    
    del store[_LOAN_APPLICATIONS][application_id]
    return {"success": True}


def submit_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": "Can only submit applications in draft status"}
    
    # Check customer KYC status
    customer = store[_CUSTOMERS].get(record["customer_id"])
    if not customer:
        return {"error": "Customer not found"}
    
    if customer["kyc_status"] == "verified":
        record["status"] = "under_review"
    else:
        record["status"] = "submitted"
    
    record["updated_at"] = datetime.utcnow()
    record["customer_name"] = customer["full_name"]
    
    return record


def approve_loan_application(store: dict[str, Any], application_id: str, data: LoanApprovalRequest) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] not in ["submitted", "under_review"]:
        return {"error": "Can only approve applications in submitted or under_review status"}
    
    now = datetime.utcnow()
    record["approved_amount"] = data.approved_amount
    record["interest_rate"] = data.interest_rate
    record["approved_by"] = data.approved_by
    record["approved_at"] = now
    record["status"] = "approved"
    record["emi_amount"] = _calculate_emi(data.approved_amount, data.interest_rate, record["tenure_months"])
    if data.notes:
        record["notes"] = data.notes
    record["updated_at"] = now
    
    # Auto-generate repayment schedule
    _generate_repayment_schedule(store, record)
    
    # Enrich customer name
    customer = store[_CUSTOMERS].get(record["customer_id"])
    record["customer_name"] = customer["full_name"] if customer else "Unknown"
    
    return record


def _generate_repayment_schedule(store: dict[str, Any], loan: dict) -> None:
    """Generate monthly repayment schedule for approved loan"""
    principal = loan["approved_amount"]
    annual_rate = loan["interest_rate"]
    tenure = loan["tenure_months"]
    emi = loan["emi_amount"]
    monthly_rate = annual_rate / 12 / 100
    
    balance = principal
    start_date = date.today() + timedelta(days=30)
    
    for i in range(1, tenure + 1):
        interest_component = round(balance * monthly_rate, 2)
        principal_component = round(emi - interest_component, 2)
        
        if i == tenure:
            principal_component = round(balance, 2)
        
        due_date = start_date + timedelta(days=30 * (i - 1))
        
        record_id = str(uuid.uuid4())
        now = datetime.utcnow()
        repayment = {
            "id": record_id,
            "loan_application_id": loan["id"],
            "application_number": loan["application_number"],
            "emi_number": i,
            "emi_amount": emi,
            "principal_component": principal_component,
            "interest_component": interest_component,
            "due_date": due_date,
            "paid_date": None,
            "paid_amount": None,
            "payment_reference": None,
            "status": "scheduled",
            "created_at": now,
            "updated_at": now,
        }
        store[_REPAYMENTS][record_id] = repayment
        balance -= principal_component


def reject_loan_application(store: dict[str, Any], application_id: str, data: LoanRejectionRequest) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] not in ["submitted", "under_review"]:
        return {"error": "Can only reject applications in submitted or under_review status"}
    
    record["rejection_reason"] = data.rejection_reason
    record["status"] = "rejected"
    record["updated_at"] = datetime.utcnow()
    
    # Enrich customer name
    customer = store[_CUSTOMERS].get(record["customer_id"])
    record["customer_name"] = customer["full_name"] if customer else "Unknown"
    
    return record


# Repayment Functions
def create_repayment(store: dict[str, Any], data: RepaymentCreate) -> dict:
    # Verify loan application exists
    loan = store[_LOAN_APPLICATIONS].get(data.loan_application_id)
    if not loan:
        return {"error": "Loan application not found"}
    
    # Verify loan status
    if loan["status"] not in ["approved", "disbursed"]:
        return {"error": "Loan must be approved or disbursed to add repayments"}
    
    # Check unique (loan_application_id, emi_number)
    for rep in store[_REPAYMENTS].values():
        if rep["loan_application_id"] == data.loan_application_id and rep["emi_number"] == data.emi_number:
            return {"error": "Repayment with this EMI number already exists for this loan"}
    
    customer = store[_CUSTOMERS].get(loan["customer_id"])
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "loan_application_id": data.loan_application_id,
        "application_number": loan["application_number"],
        "customer_name": customer["full_name"] if customer else "Unknown",
        "emi_number": data.emi_number,
        "emi_amount": data.emi_amount,
        "principal_component": data.principal_component,
        "interest_component": data.interest_component,
        "due_date": data.due_date,
        "paid_date": None,
        "paid_amount": None,
        "payment_reference": None,
        "status": "scheduled",
        "is_overdue": data.due_date < date.today(),
        "created_at": now,
        "updated_at": now,
    }
    store[_REPAYMENTS][record_id] = record
    return record


def get_repayments(
    store: dict[str, Any],
    loan_application_id: str = None,
    status: str = None,
    due_date_from: str = None,
    due_date_to: str = None,
    sort_by: str = "due_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_REPAYMENTS].values())
    
    # Enrich with computed fields
    today = date.today()
    for item in items:
        loan = store[_LOAN_APPLICATIONS].get(item["loan_application_id"])
        customer = store[_CUSTOMERS].get(loan["customer_id"]) if loan else None
        item["application_number"] = loan["application_number"] if loan else "Unknown"
        item["customer_name"] = customer["full_name"] if customer else "Unknown"
        item["is_overdue"] = item["status"] == "scheduled" and item["due_date"] < today
    
    # Loan application filter
    if loan_application_id:
        items = [i for i in items if i.get("loan_application_id") == loan_application_id]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Date range filters
    if due_date_from:
        try:
            from_date = date.fromisoformat(due_date_from)
            items = [i for i in items if i.get("due_date") and i["due_date"] >= from_date]
        except ValueError:
            pass
    
    if due_date_to:
        try:
            to_date = date.fromisoformat(due_date_to)
            items = [i for i in items if i.get("due_date") and i["due_date"] <= to_date]
        except ValueError:
            pass
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_repayment(store: dict[str, Any], repayment_id: str) -> Optional[dict]:
    record = store[_REPAYMENTS].get(repayment_id)
    if record:
        loan = store[_LOAN_APPLICATIONS].get(record["loan_application_id"])
        customer = store[_CUSTOMERS].get(loan["customer_id"]) if loan else None
        record["application_number"] = loan["application_number"] if loan else "Unknown"
        record["customer_name"] = customer["full_name"] if customer else "Unknown"
        record["is_overdue"] = record["status"] == "scheduled" and record["due_date"] < date.today()
    return record


def update_repayment(store: dict[str, Any], repayment_id: str, data: RepaymentUpdate) -> Optional[dict]:
    record = store[_REPAYMENTS].get(repayment_id)
    if not record:
        return None
    
    # Don't allow updates if already paid
    if record["status"] == "paid":
        return {"error": "Cannot update a paid repayment"}
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Recompute is_overdue
    record["is_overdue"] = record["status"] == "scheduled" and record["due_date"] < date.today()
    
    # Enrich
    loan = store[_LOAN_APPLICATIONS].get(record["loan_application_id"])
    customer = store[_CUSTOMERS].get(loan["customer_id"]) if loan else None
    record["application_number"] = loan["application_number"] if loan else "Unknown"
    record["customer_name"] = customer["full_name"] if customer else "Unknown"
    
    return record


def delete_repayment(store: dict[str, Any], repayment_id: str) -> dict:
    record = store[_REPAYMENTS].get(repayment_id)
    if not record:
        return {"error": "Repayment not found"}
    
    if record["status"] != "scheduled":
        return {"error": "Can only delete scheduled repayments"}
    
    del store[_REPAYMENTS][repayment_id]
    return {"success": True}


def record_payment(store: dict[str, Any], repayment_id: str, data: RecordPaymentRequest) -> Optional[dict]:
    record = store[_REPAYMENTS].get(repayment_id)
    if not record:
        return None
    
    record["paid_amount"] = data.paid_amount
    record["paid_date"] = data.paid_date
    record["payment_reference"] = data.payment_reference
    
    if data.paid_amount >= record["emi_amount"]:
        record["status"] = "paid"
    else:
        record["status"] = "partially_paid"
    
    record["updated_at"] = datetime.utcnow()
    record["is_overdue"] = False
    
    # Enrich
    loan = store[_LOAN_APPLICATIONS].get(record["loan_application_id"])
    customer = store[_CUSTOMERS].get(loan["customer_id"]) if loan else None
    record["application_number"] = loan["application_number"] if loan else "Unknown"
    record["customer_name"] = customer["full_name"] if customer else "Unknown"
    
    return record


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    customers = list(store[_CUSTOMERS].values())
    applications = list(store[_LOAN_APPLICATIONS].values())
    repayments = list(store[_REPAYMENTS].values())
    
    today = date.today()
    week_ahead = today + timedelta(days=7)
    
    total_customers = len(customers)
    total_applications = len(applications)
    
    pending_applications = sum(1 for a in applications if a["status"] in ["draft", "submitted", "under_review"])
    approved_applications = sum(1 for a in applications if a["status"] == "approved")
    rejected_applications = sum(1 for a in applications if a["status"] == "rejected")
    
    total_disbursed_amount = sum(
        a.get("approved_amount", 0) or 0
        for a in applications
        if a["status"] == "disbursed"
    )
    
    # Calculate outstanding amount (sum of unpaid EMIs)
    total_outstanding_amount = sum(
        r.get("emi_amount", 0) - (r.get("paid_amount", 0) or 0)
        for r in repayments
        if r["status"] in ["scheduled", "overdue", "partially_paid"]
    )
    
    overdue_repayments = sum(
        1 for r in repayments
        if r["status"] == "scheduled" and r["due_date"] < today
    )
    
    upcoming_repayments_this_week = sum(
        1 for r in repayments
        if r["status"] == "scheduled" and today <= r["due_date"] <= week_ahead
    )
    
    return {
        "total_customers": total_customers,
        "total_applications": total_applications,
        "pending_applications": pending_applications,
        "approved_applications": approved_applications,
        "rejected_applications": rejected_applications,
        "total_disbursed_amount": total_disbursed_amount,
        "total_outstanding_amount": total_outstanding_amount,
        "overdue_repayments": overdue_repayments,
        "upcoming_repayments_this_week": upcoming_repayments_this_week,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_CUSTOMERS]:
        return  # Already seeded
    
    # Create sample customers
    customer1_data = CustomerCreate(
        full_name="Rajesh Kumar",
        email="rajesh.kumar@email.com",
        phone="9876543210",
        pan_number="ABCDE1234F",
        date_of_birth=date(1985, 5, 15),
        address="123 MG Road",
        city="Mumbai",
        state="Maharashtra",
        pincode="400001",
        annual_income=1200000,
        employment_type="salaried"
    )
    customer1 = create_customer(store, customer1_data)
    # Verify KYC for customer1
    customer1["kyc_status"] = "verified"
    
    customer2_data = CustomerCreate(
        full_name="Priya Sharma",
        email="priya.sharma@email.com",
        phone="9876543211",
        pan_number="FGHIJ5678K",
        date_of_birth=date(1990, 8, 22),
        address="456 Brigade Road",
        city="Bangalore",
        state="Karnataka",
        pincode="560001",
        annual_income=1800000,
        employment_type="self_employed"
    )
    customer2 = create_customer(store, customer2_data)
    customer2["kyc_status"] = "verified"
    
    customer3_data = CustomerCreate(
        full_name="Amit Patel",
        email="amit.patel@email.com",
        phone="9876543212",
        pan_number="KLMNO9012P",
        date_of_birth=date(1982, 3, 10),
        address="789 Anna Salai",
        city="Chennai",
        state="Tamil Nadu",
        pincode="600001",
        annual_income=2500000,
        employment_type="business_owner"
    )
    customer3 = create_customer(store, customer3_data)
    customer3["kyc_status"] = "pending"
    
    customer4_data = CustomerCreate(
        full_name="Sunita Verma",
        email="sunita.verma@email.com",
        phone="9876543213",
        pan_number="PQRST3456U",
        date_of_birth=date(1975, 11, 5),
        address="321 Park Street",
        city="Kolkata",
        state="West Bengal",
        pincode="700001",
        annual_income=900000,
        employment_type="retired"
    )
    create_customer(store, customer4_data)
    
    # Create sample loan applications
    loan1_data = LoanApplicationCreate(
        customer_id=customer1["id"],
        loan_type="personal",
        requested_amount=500000,
        tenure_months=36,
        purpose="Home renovation",
        notes="Urgent requirement"
    )
    loan1 = create_loan_application(store, loan1_data)
    
    # Submit and approve loan1
    submit_loan_application(store, loan1["id"])
    approval_data = LoanApprovalRequest(
        approved_amount=500000,
        interest_rate=12.5,
        approved_by="John Manager"
    )
    approve_loan_application(store, loan1["id"], approval_data)
    
    loan2_data = LoanApplicationCreate(
        customer_id=customer2["id"],
        loan_type="home",
        requested_amount=5000000,
        tenure_months=240,
        purpose="Purchase of new flat",
        collateral_details="Property at Whitefield, Bangalore"
    )
    loan2 = create_loan_application(store, loan2_data)
    submit_loan_application(store, loan2["id"])
    
    loan3_data = LoanApplicationCreate(
        customer_id=customer3["id"],
        loan_type="sme",
        requested_amount=2000000,
        tenure_months=60,
        purpose="Business expansion"
    )
    create_loan_application(store, loan3_data)
    
    loan4_data = LoanApplicationCreate(
        customer_id=customer1["id"],
        loan_type="auto",
        requested_amount=800000,
        tenure_months=48,
        purpose="Purchase of car"
    )
    loan4 = create_loan_application(store, loan4_data)
    submit_loan_application(store, loan4["id"])
    rejection_data = LoanRejectionRequest(
        rejection_reason="Debt-to-income ratio too high"
    )
    reject_loan_application(store, loan4["id"], rejection_data)