import uuid
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    CustomerCreate, CustomerUpdate,
    LoanApplicationCreate, LoanApplicationUpdate,
    PaymentCreate, PaymentUpdate,
    ApprovalRequest, RejectionRequest
)
from src.database import get_store

CUSTOMERS = "customers"
LOAN_APPLICATIONS = "loan_applications"
PAYMENTS = "payments"


def _next_customer_number(store: dict[str, Any]) -> str:
    count = len(store[CUSTOMERS])
    return f"CUST-{count + 1:06d}"


def _next_application_number(store: dict[str, Any]) -> str:
    count = len(store[LOAN_APPLICATIONS])
    return f"LOAN-{count + 1:06d}"


def _next_payment_number(store: dict[str, Any]) -> str:
    count = len(store[PAYMENTS])
    return f"PMT-{count + 1:06d}"


def _encrypt_ssn(ssn: str) -> str:
    return f"***{ssn}"


def _calculate_monthly_payment(principal: float, annual_rate: float, term_months: int) -> float:
    if annual_rate == 0:
        return principal / term_months
    monthly_rate = annual_rate / 100 / 12
    return principal * (monthly_rate * (1 + monthly_rate) ** term_months) / ((1 + monthly_rate) ** term_months - 1)


def _simulate_credit_score() -> int:
    return random.randint(580, 850)


def _is_overdue(due_date: date, status: str) -> bool:
    if status in ("scheduled", "pending", "failed"):
        return due_date < date.today()
    return False


# Customer Functions
def create_customer(store: dict[str, Any], data: CustomerCreate) -> dict:
    for customer in store[CUSTOMERS].values():
        if customer["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "customer_number": _next_customer_number(store),
        "full_name": data.full_name,
        "email": data.email,
        "phone": data.phone,
        "date_of_birth": data.date_of_birth,
        "ssn_last_four": data.ssn_last_four,
        "address_line1": data.address_line1,
        "address_line2": data.address_line2,
        "city": data.city,
        "state": data.state,
        "zip_code": data.zip_code,
        "annual_income": data.annual_income,
        "employment_status": data.employment_status,
        "employer_name": data.employer_name,
        "status": "active",
        "credit_score": _simulate_credit_score(),
        "created_at": now,
        "updated_at": now,
    }
    store[CUSTOMERS][record_id] = record
    return record


def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    return store[CUSTOMERS].get(customer_id)


