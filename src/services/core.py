import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
import math

from src.database import get_store
from src.schemas import (
    CustomerCreate, CustomerUpdate,
    LoanApplicationCreate, LoanApplicationUpdate, ApprovalRequest, RejectionRequest,
    PaymentCreate
)

# Customer operations
_CUSTOMER_COLLECTION = "customers"

def create_customer(store: dict[str, Any], data: CustomerCreate) -> dict:
    # Check for duplicate email or PAN
    customers = list(store[_CUSTOMER_COLLECTION].values())
    for customer in customers:
        if customer["email"] == data.email:
            raise ValueError("Email already exists")
        if customer["pan_number"] == data.pan_number:
            raise ValueError("PAN number already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[_CUSTOMER_COLLECTION][record_id] = record
    return record

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    return store[_CUSTOMER_COLLECTION].get(customer_id)

def get_customers(store: dict[str, Any], search: str = None, status: str = None,
                  sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CUSTOMER_COLLECTION].values())

    # Search in name, email, phone
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("email", "")).lower() or
            search_lower in str(i.get("phone", "")).lower()
        )]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name") or "", reverse=reverse)
    elif sort_by == "email":
        items.sort(key=lambda i: i.get("email") or "", reverse=reverse)
    else:  # created_at
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    total_pages = (total + page_size - 1) // page_size

    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }

def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdate) -> Optional[dict]:
    record = store[_CUSTOMER_COLLECTION].get(customer_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate email if being updated
    if "email" in update_data and update_data["email"] != record["email"]:
        customers = list(store[_CUSTOMER_COLLECTION].values())
        for customer in customers:
            if customer["id"] != customer_id and customer["email"] == update_data["email"]:
                raise ValueError("Email already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Loan Application operations
_APPLICATION_COLLECTION = "loan_applications"

def _next_application_number(store: dict[str, Any]) -> str:
    count = len(store[_APPLICATION_COLLECTION])
    return f"APP-{count + 1:06d}"

def create_loan_application(store: dict[str, Any], data: LoanApplicationCreate) -> dict:
    # Verify customer exists
    customer = get_customer(store, data.customer_id)
    if not customer:
        raise ValueError("Customer not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        **data.model_dump(),
        "status": "submitted",
        "approved_amount": None,
        "interest_rate": None,
        "risk_score": None,
        "rejection_reason": None,
        "conditions": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_APPLICATION_COLLECTION][record_id] = record
    return record

def get_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[_APPLICATION_COLLECTION].get(application_id)

def get_loan_applications(store: dict[str, Any], customer_id: str = None, status: str = None,
                         loan_type: str = None, sort_by: str = "created_at", order: str = "desc",
                         page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_APPLICATION_COLLECTION].values())

    # Filters
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if loan_type:
        items = [i for i in items if i.get("loan_type") == loan_type]

    # Sort
    reverse = (order == "desc")
    if sort_by == "amount":
        items.sort(key=lambda i: i.get("requested_amount") or 0, reverse=reverse)
    elif sort_by == "application_number":
        items.sort(key=lambda i: i.get("application_number") or "", reverse=reverse)
    else:  # created_at
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    total_pages = (total + page_size - 1) // page_size

    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }

def update_loan_application(store: dict[str, Any], application_id: str, data: LoanApplicationUpdate) -> Optional[dict]:
    record = store[_APPLICATION_COLLECTION].get(application_id)
    if not record:
        return None
    
    # Only allow updates if status is submitted or under_review
    if record["status"] not in ["submitted", "under_review"]:
        raise ValueError("Cannot update application in current status")
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def approve_loan_application(store: dict[str, Any], application_id: str, approval_data: ApprovalRequest) -> Optional[dict]:
    record = store[_APPLICATION_COLLECTION].get(application_id)
    if not record:
        return None
    
    # Update application
    record["status"] = "approved"
    record["approved_amount"] = approval_data.approved_amount
    record["interest_rate"] = approval_data.interest_rate
    record["conditions"] = approval_data.conditions
    record["updated_at"] = datetime.utcnow()
    
    # Create corresponding loan
    create_loan_from_application(store, record, approval_data)
    
    return record

