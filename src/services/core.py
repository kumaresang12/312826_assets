import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    CustomerCreate, CustomerUpdate,
    LoanCreate, LoanUpdate, LoanApproval, LoanRejection,
    PaymentCreate
)

CUSTOMERS_COLLECTION = "customers"
LOANS_COLLECTION = "loans"
PAYMENTS_COLLECTION = "payments"

# Loan amount limits by type
LOAN_LIMITS = {
    "personal": {"min": 1000, "max": 50000},
    "home": {"min": 50000, "max": 1000000},
    "auto": {"min": 5000, "max": 100000},
    "sme": {"min": 10000, "max": 500000}
}

# Tenure limits by type (months)
TENURE_LIMITS = {
    "personal": {"min": 12, "max": 60},
    "home": {"min": 120, "max": 360},
    "auto": {"min": 24, "max": 84},
    "sme": {"min": 12, "max": 120}
}

# Risk weights by loan type
RISK_WEIGHTS = {
    "personal": 75.0,
    "home": 50.0,
    "auto": 50.0,
    "sme": 75.0
}


def _next_customer_number(store: dict[str, Any]) -> str:
    count = len(store[CUSTOMERS_COLLECTION])
    return f"CUST-{count + 1:06d}"


def _next_loan_number(store: dict[str, Any]) -> str:
    count = len(store[LOANS_COLLECTION])
    return f"LN-{count + 1:06d}"


def _next_payment_number(store: dict[str, Any]) -> str:
    count = len(store[PAYMENTS_COLLECTION])
    return f"PAY-{count + 1:06d}"


def _calculate_emi(principal: float, annual_rate: float, tenure_months: int) -> float:
    """Calculate EMI using reducing balance formula."""
    if annual_rate == 0:
        return principal / tenure_months
    monthly_rate = annual_rate / 12 / 100
    emi = principal * monthly_rate * ((1 + monthly_rate) ** tenure_months) / (((1 + monthly_rate) ** tenure_months) - 1)
    return round(emi, 2)


def _calculate_ltv(loan_amount: float, collateral_value: Optional[float]) -> Optional[float]:
    """Calculate Loan-to-Value ratio."""
    if collateral_value and collateral_value > 0:
        return round((loan_amount / collateral_value) * 100, 2)
    return None


def _calculate_total_paid(store: dict[str, Any], loan_id: str) -> float:
    """Sum of completed payments for a loan."""
    total = 0.0
    for payment in store[PAYMENTS_COLLECTION].values():
        if payment["loan_id"] == loan_id and payment["status"] == "completed":
            total += payment["amount"]
    return round(total, 2)


def _calculate_days_past_due(next_due_date: Optional[date]) -> Optional[int]:
    """Calculate days past due."""
    if not next_due_date:
        return None
    today = date.today()
    if isinstance(next_due_date, str):
        next_due_date = datetime.fromisoformat(next_due_date).date()
    if next_due_date < today:
        return (today - next_due_date).days
    return 0


def _get_ecl_stage(days_past_due: Optional[int]) -> Optional[str]:
    """Determine ECL stage based on days past due."""
    if days_past_due is None:
        return None
    if days_past_due <= 30:
        return "stage_1"
    elif days_past_due <= 90:
        return "stage_2"
    else:
        return "stage_3"


