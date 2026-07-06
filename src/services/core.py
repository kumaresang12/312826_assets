import uuid
import random
from datetime import datetime, date, timedelta
from decimal import Decimal
from typing import Any, Optional
from src.schemas import (
    CustomerRequest, LoanApplicationRequest, LoanApprovalRequest, 
    LoanRejectionRequest, LoanDisbursementRequest, PaymentRequest
)

# Collection names
CUSTOMERS_COLLECTION = "customers"
LOAN_APPLICATIONS_COLLECTION = "loan_applications"
LOANS_COLLECTION = "loans"
EMI_SCHEDULES_COLLECTION = "emi_schedules"
PAYMENTS_COLLECTION = "payments"

# Customer management
def _next_customer_number(store: dict[str, Any]) -> str:
    count = len(store[CUSTOMERS_COLLECTION])
    return f"CUST-{count + 1:04d}"

def create_customer(store: dict[str, Any], data: CustomerRequest) -> dict:
    # Check for duplicate email, phone, PAN, Aadhaar
    customers = list(store[CUSTOMERS_COLLECTION].values())
    for customer in customers:
        if customer["email"] == data.email:
            raise ValueError("Email already exists")
        if customer["phone"] == data.phone:
            raise ValueError("Phone already exists")
        if customer["pan_number"] == data.pan_number:
            raise ValueError("PAN number already exists")
        if customer["aadhaar_number"] == data.aadhaar_number:
            raise ValueError("Aadhaar number already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Generate CIBIL score (random for demo)
    cibil_score = random.randint(300, 900)
    
    record = {
        "id": record_id,
        "customer_number": _next_customer_number(store),
        "cibil_score": cibil_score,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[CUSTOMERS_COLLECTION][record_id] = record
    return record

def get_customers(store: dict[str, Any], search: str = None, status: str = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CUSTOMERS_COLLECTION].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in i.get("email", "").lower() or
            search_lower in i.get("phone", "").lower()
        )]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    return store[CUSTOMERS_COLLECTION].get(customer_id)