def reject_loan_application(store: dict[str, Any], application_id: str, rejection_data: RejectionRequest) -> Optional[dict]:
    record = store[_APPLICATION_COLLECTION].get(application_id)
    if not record:
        return None
    
    record["status"] = "rejected"
    record["rejection_reason"] = rejection_data.rejection_reason
    record["updated_at"] = datetime.utcnow()
    return record

# Loan operations
_LOAN_COLLECTION = "loans"

def _next_loan_number(store: dict[str, Any]) -> str:
    count = len(store[_LOAN_COLLECTION])
    return f"LN-{count + 1:06d}"

def _calculate_emi(principal: Decimal, rate: Decimal, tenure: int) -> Decimal:
    """Calculate EMI using standard amortization formula"""
    if rate == 0:
        return principal / tenure
    
    monthly_rate = float(rate) / 100 / 12
    emi = float(principal) * monthly_rate * (1 + monthly_rate) ** tenure / ((1 + monthly_rate) ** tenure - 1)
    return Decimal(str(round(emi, 2)))

def create_loan_from_application(store: dict[str, Any], application: dict, approval_data: ApprovalRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    
    emi_amount = _calculate_emi(approval_data.approved_amount, approval_data.interest_rate, approval_data.tenure_months)
    
    record = {
        "id": record_id,
        "loan_number": _next_loan_number(store),
        "customer_id": application["customer_id"],
        "loan_type": application["loan_type"],
        "principal_amount": approval_data.approved_amount,
        "interest_rate": approval_data.interest_rate,
        "tenure_months": approval_data.tenure_months,
        "emi_amount": emi_amount,
        "outstanding_balance": approval_data.approved_amount,
        "next_emi_date": today + timedelta(days=30),
        "status": "active",
        "disbursement_date": today,
        "created_at": now,
        "updated_at": now,
    }
    store[_LOAN_COLLECTION][record_id] = record
    return record

def get_loan(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    return store[_LOAN_COLLECTION].get(loan_id)

def get_loans(store: dict[str, Any], customer_id: str = None, status: str = None,
              loan_type: str = None, sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_LOAN_COLLECTION].values())

    # Filters
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if loan_type:
        items = [i for i in items if i.get("loan_type") == loan_type]

    # Sort
    reverse = (order == "desc")
    if sort_by == "amount":
        items.sort(key=lambda i: i.get("principal_amount") or 0, reverse=reverse)
    elif sort_by == "loan_number":
        items.sort(key=lambda i: i.get("loan_number") or "", reverse=reverse)
    else:  # created_at
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    total_pages = (total + page_size - 1) // page_size

    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }

# Payment operations
_PAYMENT_COLLECTION = "payments"

def record_payment(store: dict[str, Any], loan_id: str, data: PaymentCreate) -> Optional[dict]:
    # Verify loan exists
    loan = get_loan(store, loan_id)
    if not loan:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "loan_id": loan_id,
        **data.model_dump(),
        "status": "completed",  # Default to completed for simplicity
        "created_at": now,
    }
    
    # Update loan outstanding balance if payment is completed
    if record["status"] == "completed" and data.payment_type in ["emi", "prepayment"]:
        new_balance = max(0, loan["outstanding_balance"] - data.amount)
        loan["outstanding_balance"] = new_balance
        if new_balance == 0:
            loan["status"] = "closed"
        loan["updated_at"] = now
    
    store[_PAYMENT_COLLECTION][record_id] = record
    return record

def get_loan_payments(store: dict[str, Any], loan_id: str, page: int = 1, page_size: int = 20) -> dict:
    # Verify loan exists
    loan = get_loan(store, loan_id)
    if not loan:
        return None
    
    items = [p for p in store[_PAYMENT_COLLECTION].values() if p["loan_id"] == loan_id]
    
    # Sort by payment_date DESC
    items.sort(key=lambda i: i.get("payment_date") or date.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    total_pages = (total + page_size - 1) // page_size

    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }

# Dashboard operations
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    customers = list(store[_CUSTOMER_COLLECTION].values())
    loans = list(store[_LOAN_COLLECTION].values())
    applications = list(store[_APPLICATION_COLLECTION].values())
    payments = list(store[_PAYMENT_COLLECTION].values())
    
    total_customers = len(customers)
    active_loans = len([l for l in loans if l["status"] == "active"])
    pending_applications = len([a for a in applications if a["status"] in ["submitted", "under_review"]])
    
    total_disbursed = sum(l["principal_amount"] for l in loans)
    
    # Count overdue payments (loans with next_emi_date in the past)
    today = date.today()
    overdue_payments = len([
        l for l in loans 
        if l["status"] == "active" and l.get("next_emi_date") and l["next_emi_date"] < today
    ])
    
    # Calculate collection rate (simplified)
    total_payments = sum(p["amount"] for p in payments if p["status"] == "completed")
    total_expected = sum(l["principal_amount"] for l in loans if l["status"] in ["active", "closed"])
    collection_rate = (total_payments / total_expected * 100) if total_expected > 0 else Decimal("100.0")
    
    return {
        "total_customers": total_customers,
        "active_loans": active_loans,
        "pending_applications": pending_applications,
        "total_disbursed": total_disbursed,
        "overdue_payments": overdue_payments,
        "collection_rate": round(collection_rate, 2)
    }

# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_CUSTOMER_COLLECTION]:
        return  # Already seeded
    
    # Create sample customers
    customers_data = [
        {
            "name": "Rajesh Kumar",
            "email": "rajesh.kumar@email.com", 
            "phone": "9876543210",
            "pan_number": "ABCDE1234F",
            "address": "123 MG Road, Bangalore, Karnataka",
            "annual_income": Decimal("800000"),
            "employment_type": "salaried"
        },
        {
            "name": "Priya Sharma",
            "email": "priya.sharma@email.com",
            "phone": "8765432109", 
            "pan_number": "FGHIJ5678K",
            "address": "456 Park Street, Mumbai, Maharashtra",
            "annual_income": Decimal("1200000"),
            "employment_type": "self_employed"
        },
        {
            "name": "Amit Singh",
            "email": "amit.singh@email.com",
            "phone": "7654321098",
            "pan_number": "KLMNO9012P",
            "address": "789 Connaught Place, Delhi",
            "annual_income": Decimal("600000"),
            "employment_type": "salaried"
        }
    ]
    
    customer_ids = []
    for data in customers_data:
        customer = create_customer(store, CustomerCreate(**data))
        customer_ids.append(customer["id"])
    
    # Create sample loan applications
    applications_data = [
        {
            "customer_id": customer_ids[0],
            "loan_type": "personal",
            "requested_amount": Decimal("500000"),
            "tenure_months": 36,
            "purpose": "Home renovation"
        },
        {
            "customer_id": customer_ids[1],
            "loan_type": "home",
            "requested_amount": Decimal("2500000"),
            "tenure_months": 240,
            "purpose": "Purchase new home"
        },
        {
            "customer_id": customer_ids[2],
            "loan_type": "auto",
            "requested_amount": Decimal("800000"),
            "tenure_months": 60,
            "purpose": "Buy new car"
        }
    ]
    
    application_ids = []
    for data in applications_data:
        app = create_loan_application(store, LoanApplicationCreate(**data))
        application_ids.append(app["id"])
    
    # Approve first application to create a loan
    approval = ApprovalRequest(
        approved_amount=Decimal("450000"),
        interest_rate=Decimal("12.5"),
        tenure_months=36,
        conditions="Regular salary slip verification required"
    )
    approve_loan_application(store, application_ids[0], approval)
    
    # Create sample payment for the approved loan
    loans = list(store[_LOAN_COLLECTION].values())
    if loans:
        payment_data = PaymentCreate(
            amount=Decimal("15000"),
            payment_date=date.today() - timedelta(days=5),
            payment_type="emi",
            payment_method="auto_debit",
            transaction_id="TXN123456789"
        )
        record_payment(store, loans[0]["id"], payment_data)