# Customer functions
def create_customer(store: dict[str, Any], data: CustomerCreate) -> dict:
    # Validate email uniqueness
    for customer in store[CUSTOMERS_COLLECTION].values():
        if customer["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
        if customer["pan_number"].upper() == data.pan_number.upper():
            return {"error": "PAN number already exists"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "customer_number": _next_customer_number(store),
        **data.model_dump(),
        "kyc_status": "pending",
        "credit_score": None,
        "created_at": now,
        "updated_at": now
    }
    store[CUSTOMERS_COLLECTION][record_id] = record
    return record


def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    return store[CUSTOMERS_COLLECTION].get(customer_id)


def get_customers(store: dict[str, Any], search: str = None, kyc_status: str = None,
                  sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CUSTOMERS_COLLECTION].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("full_name", "")).lower() or
            search_lower in str(i.get("email", "")).lower() or
            search_lower in str(i.get("phone", "")).lower()
        )]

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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdate) -> Optional[dict]:
    record = store[CUSTOMERS_COLLECTION].get(customer_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Validate email uniqueness if changed
    if "email" in update_data:
        for cid, customer in store[CUSTOMERS_COLLECTION].items():
            if cid != customer_id and customer["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    if customer_id not in store[CUSTOMERS_COLLECTION]:
        return None

    # Check for existing loans
    for loan in store[LOANS_COLLECTION].values():
        if loan["customer_id"] == customer_id:
            return {"error": "Cannot delete customer with existing loans"}

    del store[CUSTOMERS_COLLECTION][customer_id]
    return {"success": True}


# Loan functions
def create_loan(store: dict[str, Any], data: LoanCreate) -> dict:
    # Validate customer exists
    customer = store[CUSTOMERS_COLLECTION].get(data.customer_id)
    if not customer:
        return {"error": "Customer not found"}

    # Validate loan amount limits
    limits = LOAN_LIMITS.get(data.loan_type, {})
    if data.loan_amount < limits.get("min", 0) or data.loan_amount > limits.get("max", float("inf")):
        return {"error": f"Loan amount must be between {limits['min']} and {limits['max']} for {data.loan_type} loans"}

    # Validate tenure limits
    tenure_limits = TENURE_LIMITS.get(data.loan_type, {})
    if data.tenure_months < tenure_limits.get("min", 12) or data.tenure_months > tenure_limits.get("max", 360):
        return {"error": f"Tenure must be between {tenure_limits['min']} and {tenure_limits['max']} months for {data.loan_type} loans"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    emi_amount = _calculate_emi(data.loan_amount, data.interest_rate, data.tenure_months)
    ltv_ratio = _calculate_ltv(data.loan_amount, data.collateral_value)
    risk_weight = RISK_WEIGHTS.get(data.loan_type, 75.0)

    record = {
        "id": record_id,
        "loan_number": _next_loan_number(store),
        **data.model_dump(),
        "customer_name": customer["full_name"],
        "approved_amount": None,
        "approved_interest_rate": None,
        "emi_amount": emi_amount,
        "status": "draft",
        "risk_rating": None,
        "risk_weight_percent": risk_weight,
        "ecl_stage": None,
        "ecl_provision_percent": None,
        "ltv_ratio": ltv_ratio,
        "outstanding_balance": data.loan_amount,
        "total_paid": 0.0,
        "next_due_date": None,
        "days_past_due": None,
        "disbursement_date": None,
        "approval_notes": None,
        "rejection_reason": None,
        "created_at": now,
        "updated_at": now
    }
    store[LOANS_COLLECTION][record_id] = record
    return record


def get_loan(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    loan = store[LOANS_COLLECTION].get(loan_id)
    if not loan:
        return None

    # Compute dynamic fields
    total_paid = _calculate_total_paid(store, loan_id)
    loan["total_paid"] = total_paid
    loan["outstanding_balance"] = round(loan["loan_amount"] - total_paid, 2)
    loan["days_past_due"] = _calculate_days_past_due(loan.get("next_due_date"))
    loan["ecl_stage"] = _get_ecl_stage(loan["days_past_due"])

    return loan


def get_loans(store: dict[str, Any], search: str = None, customer_id: str = None,
              loan_type: str = None, status: str = None, risk_rating: str = None,
              sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[LOANS_COLLECTION].values())

    # Search by loan number
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("loan_number", "")).lower()]

    # Filters
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    if loan_type:
        items = [i for i in items if i.get("loan_type") == loan_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    if risk_rating:
        items = [i for i in items if i.get("risk_rating") == risk_rating]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    # Enrich with computed fields
    for loan in paginated:
        total_paid = _calculate_total_paid(store, loan["id"])
        loan["total_paid"] = total_paid
        loan["outstanding_balance"] = round(loan["loan_amount"] - total_paid, 2)
        loan["days_past_due"] = _calculate_days_past_due(loan.get("next_due_date"))

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_loan(store: dict[str, Any], loan_id: str, data: LoanUpdate) -> Optional[dict]:
    record = store[LOANS_COLLECTION].get(loan_id)
    if not record:
        return None

    # Only allow updates for draft/submitted status
    if record["status"] not in ["draft", "submitted"]:
        return {"error": "Can only update loans in draft or submitted status"}

    update_data = data.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        record[field] = value

    # Recompute EMI if relevant fields changed
    if any(f in update_data for f in ["loan_amount", "tenure_months", "interest_rate"]):
        record["emi_amount"] = _calculate_emi(
            record["loan_amount"],
            record["interest_rate"],
            record["tenure_months"]
        )

    # Recompute LTV if collateral changed
    if "collateral_value" in update_data:
        record["ltv_ratio"] = _calculate_ltv(record["loan_amount"], record.get("collateral_value"))

    record["updated_at"] = datetime.utcnow()
    return record


def delete_loan(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    if loan_id not in store[LOANS_COLLECTION]:
        return None

    loan = store[LOANS_COLLECTION][loan_id]
    if loan["status"] != "draft":
        return {"error": "Can only delete loans in draft status"}

    del store[LOANS_COLLECTION][loan_id]
    return {"success": True}


def approve_loan(store: dict[str, Any], loan_id: str, data: LoanApproval) -> Optional[dict]:
    record = store[LOANS_COLLECTION].get(loan_id)
    if not record:
        return None

    if record["status"] != "under_review":
        return {"error": "Can only approve loans in under_review status"}

    record["approved_amount"] = data.approved_amount
    record["approved_interest_rate"] = data.approved_interest_rate
    record["approval_notes"] = data.approval_notes
    record["status"] = "approved"
    record["emi_amount"] = _calculate_emi(
        data.approved_amount,
        data.approved_interest_rate,
        record["tenure_months"]
    )
    record["updated_at"] = datetime.utcnow()
    return record


def reject_loan(store: dict[str, Any], loan_id: str, data: LoanRejection) -> Optional[dict]:
    record = store[LOANS_COLLECTION].get(loan_id)
    if not record:
        return None

    if record["status"] != "under_review":
        return {"error": "Can only reject loans in under_review status"}

    record["rejection_reason"] = data.rejection_reason
    record["status"] = "rejected"
    record["updated_at"] = datetime.utcnow()
    return record


# Payment functions
def create_payment(store: dict[str, Any], data: PaymentCreate) -> dict:
    # Validate loan exists
    loan = store[LOANS_COLLECTION].get(data.loan_id)
    if not loan:
        return {"error": "Loan not found"}

    # Validate loan is in disbursed or active status
    if loan["status"] not in ["disbursed", "active"]:
        return {"error": "Can only record payments for disbursed or active loans"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    # Calculate principal/interest split (simplified - 60/40 split)
    principal_component = round(data.amount * 0.6, 2)
    interest_component = round(data.amount * 0.4, 2)

    customer = store[CUSTOMERS_COLLECTION].get(loan["customer_id"])
    customer_name = customer["full_name"] if customer else "Unknown"

    record = {
        "id": record_id,
        "payment_number": _next_payment_number(store),
        **data.model_dump(),
        "loan_number": loan["loan_number"],
        "customer_name": customer_name,
        "principal_component": principal_component,
        "interest_component": interest_component,
        "status": "pending",
        "created_at": now,
        "updated_at": now
    }
    store[PAYMENTS_COLLECTION][record_id] = record

    # Update loan total paid and outstanding balance
    total_paid = _calculate_total_paid(store, data.loan_id)
    loan["total_paid"] = total_paid
    loan["outstanding_balance"] = round(loan["loan_amount"] - total_paid, 2)
    loan["updated_at"] = now

    return record


def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    return store[PAYMENTS_COLLECTION].get(payment_id)


def get_payments(store: dict[str, Any], loan_id: str = None, status: str = None,
                 payment_mode: str = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PAYMENTS_COLLECTION].values())

    # Filters
    if loan_id:
        items = [i for i in items if i.get("loan_id") == loan_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if payment_mode:
        items = [i for i in items if i.get("payment_mode") == payment_mode]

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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


# Dashboard function
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    customers = list(store[CUSTOMERS_COLLECTION].values())
    loans = list(store[LOANS_COLLECTION].values())
    payments = list(store[PAYMENTS_COLLECTION].values())

    total_customers = len(customers)
    total_loans = len(loans)

    # Total disbursed amount (loans in disbursed, active, closed, npa status)
    disbursed_statuses = ["disbursed", "active", "closed", "npa"]
    total_disbursed_amount = sum(
        loan.get("approved_amount") or loan.get("loan_amount", 0)
        for loan in loans if loan.get("status") in disbursed_statuses
    )

    # Total outstanding balance
    total_outstanding_balance = sum(
        loan.get("loan_amount", 0) - _calculate_total_paid(store, loan["id"])
        for loan in loans if loan.get("status") in ["disbursed", "active", "npa"]
    )

    # Loans by status
    loans_by_status = {}
    for loan in loans:
        status = loan.get("status", "unknown")
        loans_by_status[status] = loans_by_status.get(status, 0) + 1

    # Loans by type
    loans_by_type = {}
    for loan in loans:
        loan_type = loan.get("loan_type", "unknown")
        loans_by_type[loan_type] = loans_by_type.get(loan_type, 0) + 1

    # NPA count and amount
    npa_loans = [loan for loan in loans if loan.get("status") == "npa"]
    npa_count = len(npa_loans)
    npa_amount = sum(loan.get("outstanding_balance", 0) for loan in npa_loans)

    # Pending approvals
    pending_approvals = sum(1 for loan in loans if loan.get("status") == "under_review")

    # Recent payments (last 30 days)
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    recent_payments = [
        p for p in payments
        if p.get("created_at") and p["created_at"] >= thirty_days_ago
    ]
    recent_payments_count = len(recent_payments)
    recent_payments_amount = sum(p.get("amount", 0) for p in recent_payments)

    return {
        "total_customers": total_customers,
        "total_loans": total_loans,
        "total_disbursed_amount": round(total_disbursed_amount, 2),
        "total_outstanding_balance": round(total_outstanding_balance, 2),
        "loans_by_status": loans_by_status,
        "loans_by_type": loans_by_type,
        "npa_count": npa_count,
        "npa_amount": round(npa_amount, 2),
        "pending_approvals": pending_approvals,
        "recent_payments_count": recent_payments_count,
        "recent_payments_amount": round(recent_payments_amount, 2)
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()

    if store[CUSTOMERS_COLLECTION]:
        return  # Already seeded

    # Create sample customers
    customer1_data = CustomerCreate(
        full_name="Rajesh Kumar Sharma",
        email="rajesh.sharma@email.com",
        phone="9876543210",
        date_of_birth=date(1985, 5, 15),
        pan_number="ABCDE1234F",
        aadhaar_number="123456789012",
        address="42, MG Road, Koramangala",
        city="Bangalore",
        state="Karnataka",
        pincode="560034",
        employment_type="salaried",
        annual_income=1200000.00
    )
    customer1 = create_customer(store, customer1_data)
    customer1["kyc_status"] = "verified"
    customer1["credit_score"] = 750

    customer2_data = CustomerCreate(
        full_name="Priya Venkatesh",
        email="priya.v@email.com",
        phone="9876543211",
        date_of_birth=date(1990, 8, 22),
        pan_number="FGHIJ5678K",
        aadhaar_number="234567890123",
        address="15, Anna Nagar",
        city="Chennai",
        state="Tamil Nadu",
        pincode="600040",
        employment_type="self_employed",
        annual_income=1800000.00
    )
    customer2 = create_customer(store, customer2_data)
    customer2["kyc_status"] = "verified"
    customer2["credit_score"] = 780

    customer3_data = CustomerCreate(
        full_name="Amit Patel",
        email="amit.patel@email.com",
        phone="9876543212",
        date_of_birth=date(1978, 3, 10),
        pan_number="KLMNO9012P",
        aadhaar_number="345678901234",
        address="78, SG Highway",
        city="Ahmedabad",
        state="Gujarat",
        pincode="380015",
        employment_type="business",
        annual_income=3500000.00
    )
    customer3 = create_customer(store, customer3_data)
    customer3["kyc_status"] = "pending"
    customer3["credit_score"] = 720

    customer4_data = CustomerCreate(
        full_name="Sneha Gupta",
        email="sneha.gupta@email.com",
        phone="9876543213",
        date_of_birth=date(1995, 12, 5),
        pan_number="PQRST3456U",
        address="23, Connaught Place",
        city="New Delhi",
        state="Delhi",
        pincode="110001",
        employment_type="salaried",
        annual_income=800000.00
    )
    customer4 = create_customer(store, customer4_data)
    customer4["kyc_status"] = "verified"
    customer4["credit_score"] = 690

    # Create sample loans
    loan1_data = LoanCreate(
        customer_id=customer1["id"],
        loan_type="home",
        loan_amount=500000.00,
        tenure_months=240,
        interest_rate=8.5,
        purpose="Purchase of residential property",
        collateral_value=650000.00,
        collateral_description="2BHK Apartment in Koramangala"
    )
    loan1 = create_loan(store, loan1_data)
    loan1["status"] = "active"
    loan1["approved_amount"] = 500000.00
    loan1["approved_interest_rate"] = 8.5
    loan1["disbursement_date"] = date.today() - timedelta(days=180)
    loan1["next_due_date"] = date.today() + timedelta(days=15)
    loan1["risk_rating"] = "AA"

    loan2_data = LoanCreate(
        customer_id=customer2["id"],
        loan_type="personal",
        loan_amount=25000.00,
        tenure_months=36,
        interest_rate=12.0,
        purpose="Home renovation"
    )
    loan2 = create_loan(store, loan2_data)
    loan2["status"] = "under_review"
    loan2["risk_rating"] = "A"

    loan3_data = LoanCreate(
        customer_id=customer3["id"],
        loan_type="sme",
        loan_amount=200000.00,
        tenure_months=60,
        interest_rate=11.0,
        purpose="Business expansion - new machinery",
        collateral_value=250000.00,
        collateral_description="Industrial machinery and equipment"
    )
    loan3 = create_loan(store, loan3_data)
    loan3["status"] = "approved"
    loan3["approved_amount"] = 180000.00
    loan3["approved_interest_rate"] = 10.5
    loan3["risk_rating"] = "BBB"

    loan4_data = LoanCreate(
        customer_id=customer4["id"],
        loan_type="auto",
        loan_amount=35000.00,
        tenure_months=48,
        interest_rate=9.5,
        purpose="Purchase of new vehicle",
        collateral_value=40000.00,
        collateral_description="Honda City 2024 Model"
    )
    loan4 = create_loan(store, loan4_data)
    loan4["status"] = "disbursed"
    loan4["approved_amount"] = 35000.00
    loan4["approved_interest_rate"] = 9.5
    loan4["disbursement_date"] = date.today() - timedelta(days=30)
    loan4["next_due_date"] = date.today() - timedelta(days=5)
    loan4["risk_rating"] = "A"

    # Create sample payments
    now = datetime.utcnow()

    payment1 = {
        "id": str(uuid.uuid4()),
        "payment_number": _next_payment_number(store),
        "loan_id": loan1["id"],
        "loan_number": loan1["loan_number"],
        "customer_name": customer1["full_name"],
        "amount": 4500.00,
        "principal_component": 2700.00,
        "interest_component": 1800.00,
        "payment_mode": "neft",
        "payment_date": date.today() - timedelta(days=30),
        "status": "completed",
        "reference_number": "NEFT202401001",
        "remarks": "EMI payment for January",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30)
    }
    store[PAYMENTS_COLLECTION][payment1["id"]] = payment1

    payment2 = {
        "id": str(uuid.uuid4()),
        "payment_number": _next_payment_number(store),
        "loan_id": loan1["id"],
        "loan_number": loan1["loan_number"],
        "customer_name": customer1["full_name"],
        "amount": 4500.00,
        "principal_component": 2750.00,
        "interest_component": 1750.00,
        "payment_mode": "rtgs",
        "payment_date": date.today() - timedelta(days=1),
        "status": "completed",
        "reference_number": "RTGS202402001",
        "remarks": "EMI payment for February",
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1)
    }
    store[PAYMENTS_COLLECTION][payment2["id"]] = payment2

    payment3 = {
        "id": str(uuid.uuid4()),
        "payment_number": _next_payment_number(store),
        "loan_id": loan4["id"],
        "loan_number": loan4["loan_number"],
        "customer_name": customer4["full_name"],
        "amount": 900.00,
        "principal_component": 540.00,
        "interest_component": 360.00,
        "payment_mode": "imps",
        "payment_date": date.today() - timedelta(days=5),
        "status": "completed",
        "reference_number": "IMPS202402001",
        "remarks": "First EMI payment",
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5)
    }
    store[PAYMENTS_COLLECTION][payment3["id"]] = payment3