import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from math import pow
from src.schemas import (
    CustomerRequest, LoanApplicationRequest, LoanApprovalRequest, PaymentRequest
)

# Collection names
CUSTOMERS_COLLECTION = "customers"
LOAN_APPLICATIONS_COLLECTION = "loan_applications"
LOANS_COLLECTION = "loans"
PAYMENTS_COLLECTION = "payments"

# Customer Management
def create_customer(store: dict[str, Any], data: CustomerRequest) -> dict:
    # Validate email and PAN uniqueness
    for customer in store[CUSTOMERS_COLLECTION].values():
        if customer["email"] == data.email:
            raise ValueError("Email already exists")
        if customer["pan_number"] == data.pan_number:
            raise ValueError("PAN number already exists")
    
    record_id = str(uuid.uuid4())
    customer_number = _next_customer_number(store)
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "customer_number": customer_number,
        **data.model_dump(),
        "status": "pending",
        "kyc_status": "pending",
        "credit_score": _fetch_credit_score(data.pan_number),
        "created_at": now,
        "updated_at": now,
    }
    
    store[CUSTOMERS_COLLECTION][record_id] = record
    return record

def get_customers(store: dict[str, Any], search: str = None, status: list[str] = None,
                 kyc_status: list[str] = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CUSTOMERS_COLLECTION].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if (search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower() or
                search_lower in str(i.get('email', '')).lower() or
                search_lower in str(i.get('phone', '')).lower() or
                search_lower in str(i.get('customer_number', '')).lower())
        ]
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") in status]
    if kyc_status:
        items = [i for i in items if i.get("kyc_status") in kyc_status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    return store[CUSTOMERS_COLLECTION].get(customer_id)

def update_customer(store: dict[str, Any], customer_id: str, data: CustomerRequest) -> Optional[dict]:
    record = store[CUSTOMERS_COLLECTION].get(customer_id)
    if not record:
        return None
    
    # Validate email and PAN uniqueness if changed
    for cid, customer in store[CUSTOMERS_COLLECTION].items():
        if cid != customer_id:
            if customer["email"] == data.email:
                raise ValueError("Email already exists")
            if customer["pan_number"] == data.pan_number:
                raise ValueError("PAN number already exists")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

# Loan Application Management
def create_loan_application(store: dict[str, Any], data: LoanApplicationRequest) -> dict:
    # Validate customer exists
    customer = store[CUSTOMERS_COLLECTION].get(data.customer_id)
    if not customer:
        raise ValueError("Customer not found")
    
    record_id = str(uuid.uuid4())
    application_number = _next_application_number(store)
    now = datetime.utcnow()
    
    risk_score = _calculate_risk_score(data, customer)
    
    record = {
        "id": record_id,
        "application_number": application_number,
        "customer_name": f"{customer['first_name']} {customer['last_name']}",
        **data.model_dump(),
        "status": "draft",
        "risk_score": risk_score,
        "credit_bureau_score": customer.get("credit_score"),
        "created_at": now,
        "updated_at": now,
    }
    
    store[LOAN_APPLICATIONS_COLLECTION][record_id] = record
    return record

def get_loan_applications(store: dict[str, Any], search: str = None, status: list[str] = None,
                         loan_type: list[str] = None, customer_id: str = None,
                         sort_by: str = "created_at", order: str = "desc",
                         page: int = 1, page_size: int = 20) -> dict:
    items = list(store[LOAN_APPLICATIONS_COLLECTION].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if (search_lower in str(i.get('application_number', '')).lower() or
                search_lower in str(i.get('customer_name', '')).lower())
        ]
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") in status]
    if loan_type:
        items = [i for i in items if i.get("loan_type") in loan_type]
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[LOAN_APPLICATIONS_COLLECTION].get(application_id)

def update_loan_application(store: dict[str, Any], application_id: str, data: LoanApplicationRequest) -> Optional[dict]:
    record = store[LOAN_APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None
    
    # Only allow updates if status is draft or submitted
    if record.get("status") not in ["draft", "submitted"]:
        raise ValueError("Cannot update application in current status")
    
    # Validate customer exists
    customer = store[CUSTOMERS_COLLECTION].get(data.customer_id)
    if not customer:
        raise ValueError("Customer not found")
    
    for field, value in data.model_dump().items():
        record[field] = value
    
    record["customer_name"] = f"{customer['first_name']} {customer['last_name']}"
    record["updated_at"] = datetime.utcnow()
    
    return record

def submit_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[LOAN_APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None
    
    if record.get("status") != "draft":
        raise ValueError("Can only submit draft applications")
    
    record["status"] = "under_review"
    record["updated_at"] = datetime.utcnow()
    
    return record

def approve_loan_application(store: dict[str, Any], application_id: str, approval: LoanApprovalRequest) -> Optional[dict]:
    application = store[LOAN_APPLICATIONS_COLLECTION].get(application_id)
    if not application:
        return None
    
    if application.get("status") != "under_review":
        raise ValueError("Can only approve applications under review")
    
    # Update application
    application["status"] = "approved"
    application["approved_amount"] = approval.approved_amount
    application["interest_rate"] = approval.interest_rate
    application["tenure_months"] = approval.tenure_months
    application["approval_comments"] = approval.comments
    application["updated_at"] = datetime.utcnow()
    
    # Create loan record
    loan_id = str(uuid.uuid4())
    loan_number = _next_loan_number(store)
    now = datetime.utcnow()
    today = date.today()
    
    customer = store[CUSTOMERS_COLLECTION].get(application["customer_id"])
    
    loan_record = {
        "id": loan_id,
        "loan_number": loan_number,
        "application_id": application_id,
        "customer_id": application["customer_id"],
        "customer_name": application["customer_name"],
        "loan_type": application["loan_type"],
        "principal_amount": approval.approved_amount,
        "outstanding_amount": approval.approved_amount,
        "interest_rate": approval.interest_rate,
        "tenure_months": approval.tenure_months,
        "emi_amount": _calculate_emi(approval.approved_amount, approval.interest_rate, approval.tenure_months),
        "disbursement_date": today,
        "maturity_date": today + timedelta(days=approval.tenure_months * 30),
        "next_due_date": today + timedelta(days=30),
        "status": "active",
        "overdue_days": 0,
        "penalty_amount": Decimal("0"),
        "created_at": now,
        "updated_at": now,
    }
    
    store[LOANS_COLLECTION][loan_id] = loan_record
    
    return application

# Loan Management
def get_loans(store: dict[str, Any], search: str = None, status: list[str] = None,
              loan_type: list[str] = None, customer_id: str = None,
              sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[LOANS_COLLECTION].values())
    
    # Calculate computed fields
    for item in items:
        _compute_loan_fields(store, item)
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if (search_lower in str(i.get('loan_number', '')).lower() or
                search_lower in str(i.get('customer_name', '')).lower())
        ]
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") in status]
    if loan_type:
        items = [i for i in items if i.get("loan_type") in loan_type]
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_loan(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    loan = store[LOANS_COLLECTION].get(loan_id)
    if loan:
        _compute_loan_fields(store, loan)
    return loan

# Payment Management
def create_payment(store: dict[str, Any], loan_id: str, data: PaymentRequest) -> dict:
    # Validate loan exists and is active
    loan = store[LOANS_COLLECTION].get(loan_id)
    if not loan:
        raise ValueError("Loan not found")
    if loan.get("status") != "active":
        raise ValueError("Can only make payments on active loans")
    
    record_id = str(uuid.uuid4())
    payment_number = _next_payment_number(store)
    now = datetime.utcnow()
    
    # Calculate payment components
    principal_comp, interest_comp, penalty_comp = _calculate_payment_components(
        loan, data.amount
    )
    
    record = {
        "id": record_id,
        "payment_number": payment_number,
        "loan_id": loan_id,
        **data.model_dump(),
        "principal_component": principal_comp,
        "interest_component": interest_comp,
        "penalty_component": penalty_comp,
        "status": "completed",
        "created_at": now,
        "updated_at": now,
    }
    
    store[PAYMENTS_COLLECTION][record_id] = record
    
    # Update loan outstanding amount
    loan["outstanding_amount"] = max(Decimal("0"), loan["outstanding_amount"] - principal_comp)
    loan["penalty_amount"] = max(Decimal("0"), loan["penalty_amount"] - penalty_comp)
    
    # Check if loan is fully paid
    if loan["outstanding_amount"] == 0:
        loan["status"] = "closed"
    
    loan["updated_at"] = now
    
    return record

def get_loan_payments(store: dict[str, Any], loan_id: str, page: int = 1, page_size: int = 20) -> dict:
    # Validate loan exists
    loan = store[LOANS_COLLECTION].get(loan_id)
    if not loan:
        raise ValueError("Loan not found")
    
    items = [p for p in store[PAYMENTS_COLLECTION].values() if p.get("loan_id") == loan_id]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

# Dashboard
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    customers = list(store[CUSTOMERS_COLLECTION].values())
    loans = list(store[LOANS_COLLECTION].values())
    applications = list(store[LOAN_APPLICATIONS_COLLECTION].values())
    payments = list(store[PAYMENTS_COLLECTION].values())
    
    # Calculate stats
    total_customers = sum(1 for c in customers if c.get("status") == "active")
    active_loans = sum(1 for l in loans if l.get("status") == "active")
    pending_applications = sum(1 for a in applications if a.get("status") in ["submitted", "under_review"])
    total_disbursed = sum(Decimal(str(l.get("principal_amount", 0))) for l in loans)
    
    # Current month collections
    today = date.today()
    current_month_start = today.replace(day=1)
    monthly_collections = sum(
        Decimal(str(p.get("amount", 0))) for p in payments 
        if (p.get("payment_date") and 
            isinstance(p["payment_date"], date) and
            p["payment_date"] >= current_month_start and
            p.get("status") == "completed")
    )
    
    # Calculate overdue amount
    overdue_amount = Decimal("0")
    for loan in loans:
        if loan.get("status") == "active":
            _compute_loan_fields(store, loan)
            if loan.get("overdue_days", 0) > 0:
                overdue_amount += loan.get("penalty_amount", Decimal("0"))
    
    return {
        "total_customers": total_customers,
        "active_loans": active_loans,
        "pending_applications": pending_applications,
        "total_disbursed": total_disbursed,
        "monthly_collections": monthly_collections,
        "overdue_amount": overdue_amount,
    }

# Helper functions
def _next_customer_number(store: dict[str, Any]) -> str:
    count = len(store[CUSTOMERS_COLLECTION])
    return f"CUST-{count + 1:04d}"

def _next_application_number(store: dict[str, Any]) -> str:
    count = len(store[LOAN_APPLICATIONS_COLLECTION])
    return f"APP-{count + 1:05d}"

def _next_loan_number(store: dict[str, Any]) -> str:
    count = len(store[LOANS_COLLECTION])
    return f"LOAN-{count + 1:05d}"

def _next_payment_number(store: dict[str, Any]) -> str:
    count = len(store[PAYMENTS_COLLECTION])
    return f"PAY-{count + 1:06d}"

def _fetch_credit_score(pan_number: str) -> int:
    # Simulate credit bureau lookup
    return hash(pan_number) % 251 + 600  # Score between 600-850

def _calculate_risk_score(application: LoanApplicationRequest, customer: dict) -> int:
    # Simple risk scoring based on credit score, income, and loan amount
    credit_score = customer.get("credit_score", 650)
    monthly_income = application.monthly_income or Decimal("50000")
    requested_amount = application.requested_amount
    
    risk_score = 50  # Base risk
    
    # Credit score factor
    if credit_score >= 750:
        risk_score -= 20
    elif credit_score >= 700:
        risk_score -= 10
    elif credit_score < 600:
        risk_score += 20
    
    # Income to loan ratio
    loan_to_income = requested_amount / (monthly_income * 12) if monthly_income > 0 else 10
    if loan_to_income > 5:
        risk_score += 15
    elif loan_to_income < 2:
        risk_score -= 10
    
    return max(0, min(100, risk_score))

def _calculate_emi(principal: Decimal, annual_rate: Decimal, months: int) -> Decimal:
    # PMT formula: EMI = P * r * (1+r)^n / ((1+r)^n - 1)
    if annual_rate == 0:
        return principal / months
    
    monthly_rate = annual_rate / 100 / 12
    numerator = principal * monthly_rate * pow(1 + monthly_rate, months)
    denominator = pow(1 + monthly_rate, months) - 1
    
    return Decimal(str(numerator / denominator)).quantize(Decimal('0.01'))

def _compute_loan_fields(store: dict[str, Any], loan: dict) -> None:
    # Calculate outstanding amount from payments
    total_payments = sum(
        Decimal(str(p.get("principal_component", 0))) 
        for p in store[PAYMENTS_COLLECTION].values()
        if p.get("loan_id") == loan["id"] and p.get("status") == "completed"
    )
    loan["outstanding_amount"] = max(Decimal("0"), loan["principal_amount"] - total_payments)
    
    # Calculate overdue days
    today = date.today()
    next_due = loan.get("next_due_date")
    if isinstance(next_due, date) and next_due < today and loan.get("status") == "active":
        loan["overdue_days"] = (today - next_due).days
        # Calculate penalty (1% of outstanding per month overdue)
        months_overdue = loan["overdue_days"] / 30
        loan["penalty_amount"] = loan["outstanding_amount"] * Decimal("0.01") * Decimal(str(months_overdue))
    else:
        loan["overdue_days"] = 0
        loan["penalty_amount"] = Decimal("0")

def _calculate_payment_components(loan: dict, amount: Decimal) -> tuple[Decimal, Decimal, Decimal]:
    # Payment allocation: penalty first, then interest, then principal
    penalty_comp = min(amount, loan.get("penalty_amount", Decimal("0")))
    remaining = amount - penalty_comp
    
    # Simple interest calculation for current period
    outstanding = loan.get("outstanding_amount", Decimal("0"))
    monthly_rate = loan.get("interest_rate", Decimal("0")) / 100 / 12
    interest_due = outstanding * monthly_rate
    
    interest_comp = min(remaining, interest_due)
    remaining = remaining - interest_comp
    
    principal_comp = min(remaining, outstanding)
    
    return principal_comp, interest_comp, penalty_comp

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[CUSTOMERS_COLLECTION]:
        return  # Already seeded
    
    # Create sample customers
    from src.schemas import CustomerRequest
    
    customers_data = [
        {
            "first_name": "Rajesh", "last_name": "Kumar",
            "email": "rajesh.kumar@email.com", "phone": "9876543210",
            "date_of_birth": date(1985, 3, 15), "pan_number": "ABCDE1234F",
            "aadhar_number": "123456789012", "address": "123 MG Road, Bangalore",
            "city": "Bangalore", "state": "Karnataka", "pincode": "560001",
            "annual_income": Decimal("800000"), "employment_type": "salaried",
            "employer_name": "Tech Corp Ltd"
        },
        {
            "first_name": "Priya", "last_name": "Sharma",
            "email": "priya.sharma@email.com", "phone": "9876543211",
            "date_of_birth": date(1990, 7, 22), "pan_number": "FGHIJ5678K",
            "aadhar_number": "123456789013", "address": "456 Park Street, Mumbai",
            "city": "Mumbai", "state": "Maharashtra", "pincode": "400001",
            "annual_income": Decimal("1200000"), "employment_type": "self_employed",
            "employer_name": "Self Employed"
        },
        {
            "first_name": "Amit", "last_name": "Patel",
            "email": "amit.patel@email.com", "phone": "9876543212",
            "date_of_birth": date(1982, 11, 8), "pan_number": "KLMNO9012P",
            "aadhar_number": "123456789014", "address": "789 Ring Road, Delhi",
            "city": "Delhi", "state": "Delhi", "pincode": "110001",
            "annual_income": Decimal("1500000"), "employment_type": "business_owner",
            "employer_name": "Patel Industries"
        }
    ]
    
    created_customers = []
    for customer_data in customers_data:
        customer = create_customer(store, CustomerRequest(**customer_data))
        # Update status for demo
        customer["status"] = "active"
        customer["kyc_status"] = "verified"
        created_customers.append(customer)
    
    # Create sample loan applications
    from src.schemas import LoanApplicationRequest
    
    applications_data = [
        {
            "customer_id": created_customers[0]["id"],
            "loan_type": "personal",
            "requested_amount": Decimal("500000"),
            "tenure_months": 36,
            "purpose": "Home renovation and furniture",
            "monthly_income": Decimal("75000"),
            "existing_loans": Decimal("0")
        },
        {
            "customer_id": created_customers[1]["id"],
            "loan_type": "home",
            "requested_amount": Decimal("2500000"),
            "tenure_months": 240,
            "purpose": "Purchase of residential property",
            "monthly_income": Decimal("100000"),
            "existing_loans": Decimal("0"),
            "collateral_value": Decimal("3000000")
        },
        {
            "customer_id": created_customers[2]["id"],
            "loan_type": "sme",
            "requested_amount": Decimal("1000000"),
            "tenure_months": 60,
            "purpose": "Business expansion and equipment purchase",
            "monthly_income": Decimal("125000"),
            "existing_loans": Decimal("200000")
        }
    ]
    
    created_applications = []
    for app_data in applications_data:
        app = create_loan_application(store, LoanApplicationRequest(**app_data))
        app["status"] = "under_review"
        created_applications.append(app)
    
    # Approve first application and create loan
    from src.schemas import LoanApprovalRequest
    approval = LoanApprovalRequest(
        approved_amount=Decimal("450000"),
        interest_rate=Decimal("12.5"),
        tenure_months=36,
        comments="Approved based on good credit score and stable income"
    )
    approve_loan_application(store, created_applications[0]["id"], approval)