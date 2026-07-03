import uuid
import math
from datetime import datetime, date, timedelta
from decimal import Decimal
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import *
from src.database import get_store

_CUSTOMERS = "customers"
_LOAN_APPLICATIONS = "loan_applications"
_LOANS = "loans"
_PAYMENTS = "payments"

def _next_customer_number(store: dict[str, Any]) -> str:
    count = len(store[_CUSTOMERS])
    return f"CUST-{count + 1:06d}"

def _next_application_number(store: dict[str, Any]) -> str:
    count = len(store[_LOAN_APPLICATIONS])
    return f"APP-{count + 1:06d}"

def _next_loan_number(store: dict[str, Any]) -> str:
    count = len(store[_LOANS])
    return f"LOAN-{count + 1:06d}"

def _next_payment_number(store: dict[str, Any]) -> str:
    count = len(store[_PAYMENTS])
    return f"PAY-{count + 1:06d}"

def _calculate_emi(principal: Decimal, rate_percent: Decimal, months: int) -> Decimal:
    """Calculate EMI using standard loan amortization formula"""
    if rate_percent == 0:
        return principal / months
    
    monthly_rate = rate_percent / 100 / 12
    factor = (1 + monthly_rate) ** months
    emi = principal * monthly_rate * factor / (factor - 1)
    return round(emi, 2)

def _calculate_outstanding_balance(store: dict[str, Any], loan_id: str, principal: Decimal) -> Decimal:
    """Calculate outstanding balance from completed payments"""
    payments = [p for p in store[_PAYMENTS].values() 
               if p["loan_id"] == loan_id and p["status"] == "completed"]
    total_paid = sum(Decimal(p["amount"]) for p in payments)
    return max(Decimal("0"), principal - total_paid)

def _get_customer_name(store: dict[str, Any], customer_id: str) -> str:
    customer = store[_CUSTOMERS].get(customer_id)
    if not customer:
        return "Unknown"
    return f"{customer['first_name']} {customer['last_name']}"

def _get_loan_number(store: dict[str, Any], loan_id: str) -> str:
    loan = store[_LOANS].get(loan_id)
    return loan["loan_number"] if loan else "Unknown"

# Customer functions
def create_customer(store: dict[str, Any], data: CreateCustomerRequest) -> dict:
    # Check email uniqueness
    for customer in store[_CUSTOMERS].values():
        if customer["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    # Check PAN uniqueness if provided
    if data.pan_number:
        for customer in store[_CUSTOMERS].values():
            if customer.get("pan_number") == data.pan_number:
                raise HTTPException(status_code=422, detail="PAN number already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "customer_number": _next_customer_number(store),
        **data.model_dump(),
        "status": "active",
        "credit_score": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_CUSTOMERS][record_id] = record
    return record

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    return store[_CUSTOMERS].get(customer_id)

def update_customer(store: dict[str, Any], customer_id: str, data: UpdateCustomerRequest) -> Optional[dict]:
    record = store[_CUSTOMERS].get(customer_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def get_customers(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_CUSTOMERS].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in i["first_name"].lower() or
                search_lower in i["last_name"].lower() or
                search_lower in i["email"].lower()]
    
    # Status filter
    if status:
        items = [i for i in items if i["status"] == status]
    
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
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

# Loan Application functions
def create_loan_application(store: dict[str, Any], data: CreateLoanApplicationRequest) -> dict:
    # Validate customer exists
    if not store[_CUSTOMERS].get(data.customer_id):
        raise HTTPException(status_code=404, detail="Customer not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        "customer_name": _get_customer_name(store, data.customer_id),
        **data.model_dump(),
        "approved_amount": None,
        "interest_rate": None,
        "status": "draft",
        "risk_score": None,
        "remarks": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_LOAN_APPLICATIONS][record_id] = record
    return record

def get_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    application = store[_LOAN_APPLICATIONS].get(application_id)
    if application:
        # Refresh customer name
        application["customer_name"] = _get_customer_name(store, application["customer_id"])
    return application

def update_loan_application(store: dict[str, Any], application_id: str, data: UpdateLoanApplicationRequest) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    # Only allow updates when status is draft
    if record["status"] != "draft":
        raise HTTPException(status_code=422, detail="Can only update applications in draft status")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def approve_loan_application(store: dict[str, Any], application_id: str, approval_data: ApproveLoanRequest) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] != "under_review":
        raise HTTPException(status_code=422, detail="Can only approve applications under review")
    
    # Update application
    record["approved_amount"] = approval_data.approved_amount
    record["interest_rate"] = approval_data.interest_rate
    record["tenure_months"] = approval_data.tenure_months
    record["remarks"] = approval_data.remarks
    record["status"] = "approved"
    record["updated_at"] = datetime.utcnow()
    
    # Create corresponding loan
    loan_id = str(uuid.uuid4())
    now = datetime.utcnow()
    emi_amount = _calculate_emi(approval_data.approved_amount, approval_data.interest_rate, approval_data.tenure_months)
    
    loan = {
        "id": loan_id,
        "loan_number": _next_loan_number(store),
        "application_id": application_id,
        "customer_id": record["customer_id"],
        "customer_name": _get_customer_name(store, record["customer_id"]),
        "loan_type": record["loan_type"],
        "principal_amount": approval_data.approved_amount,
        "interest_rate": approval_data.interest_rate,
        "tenure_months": approval_data.tenure_months,
        "emi_amount": emi_amount,
        "outstanding_balance": approval_data.approved_amount,
        "next_emi_date": (date.today() + timedelta(days=30)).isoformat(),
        "status": "active",
        "disbursed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_LOANS][loan_id] = loan
    
    return record

def reject_loan_application(store: dict[str, Any], application_id: str, rejection_data: RejectLoanRequest) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] != "under_review":
        raise HTTPException(status_code=422, detail="Can only reject applications under review")
    
    record["status"] = "rejected"
    record["remarks"] = rejection_data.rejection_reason
    record["updated_at"] = datetime.utcnow()
    
    return record