def update_customer(store: dict[str, Any], customer_id: str, data: CustomerRequest) -> Optional[dict]:
    record = store[CUSTOMERS_COLLECTION].get(customer_id)
    if not record:
        return None
    
    # Check for duplicate constraints (excluding current record)
    customers = [c for c in store[CUSTOMERS_COLLECTION].values() if c["id"] != customer_id]
    for customer in customers:
        if customer["email"] == data.email:
            raise ValueError("Email already exists")
        if customer["phone"] == data.phone:
            raise ValueError("Phone already exists")
        if customer["pan_number"] == data.pan_number:
            raise ValueError("PAN number already exists")
        if customer["aadhaar_number"] == data.aadhaar_number:
            raise ValueError("Aadhaar number already exists")
    
    # Update all fields except immutable ones
    update_data = data.model_dump()
    for field, value in update_data.items():
        if field not in ["id", "customer_number"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

# Loan Application management
def _next_application_number(store: dict[str, Any]) -> str:
    count = len(store[LOAN_APPLICATIONS_COLLECTION])
    return f"APP-{count + 1:04d}"

def _calculate_risk_tier(cibil_score: int) -> str:
    if cibil_score > 750:
        return "green"
    elif cibil_score >= 650:
        return "yellow"
    else:
        return "red"

def create_loan_application(store: dict[str, Any], data: LoanApplicationRequest) -> dict:
    # Validate customer exists
    customer = store[CUSTOMERS_COLLECTION].get(data.customer_id)
    if not customer:
        raise ValueError("Customer not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get customer's CIBIL score and calculate risk tier
    cibil_score = customer.get("cibil_score", 650)
    risk_tier = _calculate_risk_tier(cibil_score)
    
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        "status": "pending",
        "risk_tier": risk_tier,
        "cibil_score": cibil_score,
        "approved_amount": None,
        "approved_rate": None,
        "rejection_reason": None,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[LOAN_APPLICATIONS_COLLECTION][record_id] = record
    return record

def get_loan_applications(store: dict[str, Any], status: str = None, customer_id: str = None,
                         risk_tier: str = None, sort_by: str = "created_at", order: str = "desc",
                         page: int = 1, page_size: int = 20) -> dict:
    items = list(store[LOAN_APPLICATIONS_COLLECTION].values())
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    if risk_tier:
        items = [i for i in items if i.get("risk_tier") == risk_tier]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[LOAN_APPLICATIONS_COLLECTION].get(application_id)

def approve_loan_application(store: dict[str, Any], application_id: str, approval_data: LoanApprovalRequest) -> Optional[dict]:
    application = store[LOAN_APPLICATIONS_COLLECTION].get(application_id)
    if not application:
        return None
    
    if application["status"] != "pending":
        raise ValueError("Application is not pending")
    
    # Update application
    application.update({
        "status": "approved",
        "approved_amount": approval_data.approved_amount,
        "approved_rate": approval_data.approved_rate,
        "tenure_months": approval_data.tenure_months,
        "updated_at": datetime.utcnow()
    })
    
    # Create corresponding loan
    _create_loan_from_application(store, application, approval_data)
    
    return application

def reject_loan_application(store: dict[str, Any], application_id: str, rejection_data: LoanRejectionRequest) -> Optional[dict]:
    application = store[LOAN_APPLICATIONS_COLLECTION].get(application_id)
    if not application:
        return None
    
    if application["status"] != "pending":
        raise ValueError("Application is not pending")
    
    application.update({
        "status": "rejected",
        "rejection_reason": rejection_data.reason,
        "updated_at": datetime.utcnow()
    })
    
    return application

# Loan management
def _next_loan_number(store: dict[str, Any]) -> str:
    count = len(store[LOANS_COLLECTION])
    return f"LOAN-{count + 1:04d}"

def _calculate_emi(principal: Decimal, rate: Decimal, tenure_months: int) -> Decimal:
    """Calculate EMI using reducing balance method"""
    monthly_rate = rate / Decimal(12) / Decimal(100)
    if monthly_rate == 0:
        return principal / Decimal(tenure_months)
    
    numerator = principal * monthly_rate * ((1 + monthly_rate) ** tenure_months)
    denominator = ((1 + monthly_rate) ** tenure_months) - 1
    return numerator / denominator

def _create_loan_from_application(store: dict[str, Any], application: dict, approval_data: LoanApprovalRequest) -> dict:
    loan_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    principal_amount = approval_data.approved_amount
    interest_rate = approval_data.approved_rate
    tenure_months = approval_data.tenure_months
    
    emi_amount = _calculate_emi(principal_amount, interest_rate, tenure_months)
    maturity_date = date.today() + timedelta(days=tenure_months * 30)
    
    loan = {
        "id": loan_id,
        "loan_number": _next_loan_number(store),
        "customer_id": application["customer_id"],
        "application_id": application["id"],
        "principal_amount": principal_amount,
        "interest_rate": interest_rate,
        "tenure_months": tenure_months,
        "emi_amount": emi_amount,
        "outstanding_balance": principal_amount,
        "next_due_date": None,
        "status": "approved",
        "disbursement_date": None,
        "maturity_date": maturity_date,
        "calculation_method": "reducing_balance",
        "created_at": now,
        "updated_at": now,
    }
    
    store[LOANS_COLLECTION][loan_id] = loan
    return loan

def get_loans(store: dict[str, Any], customer_id: str = None, status: str = None,
              sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[LOANS_COLLECTION].values())
    
    # Filters
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_loan(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    return store[LOANS_COLLECTION].get(loan_id)

def disburse_loan(store: dict[str, Any], loan_id: str, disbursement_data: LoanDisbursementRequest) -> Optional[dict]:
    loan = store[LOANS_COLLECTION].get(loan_id)
    if not loan:
        return None
    
    if loan["status"] != "approved":
        raise ValueError("Loan is not approved")
    
    disbursement_date = disbursement_data.disbursement_date or date.today()
    first_due_date = disbursement_date + timedelta(days=30)
    
    loan.update({
        "status": "active",
        "disbursement_date": disbursement_date,
        "next_due_date": first_due_date,
        "updated_at": datetime.utcnow()
    })
    
    # Generate EMI schedule
    _generate_emi_schedule(store, loan, disbursement_date)
    
    return loan

def _generate_emi_schedule(store: dict[str, Any], loan: dict, start_date: date) -> None:
    principal_amount = loan["principal_amount"]
    interest_rate = loan["interest_rate"]
    tenure_months = loan["tenure_months"]
    emi_amount = loan["emi_amount"]
    
    monthly_rate = interest_rate / Decimal(12) / Decimal(100)
    outstanding = principal_amount
    
    for emi_number in range(1, tenure_months + 1):
        due_date = start_date + timedelta(days=emi_number * 30)
        
        interest_amount = outstanding * monthly_rate
        principal_amount_emi = emi_amount - interest_amount
        outstanding -= principal_amount_emi
        
        # Ensure outstanding doesn't go negative in last EMI
        if emi_number == tenure_months:
            principal_amount_emi += outstanding
            outstanding = Decimal(0)
        
        schedule_id = str(uuid.uuid4())
        schedule = {
            "id": schedule_id,
            "loan_id": loan["id"],
            "emi_number": emi_number,
            "due_date": due_date,
            "principal_amount": principal_amount_emi,
            "interest_amount": interest_amount,
            "total_emi": emi_amount,
            "outstanding_balance": outstanding,
            "payment_status": "pending",
            "paid_amount": Decimal(0),
            "payment_date": None,
            "created_at": datetime.utcnow()
        }
        
        store[EMI_SCHEDULES_COLLECTION][schedule_id] = schedule

def get_emi_schedule(store: dict[str, Any], loan_id: str) -> Optional[list]:
    # Check if loan exists
    if loan_id not in store[LOANS_COLLECTION]:
        return None
    
    schedules = [s for s in store[EMI_SCHEDULES_COLLECTION].values() 
                if s.get("loan_id") == loan_id]
    schedules.sort(key=lambda s: s["emi_number"])
    
    return schedules

# Payment management
def _next_payment_number(store: dict[str, Any]) -> str:
    count = len(store[PAYMENTS_COLLECTION])
    return f"PAY-{count + 1:04d}"

def create_payment(store: dict[str, Any], data: PaymentRequest) -> dict:
    # Validate loan exists
    loan = store[LOANS_COLLECTION].get(data.loan_id)
    if not loan:
        raise ValueError("Loan not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    payment_date = data.payment_date or date.today()
    
    # Payment allocation logic (simplified)
    amount = data.amount
    principal_allocated = amount * Decimal("0.7")  # 70% to principal
    interest_allocated = amount * Decimal("0.3")   # 30% to interest
    penalty_allocated = Decimal(0)
    
    record = {
        "id": record_id,
        "payment_number": _next_payment_number(store),
        "status": "success",
        "principal_allocated": principal_allocated,
        "interest_allocated": interest_allocated,
        "penalty_allocated": penalty_allocated,
        "processed_at": now,
        "payment_date": payment_date,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    # Update loan outstanding balance
    loan["outstanding_balance"] -= principal_allocated
    if loan["outstanding_balance"] <= 0:
        loan["outstanding_balance"] = Decimal(0)
        loan["status"] = "closed"
    loan["updated_at"] = now
    
    store[PAYMENTS_COLLECTION][record_id] = record
    return record

def get_payments(store: dict[str, Any], loan_id: str = None, customer_id: str = None,
                status: str = None, payment_type: str = None,
                sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PAYMENTS_COLLECTION].values())
    
    # Filters
    if loan_id:
        items = [i for i in items if i.get("loan_id") == loan_id]
    if customer_id:
        # Filter by customer through loan relationship
        loan_ids = [l["id"] for l in store[LOANS_COLLECTION].values() 
                   if l.get("customer_id") == customer_id]
        items = [i for i in items if i.get("loan_id") in loan_ids]
    if status:
        items = [i for i in items if i.get("status") == status]
    if payment_type:
        items = [i for i in items if i.get("payment_type") == payment_type]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    return store[PAYMENTS_COLLECTION].get(payment_id)

# Dashboard stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    customers = list(store[CUSTOMERS_COLLECTION].values())
    loans = list(store[LOANS_COLLECTION].values())
    applications = list(store[LOAN_APPLICATIONS_COLLECTION].values())
    payments = list(store[PAYMENTS_COLLECTION].values())
    
    # Calculate stats
    total_customers = len(customers)
    active_loans = len([l for l in loans if l.get("status") == "active"])
    
    total_disbursed = sum(
        l.get("principal_amount", 0) for l in loans 
        if l.get("disbursement_date") is not None
    )
    
    outstanding_amount = sum(
        l.get("outstanding_balance", 0) for l in loans 
        if l.get("status") == "active"
    )
    
    overdue_loans = len([l for l in loans if l.get("status") == "overdue"])
    overdue_amount = sum(
        l.get("outstanding_balance", 0) for l in loans 
        if l.get("status") == "overdue"
    )
    
    pending_applications = len([a for a in applications if a.get("status") == "pending"])
    
    # Collections this month (simplified)
    current_month = datetime.utcnow().replace(day=1)
    collections_this_month = sum(
        p.get("amount", 0) for p in payments 
        if p.get("created_at", datetime.min) >= current_month and p.get("status") == "success"
    )
    
    return {
        "total_customers": total_customers,
        "active_loans": active_loans,
        "total_disbursed": total_disbursed,
        "outstanding_amount": outstanding_amount,
        "overdue_loans": overdue_loans,
        "overdue_amount": overdue_amount,
        "pending_applications": pending_applications,
        "collections_this_month": collections_this_month
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    if store[CUSTOMERS_COLLECTION]:
        return  # Already seeded
    
    # Create sample customers
    customers_data = [
        {
            "name": "Rajesh Kumar", "email": "rajesh.kumar@email.com", "phone": "9876543210",
            "pan_number": "ABCDE1234F", "aadhaar_number": "123456789012",
            "date_of_birth": date(1985, 5, 15), "annual_income": Decimal("600000"),
            "employment_type": "salaried", "address": "123 MG Road", "city": "Mumbai",
            "state": "Maharashtra", "pincode": "400001", "status": "active"
        },
        {
            "name": "Priya Sharma", "email": "priya.sharma@email.com", "phone": "9876543211",
            "pan_number": "FGHIJ5678K", "aadhaar_number": "123456789013",
            "date_of_birth": date(1990, 8, 20), "annual_income": Decimal("800000"),
            "employment_type": "self_employed", "address": "456 Park Street", "city": "Delhi",
            "state": "Delhi", "pincode": "110001", "status": "active"
        },
        {
            "name": "Amit Patel", "email": "amit.patel@email.com", "phone": "9876543212",
            "pan_number": "LMNOP9012Q", "aadhaar_number": "123456789014",
            "date_of_birth": date(1982, 12, 10), "annual_income": Decimal("1200000"),
            "employment_type": "business_owner", "address": "789 Commercial Street", "city": "Bangalore",
            "state": "Karnataka", "pincode": "560001", "status": "active"
        }
    ]
    
    created_customers = []
    for customer_data in customers_data:
        customer_req = CustomerRequest(**customer_data)
        customer = create_customer(store, customer_req)
        created_customers.append(customer)
    
    # Create sample loan applications
    applications_data = [
        {
            "customer_id": created_customers[0]["id"], "requested_amount": Decimal("500000"),
            "tenure_months": 60, "purpose": "home_loan", "monthly_income": Decimal("50000"),
            "existing_emi": Decimal("0")
        },
        {
            "customer_id": created_customers[1]["id"], "requested_amount": Decimal("300000"),
            "tenure_months": 36, "purpose": "personal_loan", "monthly_income": Decimal("66000"),
            "existing_emi": Decimal("5000")
        },
        {
            "customer_id": created_customers[2]["id"], "requested_amount": Decimal("1000000"),
            "tenure_months": 84, "purpose": "business_loan", "monthly_income": Decimal("100000"),
            "existing_emi": Decimal("0")
        }
    ]
    
    for app_data in applications_data:
        app_req = LoanApplicationRequest(**app_data)
        create_loan_application(store, app_req)