def get_customers(store: dict[str, Any], search: str = None, status: str = None,
                  sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CUSTOMERS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("full_name", "").lower() or
                 search_lower in i.get("email", "").lower() or
                 search_lower in i.get("customer_number", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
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


def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdate) -> Optional[dict]:
    record = store[CUSTOMERS].get(customer_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"].lower() != record["email"].lower():
        for customer in store[CUSTOMERS].values():
            if customer["id"] != customer_id and customer["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_customer(store: dict[str, Any], customer_id: str) -> Optional[bool]:
    if customer_id not in store[CUSTOMERS]:
        return None
    
    for app in store[LOAN_APPLICATIONS].values():
        if app["customer_id"] == customer_id and app["status"] not in ("rejected",):
            return False
    
    record = store[CUSTOMERS][customer_id]
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True


# Loan Application Functions
def create_loan_application(store: dict[str, Any], data: LoanApplicationCreate) -> dict:
    customer = store[CUSTOMERS].get(data.customer_id)
    if not customer:
        return {"error": "Customer not found"}
    
    loan_limits = {
        "personal": (1000, 50000),
        "home": (50000, 1000000),
        "auto": (5000, 100000)
    }
    term_limits = {
        "personal": (12, 84),
        "home": (60, 360),
        "auto": (24, 84)
    }
    
    min_amt, max_amt = loan_limits.get(data.loan_type, (1000, 1000000))
    if not (min_amt <= data.requested_amount <= max_amt):
        return {"error": f"Amount must be between {min_amt} and {max_amt} for {data.loan_type} loans"}
    
    min_term, max_term = term_limits.get(data.loan_type, (12, 360))
    if not (min_term <= data.requested_term_months <= max_term):
        return {"error": f"Term must be between {min_term} and {max_term} months for {data.loan_type} loans"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        "customer_id": data.customer_id,
        "customer_name": customer["full_name"],
        "loan_type": data.loan_type,
        "requested_amount": data.requested_amount,
        "requested_term_months": data.requested_term_months,
        "approved_amount": None,
        "interest_rate": None,
        "term_months": None,
        "monthly_payment": None,
        "purpose": data.purpose,
        "collateral_description": data.collateral_description,
        "collateral_value": data.collateral_value,
        "status": "draft",
        "credit_score_at_application": None,
        "dti_ratio": None,
        "risk_rating": None,
        "rejection_reason": None,
        "submitted_at": None,
        "decided_at": None,
        "disbursed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[LOAN_APPLICATIONS][record_id] = record
    return record


def get_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    app = store[LOAN_APPLICATIONS].get(application_id)
    if app:
        customer = store[CUSTOMERS].get(app["customer_id"])
        if customer:
            app["customer_name"] = customer["full_name"]
    return app


def get_loan_applications(store: dict[str, Any], search: str = None, customer_id: str = None,
                          loan_type: str = None, status: str = None,
                          sort_by: str = "created_at", order: str = "desc",
                          page: int = 1, page_size: int = 20) -> dict:
    items = list(store[LOAN_APPLICATIONS].values())
    
    for item in items:
        customer = store[CUSTOMERS].get(item["customer_id"])
        if customer:
            item["customer_name"] = customer["full_name"]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("application_number", "").lower()]
    
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    if loan_type:
        items = [i for i in items if i.get("loan_type") == loan_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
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


def update_loan_application(store: dict[str, Any], application_id: str, data: LoanApplicationUpdate) -> Optional[dict]:
    record = store[LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": "Can only update draft applications"}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_loan_application(store: dict[str, Any], application_id: str) -> Optional[bool]:
    if application_id not in store[LOAN_APPLICATIONS]:
        return None
    
    if store[LOAN_APPLICATIONS][application_id]["status"] != "draft":
        return False
    
    del store[LOAN_APPLICATIONS][application_id]
    return True


def submit_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": "Can only submit draft applications"}
    
    customer = store[CUSTOMERS].get(record["customer_id"])
    credit_score = customer.get("credit_score", 650) if customer else 650
    annual_income = customer.get("annual_income", 50000) if customer else 50000
    
    estimated_monthly = _calculate_monthly_payment(
        record["requested_amount"], 10.0, record["requested_term_months"]
    )
    dti_ratio = (estimated_monthly / (annual_income / 12)) * 100 if annual_income > 0 else 100
    
    if credit_score >= 750:
        risk_rating = "low"
    elif credit_score >= 650:
        risk_rating = "medium"
    else:
        risk_rating = "high"
    
    record["status"] = "submitted"
    record["submitted_at"] = datetime.utcnow()
    record["credit_score_at_application"] = credit_score
    record["dti_ratio"] = round(dti_ratio, 2)
    record["risk_rating"] = risk_rating
    record["updated_at"] = datetime.utcnow()
    
    return record


def approve_loan_application(store: dict[str, Any], application_id: str, data: ApprovalRequest) -> Optional[dict]:
    record = store[LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] not in ("submitted", "under_review"):
        return {"error": "Can only approve submitted or under review applications"}
    
    monthly_payment = _calculate_monthly_payment(
        data.approved_amount, data.interest_rate, data.term_months
    )
    
    now = datetime.utcnow()
    record["status"] = "approved"
    record["approved_amount"] = data.approved_amount
    record["interest_rate"] = data.interest_rate
    record["term_months"] = data.term_months
    record["monthly_payment"] = round(monthly_payment, 2)
    record["decided_at"] = now
    record["updated_at"] = now
    
    return record


def reject_loan_application(store: dict[str, Any], application_id: str, data: RejectionRequest) -> Optional[dict]:
    record = store[LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] not in ("submitted", "under_review"):
        return {"error": "Can only reject submitted or under review applications"}
    
    now = datetime.utcnow()
    record["status"] = "rejected"
    record["rejection_reason"] = data.rejection_reason
    record["decided_at"] = now
    record["updated_at"] = now
    
    return record


# Payment Functions
def create_payment(store: dict[str, Any], data: PaymentCreate) -> dict:
    loan_app = store[LOAN_APPLICATIONS].get(data.loan_application_id)
    if not loan_app:
        return {"error": "Loan application not found"}
    
    if loan_app["status"] != "disbursed":
        return {"error": "Loan must be disbursed to create payments"}
    
    customer = store[CUSTOMERS].get(loan_app["customer_id"])
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "payment_number": _next_payment_number(store),
        "loan_application_id": data.loan_application_id,
        "application_number": loan_app["application_number"],
        "customer_id": loan_app["customer_id"],
        "customer_name": customer["full_name"] if customer else None,
        "amount": data.amount,
        "principal_amount": data.principal_amount or 0,
        "interest_amount": data.interest_amount or 0,
        "due_date": data.due_date,
        "paid_date": None,
        "payment_type": data.payment_type,
        "status": "scheduled",
        "retry_count": 0,
        "failure_reason": None,
        "is_overdue": _is_overdue(data.due_date, "scheduled"),
        "created_at": now,
        "updated_at": now,
    }
    store[PAYMENTS][record_id] = record
    return record


def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    payment = store[PAYMENTS].get(payment_id)
    if payment:
        payment["is_overdue"] = _is_overdue(payment["due_date"], payment["status"])
        loan_app = store[LOAN_APPLICATIONS].get(payment["loan_application_id"])
        if loan_app:
            payment["application_number"] = loan_app["application_number"]
            customer = store[CUSTOMERS].get(loan_app["customer_id"])
            if customer:
                payment["customer_id"] = customer["id"]
                payment["customer_name"] = customer["full_name"]
    return payment


def get_payments(store: dict[str, Any], loan_application_id: str = None, customer_id: str = None,
                 status: str = None, due_date_from: str = None, due_date_to: str = None,
                 sort_by: str = "due_date", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PAYMENTS].values())
    
    for item in items:
        item["is_overdue"] = _is_overdue(item["due_date"], item["status"])
        loan_app = store[LOAN_APPLICATIONS].get(item["loan_application_id"])
        if loan_app:
            item["application_number"] = loan_app["application_number"]
            customer = store[CUSTOMERS].get(loan_app["customer_id"])
            if customer:
                item["customer_id"] = customer["id"]
                item["customer_name"] = customer["full_name"]
    
    if loan_application_id:
        items = [i for i in items if i.get("loan_application_id") == loan_application_id]
    
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if due_date_from:
        from_date = date.fromisoformat(due_date_from)
        items = [i for i in items if i.get("due_date") and i["due_date"] >= from_date]
    
    if due_date_to:
        to_date = date.fromisoformat(due_date_to)
        items = [i for i in items if i.get("due_date") and i["due_date"] <= to_date]
    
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


def update_payment(store: dict[str, Any], payment_id: str, data: PaymentUpdate) -> Optional[dict]:
    record = store[PAYMENTS].get(payment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if record["status"] == "scheduled":
        for field, value in update_data.items():
            record[field] = value
    elif "status" in update_data:
        valid_transitions = {
            "scheduled": ["pending", "cancelled"],
            "pending": ["completed", "failed", "cancelled"],
            "failed": ["pending", "cancelled"],
        }
        current = record["status"]
        new_status = update_data["status"]
        if new_status not in valid_transitions.get(current, []):
            return {"error": f"Invalid status transition from {current} to {new_status}"}
        record["status"] = new_status
        if new_status == "completed":
            record["paid_date"] = date.today()
    else:
        return {"error": "Can only update scheduled payments"}
    
    record["is_overdue"] = _is_overdue(record["due_date"], record["status"])
    record["updated_at"] = datetime.utcnow()
    return record


def process_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    record = store[PAYMENTS].get(payment_id)
    if not record:
        return None
    
    if record["status"] not in ("scheduled", "failed"):
        return {"error": "Can only process scheduled or failed payments"}
    
    success = random.random() > 0.2
    
    now = datetime.utcnow()
    if success:
        record["status"] = "completed"
        record["paid_date"] = date.today()
        record["failure_reason"] = None
    else:
        record["retry_count"] = record.get("retry_count", 0) + 1
        if record["retry_count"] >= 3:
            record["status"] = "failed"
            record["failure_reason"] = "Maximum retries exceeded"
        else:
            record["status"] = "failed"
            record["failure_reason"] = "Payment processing failed"
    
    record["is_overdue"] = _is_overdue(record["due_date"], record["status"])
    record["updated_at"] = now
    return record


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    customers = list(store[CUSTOMERS].values())
    applications = list(store[LOAN_APPLICATIONS].values())
    payments = list(store[PAYMENTS].values())
    
    total_customers = len(customers)
    total_applications = len(applications)
    
    pending_applications = sum(1 for a in applications if a["status"] in ("submitted", "under_review"))
    approved_applications = sum(1 for a in applications if a["status"] == "approved")
    rejected_applications = sum(1 for a in applications if a["status"] == "rejected")
    
    total_disbursed_amount = sum(
        a.get("approved_amount", 0) or 0 
        for a in applications 
        if a["status"] == "disbursed"
    )
    
    total_outstanding_amount = sum(
        p["amount"] for p in payments 
        if p["status"] in ("scheduled", "pending", "failed")
    )
    
    today = date.today()
    month_start = today.replace(day=1)
    if today.month == 12:
        month_end = today.replace(year=today.year + 1, month=1, day=1) - timedelta(days=1)
    else:
        month_end = today.replace(month=today.month + 1, day=1) - timedelta(days=1)
    
    payments_due_this_month = sum(
        1 for p in payments 
        if p["status"] in ("scheduled", "pending") and 
        month_start <= p["due_date"] <= month_end
    )
    
    overdue_payments = sum(
        1 for p in payments 
        if _is_overdue(p["due_date"], p["status"])
    )
    
    total_due = len([p for p in payments if p["status"] != "cancelled"])
    completed = len([p for p in payments if p["status"] == "completed"])
    collection_rate = (completed / total_due * 100) if total_due > 0 else 0
    
    return {
        "total_customers": total_customers,
        "total_applications": total_applications,
        "pending_applications": pending_applications,
        "approved_applications": approved_applications,
        "rejected_applications": rejected_applications,
        "total_disbursed_amount": round(total_disbursed_amount, 2),
        "total_outstanding_amount": round(total_outstanding_amount, 2),
        "payments_due_this_month": payments_due_this_month,
        "overdue_payments": overdue_payments,
        "collection_rate": round(collection_rate, 2)
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[CUSTOMERS]:
        return
    
    # Create customers
    customer1_data = CustomerCreate(
        full_name="John Smith",
        email="john.smith@email.com",
        phone="555-0101",
        date_of_birth=date(1985, 3, 15),
        ssn_last_four="1234",
        address_line1="123 Main Street",
        city="New York",
        state="NY",
        zip_code="10001",
        annual_income=85000,
        employment_status="employed",
        employer_name="Tech Corp Inc"
    )
    customer1 = create_customer(store, customer1_data)
    
    customer2_data = CustomerCreate(
        full_name="Sarah Johnson",
        email="sarah.johnson@email.com",
        phone="555-0102",
        date_of_birth=date(1990, 7, 22),
        ssn_last_four="5678",
        address_line1="456 Oak Avenue",
        city="Los Angeles",
        state="CA",
        zip_code="90001",
        annual_income=120000,
        employment_status="self_employed",
        employer_name="Johnson Consulting"
    )
    customer2 = create_customer(store, customer2_data)
    
    customer3_data = CustomerCreate(
        full_name="Michael Davis",
        email="michael.davis@email.com",
        phone="555-0103",
        date_of_birth=date(1978, 11, 8),
        ssn_last_four="9012",
        address_line1="789 Pine Road",
        city="Chicago",
        state="IL",
        zip_code="60601",
        annual_income=65000,
        employment_status="employed",
        employer_name="Manufacturing Co"
    )
    customer3 = create_customer(store, customer3_data)
    
    customer4_data = CustomerCreate(
        full_name="Emily Wilson",
        email="emily.wilson@email.com",
        phone="555-0104",
        date_of_birth=date(1995, 2, 28),
        ssn_last_four="3456",
        address_line1="321 Elm Street",
        city="Houston",
        state="TX",
        zip_code="77001",
        annual_income=55000,
        employment_status="employed",
        employer_name="Healthcare Plus"
    )
    customer4 = create_customer(store, customer4_data)
    
    # Create loan applications
    loan1_data = LoanApplicationCreate(
        customer_id=customer1["id"],
        loan_type="personal",
        requested_amount=15000,
        requested_term_months=36,
        purpose="Home improvement"
    )
    loan1 = create_loan_application(store, loan1_data)
    submit_loan_application(store, loan1["id"])
    approve_loan_application(store, loan1["id"], ApprovalRequest(
        approved_amount=15000, interest_rate=8.5, term_months=36
    ))
    store[LOAN_APPLICATIONS][loan1["id"]]["status"] = "disbursed"
    store[LOAN_APPLICATIONS][loan1["id"]]["disbursed_at"] = datetime.utcnow()
    
    loan2_data = LoanApplicationCreate(
        customer_id=customer2["id"],
        loan_type="home",
        requested_amount=250000,
        requested_term_months=240,
        purpose="Primary residence purchase",
        collateral_description="Single family home at 456 Oak Ave",
        collateral_value=300000
    )
    loan2 = create_loan_application(store, loan2_data)
    submit_loan_application(store, loan2["id"])
    
    loan3_data = LoanApplicationCreate(
        customer_id=customer3["id"],
        loan_type="auto",
        requested_amount=25000,
        requested_term_months=60,
        purpose="New vehicle purchase",
        collateral_description="2024 Toyota Camry",
        collateral_value=28000
    )
    loan3 = create_loan_application(store, loan3_data)
    submit_loan_application(store, loan3["id"])
    approve_loan_application(store, loan3["id"], ApprovalRequest(
        approved_amount=25000, interest_rate=6.5, term_months=60
    ))
    
    loan4_data = LoanApplicationCreate(
        customer_id=customer4["id"],
        loan_type="personal",
        requested_amount=8000,
        requested_term_months=24,
        purpose="Debt consolidation"
    )
    loan4 = create_loan_application(store, loan4_data)
    
    # Create payments for disbursed loan
    today = date.today()
    for i in range(1, 4):
        payment_data = PaymentCreate(
            loan_application_id=loan1["id"],
            amount=475.50,
            principal_amount=350.00,
            interest_amount=125.50,
            due_date=today + timedelta(days=30 * i),
            payment_type="emi"
        )
        create_payment(store, payment_data)
    
    past_payment_data = PaymentCreate(
        loan_application_id=loan1["id"],
        amount=475.50,
        principal_amount=350.00,
        interest_amount=125.50,
        due_date=today - timedelta(days=30),
        payment_type="emi"
    )
    past_payment = create_payment(store, past_payment_data)
    store[PAYMENTS][past_payment["id"]]["status"] = "completed"
    store[PAYMENTS][past_payment["id"]]["paid_date"] = today - timedelta(days=28)