def get_loan_applications(
    store: dict[str, Any],
    customer_id: str = None,
    status: str = None,
    loan_type: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_LOAN_APPLICATIONS].values())
    
    # Refresh customer names
    for item in items:
        item["customer_name"] = _get_customer_name(store, item["customer_id"])
    
    # Filters
    if customer_id:
        items = [i for i in items if i["customer_id"] == customer_id]
    
    if status:
        items = [i for i in items if i["status"] == status]
    
    if loan_type:
        items = [i for i in items if i["loan_type"] == loan_type]
    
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
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

# Loan functions
def get_loan(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    loan = store[_LOANS].get(loan_id)
    if loan:
        # Refresh calculated fields
        loan["customer_name"] = _get_customer_name(store, loan["customer_id"])
        loan["outstanding_balance"] = _calculate_outstanding_balance(store, loan_id, Decimal(loan["principal_amount"]))
        
        # Update overdue status
        if loan["next_emi_date"] and date.today() > date.fromisoformat(loan["next_emi_date"]):
            if loan["status"] == "active":
                loan["status"] = "overdue"
    
    return loan

def get_loans(
    store: dict[str, Any],
    customer_id: str = None,
    status: str = None,
    loan_type: str = None,
    sort_by: str = "disbursed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_LOANS].values())
    
    # Refresh calculated fields for all loans
    for item in items:
        item["customer_name"] = _get_customer_name(store, item["customer_id"])
        item["outstanding_balance"] = _calculate_outstanding_balance(store, item["id"], Decimal(item["principal_amount"]))
        
        # Update overdue status
        if item["next_emi_date"] and date.today() > date.fromisoformat(item["next_emi_date"]):
            if item["status"] == "active":
                item["status"] = "overdue"
    
    # Filters
    if customer_id:
        items = [i for i in items if i["customer_id"] == customer_id]
    
    if status:
        items = [i for i in items if i["status"] == status]
    
    if loan_type:
        items = [i for i in items if i["loan_type"] == loan_type]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "next_emi_date":
        items.sort(key=lambda i: i.get(sort_by) or "9999-12-31", reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_loan_emi_schedule(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    loan = store[_LOANS].get(loan_id)
    if not loan:
        return None
    
    principal = Decimal(loan["principal_amount"])
    rate = Decimal(loan["interest_rate"])
    months = loan["tenure_months"]
    emi = Decimal(loan["emi_amount"])
    
    schedule = []
    balance = principal
    start_date = date.fromisoformat(loan["disbursed_at"][:10])
    
    for i in range(months):
        due_date = start_date + timedelta(days=30 * (i + 1))
        
        # Calculate interest and principal components
        interest_amount = balance * rate / 100 / 12
        principal_amount = emi - interest_amount
        
        if i == months - 1:  # Last installment
            principal_amount = balance
            emi_amount = balance + interest_amount
        else:
            emi_amount = emi
        
        balance = max(Decimal("0"), balance - principal_amount)
        
        # Determine payment status (simplified logic)
        status = "paid" if due_date < date.today() else "pending"
        
        schedule.append({
            "installment_number": i + 1,
            "due_date": due_date.isoformat(),
            "principal_amount": round(principal_amount, 2),
            "interest_amount": round(interest_amount, 2),
            "total_amount": round(emi_amount, 2),
            "outstanding_balance": round(balance, 2),
            "status": status
        })
    
    return {
        "loan_id": loan_id,
        "schedule": schedule
    }

# Payment functions
def create_payment(store: dict[str, Any], data: CreatePaymentRequest) -> dict:
    # Validate loan exists and is active
    loan = store[_LOANS].get(data.loan_id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    
    if loan["status"] not in ["active", "overdue"]:
        raise HTTPException(status_code=422, detail="Cannot make payment for closed/defaulted loans")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "payment_number": _next_payment_number(store),
        "loan_number": _get_loan_number(store, data.loan_id),
        "customer_id": loan["customer_id"],
        "customer_name": _get_customer_name(store, loan["customer_id"]),
        **data.model_dump(),
        "status": "completed",  # Simplified - assume all payments succeed
        "transaction_id": f"TXN-{str(uuid.uuid4())[:8]}",
        "due_date": None,
        "paid_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_PAYMENTS][record_id] = record
    
    # Update loan outstanding balance
    new_balance = _calculate_outstanding_balance(store, data.loan_id, Decimal(loan["principal_amount"]))
    loan["outstanding_balance"] = new_balance
    
    # Update loan status if fully paid
    if new_balance == 0:
        loan["status"] = "closed"
        loan["next_emi_date"] = None
    
    return record

def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    payment = store[_PAYMENTS].get(payment_id)
    if payment:
        # Refresh joined data
        payment["loan_number"] = _get_loan_number(store, payment["loan_id"])
        payment["customer_name"] = _get_customer_name(store, payment["customer_id"])
    return payment

def get_payments(
    store: dict[str, Any],
    loan_id: str = None,
    customer_id: str = None,
    status: str = None,
    payment_type: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_PAYMENTS].values())
    
    # Refresh joined data
    for item in items:
        item["loan_number"] = _get_loan_number(store, item["loan_id"])
        item["customer_name"] = _get_customer_name(store, item["customer_id"])
    
    # Filters
    if loan_id:
        items = [i for i in items if i["loan_id"] == loan_id]
    
    if customer_id:
        items = [i for i in items if i["customer_id"] == customer_id]
    
    if status:
        items = [i for i in items if i["status"] == status]
    
    if payment_type:
        items = [i for i in items if i["payment_type"] == payment_type]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "due_date":
        items.sort(key=lambda i: i.get(sort_by) or "9999-12-31", reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed customers
    if store[_CUSTOMERS]:
        return  # Already seeded
    
    # Create sample customers
    from datetime import date
    
    customers_data = [
        {
            "first_name": "Rajesh",
            "last_name": "Kumar",
            "email": "rajesh.kumar@email.com",
            "phone": "+91-9876543210",
            "date_of_birth": date(1985, 3, 15),
            "address": "123 MG Road, Bangalore, Karnataka 560001",
            "pan_number": "ABCDE1234F",
            "annual_income": Decimal("1200000")
        },
        {
            "first_name": "Priya",
            "last_name": "Sharma",
            "email": "priya.sharma@email.com", 
            "phone": "+91-8765432109",
            "date_of_birth": date(1990, 7, 22),
            "address": "456 CP Market, Delhi 110001",
            "pan_number": "FGHIJ5678K",
            "annual_income": Decimal("800000")
        },
        {
            "first_name": "Amit",
            "last_name": "Patel",
            "email": "amit.patel@email.com",
            "phone": "+91-7654321098", 
            "date_of_birth": date(1982, 11, 8),
            "address": "789 SG Highway, Ahmedabad, Gujarat 380015",
            "pan_number": None,
            "annual_income": Decimal("1500000")
        }
    ]
    
    customer_ids = []
    for customer_data in customers_data:
        customer = create_customer(store, CreateCustomerRequest(**customer_data))
        customer_ids.append(customer["id"])
    
    # Create sample loan applications
    applications_data = [
        {
            "customer_id": customer_ids[0],
            "loan_type": "personal",
            "requested_amount": Decimal("500000"),
            "tenure_months": 36,
            "purpose": "Home renovation",
            "employment_type": "salaried",
            "monthly_income": Decimal("100000")
        },
        {
            "customer_id": customer_ids[1],
            "loan_type": "auto",
            "requested_amount": Decimal("800000"),
            "tenure_months": 60,
            "purpose": "Purchase new car",
            "employment_type": "salaried", 
            "monthly_income": Decimal("65000")
        }
    ]
    
    for app_data in applications_data:
        application = create_loan_application(store, CreateLoanApplicationRequest(**app_data))
        # Move to under_review status
        application["status"] = "under_review"
        
        # Approve first application
        if application["customer_id"] == customer_ids[0]:
            approve_loan_application(store, application["id"], ApproveLoanRequest(
                approved_amount=Decimal("450000"),
                interest_rate=Decimal("12.5"),
                tenure_months=36,
                remarks="Approved with standard terms"
            ))