import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    BorrowerCreate, BorrowerUpdate,
    LoanApplicationCreate, LoanApplicationUpdate,
    PaymentCreate, PaymentUpdate,
    ApprovalRequest, RejectionRequest
)


# Collection keys
BORROWERS = "borrowers"
LOAN_APPLICATIONS = "loan_applications"
PAYMENTS = "payments"


# Helper functions
def _generate_application_number(store: dict[str, Any]) -> str:
    now = datetime.utcnow()
    prefix = f"LOAN-{now.strftime('%Y%m')}"
    existing = [
        app for app in store[LOAN_APPLICATIONS].values()
        if app.get("application_number", "").startswith(prefix)
    ]
    count = len(existing) + 1
    return f"{prefix}-{count:05d}"


def _generate_payment_number(store: dict[str, Any]) -> str:
    now = datetime.utcnow()
    prefix = f"PMT-{now.strftime('%Y%m')}"
    existing = [
        pmt for pmt in store[PAYMENTS].values()
        if pmt.get("payment_number", "").startswith(prefix)
    ]
    count = len(existing) + 1
    return f"{prefix}-{count:05d}"


def _get_borrower_name(store: dict[str, Any], borrower_id: str) -> Optional[str]:
    borrower = store[BORROWERS].get(borrower_id)
    if borrower:
        return f"{borrower['first_name']} {borrower['last_name']}"
    return None


def _calculate_monthly_payment(principal: float, annual_rate: float, term_months: int) -> float:
    if annual_rate == 0:
        return round(principal / term_months, 2)
    monthly_rate = annual_rate / 100 / 12
    payment = principal * (monthly_rate * (1 + monthly_rate) ** term_months) / ((1 + monthly_rate) ** term_months - 1)
    return round(payment, 2)


def _calculate_risk_rating(credit_score: Optional[int], dti: Optional[float]) -> Optional[str]:
    if credit_score is None:
        return None
    if credit_score >= 720 and (dti is None or dti <= 40):
        return "low"
    if credit_score < 620 or (dti is not None and dti > 50):
        return "high"
    return "medium"


def _validate_loan_amount(loan_type: str, amount: float) -> Optional[dict]:
    limits = {
        "personal": (1000, 50000),
        "home": (50000, 1000000),
        "auto": (5000, 100000)
    }
    min_amt, max_amt = limits.get(loan_type, (1000, 1000000))
    if amount < min_amt or amount > max_amt:
        return {
            "error": True,
            "status_code": 422,
            "message": f"Amount for {loan_type} loan must be between {min_amt} and {max_amt}"
        }
    return None


def _validate_loan_term(loan_type: str, term_months: int) -> Optional[dict]:
    limits = {
        "personal": (12, 84),
        "home": (60, 360),
        "auto": (24, 84)
    }
    min_term, max_term = limits.get(loan_type, (12, 360))
    if term_months < min_term or term_months > max_term:
        return {
            "error": True,
            "status_code": 422,
            "message": f"Term for {loan_type} loan must be between {min_term} and {max_term} months"
        }
    return None


# Borrower functions
def create_borrower(store: dict[str, Any], data: BorrowerCreate) -> dict:
    # Check email uniqueness
    for borrower in store[BORROWERS].values():
        if borrower["email"].lower() == data.email.lower():
            return {"error": True, "status_code": 422, "message": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "credit_score": None,
        "credit_score_date": None,
        "created_at": now,
        "updated_at": now,
    }
    store[BORROWERS][record_id] = record
    return record


def list_borrowers(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[BORROWERS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("email", "").lower()
            or search_lower in i.get("phone", "").lower()
        ]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = order == "desc"
    if sort_by == "credit_score":
        items.sort(key=lambda i: i.get("credit_score") or 0, reverse=reverse)
    elif sort_by == "last_name":
        items.sort(key=lambda i: i.get("last_name", "").lower(), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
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


def get_borrower(store: dict[str, Any], borrower_id: str) -> Optional[dict]:
    return store[BORROWERS].get(borrower_id)


def update_borrower(store: dict[str, Any], borrower_id: str, data: BorrowerUpdate) -> Optional[dict]:
    record = store[BORROWERS].get(borrower_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if being changed
    if "email" in update_data and update_data["email"].lower() != record["email"].lower():
        for borrower in store[BORROWERS].values():
            if borrower["id"] != borrower_id and borrower["email"].lower() == update_data["email"].lower():
                return {"error": True, "status_code": 422, "message": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_borrower(store: dict[str, Any], borrower_id: str) -> Optional[dict]:
    if borrower_id not in store[BORROWERS]:
        return None
    
    # Check for existing loan applications
    for app in store[LOAN_APPLICATIONS].values():
        if app.get("borrower_id") == borrower_id:
            return {"error": True, "status_code": 422, "message": "Cannot delete borrower with existing loan applications"}
    
    del store[BORROWERS][borrower_id]
    return {"success": True}


# Loan Application functions
def create_loan_application(store: dict[str, Any], data: LoanApplicationCreate) -> dict:
    # Verify borrower exists
    if data.borrower_id not in store[BORROWERS]:
        return {"error": True, "status_code": 404, "message": "Borrower not found"}
    
    # Validate amount
    amount_error = _validate_loan_amount(data.loan_type, data.requested_amount)
    if amount_error:
        return amount_error
    
    # Validate term
    term_error = _validate_loan_term(data.loan_type, data.requested_term_months)
    if term_error:
        return term_error
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    borrower_name = _get_borrower_name(store, data.borrower_id)
    
    record = {
        "id": record_id,
        "application_number": _generate_application_number(store),
        **data.model_dump(),
        "borrower_name": borrower_name,
        "status": "draft",
        "credit_score_at_application": None,
        "debt_to_income_ratio": None,
        "risk_rating": None,
        "approved_amount": None,
        "approved_rate": None,
        "approved_term_months": None,
        "monthly_payment": None,
        "rejection_reason": None,
        "submitted_at": None,
        "decision_at": None,
        "disbursed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[LOAN_APPLICATIONS][record_id] = record
    return record


def list_loan_applications(
    store: dict[str, Any],
    search: Optional[str] = None,
    borrower_id: Optional[str] = None,
    loan_type: Optional[str] = None,
    status: Optional[str] = None,
    min_amount: Optional[float] = None,
    max_amount: Optional[float] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[LOAN_APPLICATIONS].values())
    
    # Update borrower names
    for item in items:
        item["borrower_name"] = _get_borrower_name(store, item.get("borrower_id", ""))
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("application_number", "").lower()]
    
    if borrower_id:
        items = [i for i in items if i.get("borrower_id") == borrower_id]
    
    if loan_type:
        items = [i for i in items if i.get("loan_type") == loan_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if min_amount is not None:
        items = [i for i in items if i.get("requested_amount", 0) >= min_amount]
    
    if max_amount is not None:
        items = [i for i in items if i.get("requested_amount", 0) <= max_amount]
    
    reverse = order == "desc"
    if sort_by == "loan_amount":
        items.sort(key=lambda i: i.get("requested_amount", 0), reverse=reverse)
    elif sort_by == "application_number":
        items.sort(key=lambda i: i.get("application_number", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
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


def get_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[LOAN_APPLICATIONS].get(application_id)
    if record:
        record["borrower_name"] = _get_borrower_name(store, record.get("borrower_id", ""))
    return record


def update_loan_application(store: dict[str, Any], application_id: str, data: LoanApplicationUpdate) -> Optional[dict]:
    record = store[LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": True, "status_code": 422, "message": "Can only update applications in draft status"}
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate amount if changed
    if "requested_amount" in update_data:
        amount_error = _validate_loan_amount(record["loan_type"], update_data["requested_amount"])
        if amount_error:
            return amount_error
    
    # Validate term if changed
    if "requested_term_months" in update_data:
        term_error = _validate_loan_term(record["loan_type"], update_data["requested_term_months"])
        if term_error:
            return term_error
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["borrower_name"] = _get_borrower_name(store, record.get("borrower_id", ""))
    return record


def delete_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": True, "status_code": 422, "message": "Can only delete applications in draft status"}
    
    del store[LOAN_APPLICATIONS][application_id]
    return {"success": True}


def submit_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": True, "status_code": 422, "message": "Can only submit applications in draft status"}
    
    borrower = store[BORROWERS].get(record["borrower_id"])
    if borrower:
        record["credit_score_at_application"] = borrower.get("credit_score")
        annual_income = borrower.get("annual_income", 0)
        if annual_income > 0:
            # Simple DTI calculation based on requested amount over term
            monthly_payment_estimate = record["requested_amount"] / record["requested_term_months"]
            monthly_income = annual_income / 12
            record["debt_to_income_ratio"] = round((monthly_payment_estimate / monthly_income) * 100, 2)
        record["risk_rating"] = _calculate_risk_rating(
            record["credit_score_at_application"],
            record["debt_to_income_ratio"]
        )
    
    record["status"] = "submitted"
    record["submitted_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    record["borrower_name"] = _get_borrower_name(store, record.get("borrower_id", ""))
    return record


def approve_loan_application(store: dict[str, Any], application_id: str, data: ApprovalRequest) -> Optional[dict]:
    record = store[LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] not in ["submitted", "under_review"]:
        return {"error": True, "status_code": 422, "message": "Can only approve applications in submitted or under_review status"}
    
    record["status"] = "approved"
    record["approved_amount"] = data.approved_amount
    record["approved_rate"] = data.approved_rate
    record["approved_term_months"] = data.approved_term_months
    record["monthly_payment"] = _calculate_monthly_payment(
        data.approved_amount, data.approved_rate, data.approved_term_months
    )
    record["decision_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    record["borrower_name"] = _get_borrower_name(store, record.get("borrower_id", ""))
    return record


def reject_loan_application(store: dict[str, Any], application_id: str, data: RejectionRequest) -> Optional[dict]:
    record = store[LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] not in ["submitted", "under_review"]:
        return {"error": True, "status_code": 422, "message": "Can only reject applications in submitted or under_review status"}
    
    record["status"] = "rejected"
    record["rejection_reason"] = data.rejection_reason
    record["decision_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    record["borrower_name"] = _get_borrower_name(store, record.get("borrower_id", ""))
    return record


# Payment functions
def create_payment(store: dict[str, Any], data: PaymentCreate) -> dict:
    # Verify loan application exists
    loan_app = store[LOAN_APPLICATIONS].get(data.loan_application_id)
    if not loan_app:
        return {"error": True, "status_code": 404, "message": "Loan application not found"}
    
    if loan_app["status"] != "disbursed":
        return {"error": True, "status_code": 422, "message": "Can only create payments for disbursed loans"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "payment_number": _generate_payment_number(store),
        **data.model_dump(),
        "application_number": loan_app.get("application_number"),
        "borrower_name": _get_borrower_name(store, loan_app.get("borrower_id", "")),
        "status": "scheduled",
        "retry_count": 0,
        "processed_at": None,
        "failure_reason": None,
        "is_overdue": data.due_date < date.today(),
        "created_at": now,
        "updated_at": now,
    }
    store[PAYMENTS][record_id] = record
    return record


def list_payments(
    store: dict[str, Any],
    loan_application_id: Optional[str] = None,
    status: Optional[str] = None,
    payment_type: Optional[str] = None,
    due_date_from: Optional[date] = None,
    due_date_to: Optional[date] = None,
    sort_by: str = "due_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[PAYMENTS].values())
    today = date.today()
    
    # Update computed fields
    for item in items:
        loan_app = store[LOAN_APPLICATIONS].get(item.get("loan_application_id", ""))
        if loan_app:
            item["application_number"] = loan_app.get("application_number")
            item["borrower_name"] = _get_borrower_name(store, loan_app.get("borrower_id", ""))
        due = item.get("due_date")
        if isinstance(due, date):
            item["is_overdue"] = due < today and item.get("status") == "scheduled"
    
    if loan_application_id:
        items = [i for i in items if i.get("loan_application_id") == loan_application_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if payment_type:
        items = [i for i in items if i.get("payment_type") == payment_type]
    
    if due_date_from:
        items = [i for i in items if i.get("due_date") and i["due_date"] >= due_date_from]
    
    if due_date_to:
        items = [i for i in items if i.get("due_date") and i["due_date"] <= due_date_to]
    
    reverse = order == "desc"
    if sort_by == "amount":
        items.sort(key=lambda i: i.get("amount", 0), reverse=reverse)
    elif sort_by == "due_date":
        items.sort(key=lambda i: i.get("due_date") or date.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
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


def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    record = store[PAYMENTS].get(payment_id)
    if record:
        loan_app = store[LOAN_APPLICATIONS].get(record.get("loan_application_id", ""))
        if loan_app:
            record["application_number"] = loan_app.get("application_number")
            record["borrower_name"] = _get_borrower_name(store, loan_app.get("borrower_id", ""))
        due = record.get("due_date")
        if isinstance(due, date):
            record["is_overdue"] = due < date.today() and record.get("status") == "scheduled"
    return record


def update_payment(store: dict[str, Any], payment_id: str, data: PaymentUpdate) -> Optional[dict]:
    record = store[PAYMENTS].get(payment_id)
    if not record:
        return None
    
    if record["status"] != "scheduled":
        return {"error": True, "status_code": 422, "message": "Can only update payments in scheduled status"}
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update computed fields
    loan_app = store[LOAN_APPLICATIONS].get(record.get("loan_application_id", ""))
    if loan_app:
        record["application_number"] = loan_app.get("application_number")
        record["borrower_name"] = _get_borrower_name(store, loan_app.get("borrower_id", ""))
    due = record.get("due_date")
    if isinstance(due, date):
        record["is_overdue"] = due < date.today() and record.get("status") == "scheduled"
    
    return record


def delete_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    record = store[PAYMENTS].get(payment_id)
    if not record:
        return None
    
    if record["status"] != "scheduled":
        return {"error": True, "status_code": 422, "message": "Can only delete payments in scheduled status"}
    
    del store[PAYMENTS][payment_id]
    return {"success": True}


def process_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    record = store[PAYMENTS].get(payment_id)
    if not record:
        return None
    
    if record["status"] not in ["scheduled", "retry_pending"]:
        return {"error": True, "status_code": 422, "message": "Can only process payments in scheduled or retry_pending status"}
    
    record["status"] = "processing"
    record["updated_at"] = datetime.utcnow()
    
    # Simulate successful payment processing
    record["status"] = "completed"
    record["processed_at"] = datetime.utcnow()
    
    # Update computed fields
    loan_app = store[LOAN_APPLICATIONS].get(record.get("loan_application_id", ""))
    if loan_app:
        record["application_number"] = loan_app.get("application_number")
        record["borrower_name"] = _get_borrower_name(store, loan_app.get("borrower_id", ""))
    record["is_overdue"] = False
    
    return record


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    borrowers = list(store[BORROWERS].values())
    applications = list(store[LOAN_APPLICATIONS].values())
    payments = list(store[PAYMENTS].values())
    today = date.today()
    
    total_borrowers = len([b for b in borrowers if b.get("status") == "active"])
    active_loans = len([a for a in applications if a.get("status") == "disbursed"])
    pending_applications = len([a for a in applications if a.get("status") in ["submitted", "under_review"]])
    
    total_disbursed = sum(
        a.get("approved_amount", 0) or 0
        for a in applications if a.get("status") == "disbursed"
    )
    
    total_collected = sum(
        p.get("amount", 0)
        for p in payments if p.get("status") == "completed"
    )
    
    overdue_payments = len([
        p for p in payments
        if p.get("status") == "scheduled" and p.get("due_date") and p["due_date"] < today
    ])
    
    approved_count = len([a for a in applications if a.get("status") in ["approved", "disbursed", "closed"]])
    rejected_count = len([a for a in applications if a.get("status") == "rejected"])
    total_decisions = approved_count + rejected_count
    approval_rate = round((approved_count / total_decisions * 100), 2) if total_decisions > 0 else 0.0
    
    disbursed_apps = [a for a in applications if a.get("approved_amount")]
    average_loan_amount = round(
        sum(a.get("approved_amount", 0) for a in disbursed_apps) / len(disbursed_apps), 2
    ) if disbursed_apps else 0.0
    
    loans_by_type = {"personal": 0, "home": 0, "auto": 0}
    for app in applications:
        loan_type = app.get("loan_type")
        if loan_type in loans_by_type:
            loans_by_type[loan_type] += 1
    
    applications_by_status = {
        "draft": 0, "submitted": 0, "under_review": 0,
        "approved": 0, "rejected": 0, "disbursed": 0, "closed": 0
    }
    for app in applications:
        status = app.get("status")
        if status in applications_by_status:
            applications_by_status[status] += 1
    
    return {
        "total_borrowers": total_borrowers,
        "active_loans": active_loans,
        "pending_applications": pending_applications,
        "total_disbursed": total_disbursed,
        "total_collected": total_collected,
        "overdue_payments": overdue_payments,
        "approval_rate": approval_rate,
        "average_loan_amount": average_loan_amount,
        "loans_by_type": loans_by_type,
        "applications_by_status": applications_by_status
    }


def get_recent_applications(store: dict[str, Any], limit: int = 5) -> dict:
    items = list(store[LOAN_APPLICATIONS].values())
    for item in items:
        item["borrower_name"] = _get_borrower_name(store, item.get("borrower_id", ""))
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    return {"items": items[:limit]}


def get_upcoming_payments(store: dict[str, Any], limit: int = 5) -> dict:
    items = list(store[PAYMENTS].values())
    today = date.today()
    
    # Filter for scheduled payments due in the future or today
    scheduled = [
        p for p in items
        if p.get("status") == "scheduled" and p.get("due_date") and p["due_date"] >= today
    ]
    
    # Update computed fields
    for item in scheduled:
        loan_app = store[LOAN_APPLICATIONS].get(item.get("loan_application_id", ""))
        if loan_app:
            item["application_number"] = loan_app.get("application_number")
            item["borrower_name"] = _get_borrower_name(store, loan_app.get("borrower_id", ""))
        item["is_overdue"] = False
    
    scheduled.sort(key=lambda i: i.get("due_date") or date.max)
    return {"items": scheduled[:limit]}


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[BORROWERS]:
        return
    
    # Create borrowers
    borrower1_data = BorrowerCreate(
        first_name="John",
        last_name="Smith",
        email="john.smith@email.com",
        phone="555-0101",
        date_of_birth=date(1985, 3, 15),
        ssn_last_four="1234",
        address_line1="123 Main Street",
        city="New York",
        state="NY",
        zip_code="10001",
        annual_income=85000.00,
        employment_status="employed",
        employer_name="Tech Corp Inc",
        status="active"
    )
    borrower1 = create_borrower(store, borrower1_data)
    borrower1["credit_score"] = 720
    borrower1["credit_score_date"] = datetime.utcnow()
    
    borrower2_data = BorrowerCreate(
        first_name="Sarah",
        last_name="Johnson",
        email="sarah.johnson@email.com",
        phone="555-0102",
        date_of_birth=date(1990, 7, 22),
        ssn_last_four="5678",
        address_line1="456 Oak Avenue",
        city="Los Angeles",
        state="CA",
        zip_code="90001",
        annual_income=120000.00,
        employment_status="self_employed",
        employer_name="Johnson Consulting",
        status="active"
    )
    borrower2 = create_borrower(store, borrower2_data)
    borrower2["credit_score"] = 780
    borrower2["credit_score_date"] = datetime.utcnow()
    
    borrower3_data = BorrowerCreate(
        first_name="Michael",
        last_name="Williams",
        email="michael.williams@email.com",
        phone="555-0103",
        date_of_birth=date(1978, 11, 8),
        ssn_last_four="9012",
        address_line1="789 Pine Road",
        city="Chicago",
        state="IL",
        zip_code="60601",
        annual_income=65000.00,
        employment_status="employed",
        employer_name="Midwest Manufacturing",
        status="active"
    )
    borrower3 = create_borrower(store, borrower3_data)
    borrower3["credit_score"] = 650
    borrower3["credit_score_date"] = datetime.utcnow()
    
    borrower4_data = BorrowerCreate(
        first_name="Emily",
        last_name="Davis",
        email="emily.davis@email.com",
        phone="555-0104",
        date_of_birth=date(1995, 5, 30),
        ssn_last_four="3456",
        address_line1="321 Elm Street",
        city="Houston",
        state="TX",
        zip_code="77001",
        annual_income=55000.00,
        employment_status="employed",
        employer_name="Houston Healthcare",
        status="active"
    )
    borrower4 = create_borrower(store, borrower4_data)
    borrower4["credit_score"] = 690
    borrower4["credit_score_date"] = datetime.utcnow()
    
    # Create loan applications
    app1_data = LoanApplicationCreate(
        borrower_id=borrower1["id"],
        loan_type="personal",
        requested_amount=25000.00,
        requested_term_months=48,
        purpose="Home improvement and renovation"
    )
    app1 = create_loan_application(store, app1_data)
    # Simulate submitted and approved
    app1["status"] = "disbursed"
    app1["credit_score_at_application"] = 720
    app1["debt_to_income_ratio"] = 28.5
    app1["risk_rating"] = "low"
    app1["approved_amount"] = 25000.00
    app1["approved_rate"] = 8.5
    app1["approved_term_months"] = 48
    app1["monthly_payment"] = _calculate_monthly_payment(25000.00, 8.5, 48)
    app1["submitted_at"] = datetime.utcnow() - timedelta(days=30)
    app1["decision_at"] = datetime.utcnow() - timedelta(days=25)
    app1["disbursed_at"] = datetime.utcnow() - timedelta(days=20)
    
    app2_data = LoanApplicationCreate(
        borrower_id=borrower2["id"],
        loan_type="home",
        requested_amount=350000.00,
        requested_term_months=360,
        purpose="Purchase primary residence",
        collateral_description="Single family home at 789 Oak Lane",
        collateral_value=400000.00
    )
    app2 = create_loan_application(store, app2_data)
    app2["status"] = "under_review"
    app2["credit_score_at_application"] = 780
    app2["debt_to_income_ratio"] = 32.0
    app2["risk_rating"] = "low"
    app2["submitted_at"] = datetime.utcnow() - timedelta(days=5)
    
    app3_data = LoanApplicationCreate(
        borrower_id=borrower3["id"],
        loan_type="auto",
        requested_amount=35000.00,
        requested_term_months=60,
        purpose="Purchase new vehicle",
        collateral_description="2024 Toyota Camry",
        collateral_value=38000.00
    )
    app3 = create_loan_application(store, app3_data)
    app3["status"] = "submitted"
    app3["credit_score_at_application"] = 650
    app3["debt_to_income_ratio"] = 42.0
    app3["risk_rating"] = "medium"
    app3["submitted_at"] = datetime.utcnow() - timedelta(days=2)
    
    app4_data = LoanApplicationCreate(
        borrower_id=borrower4["id"],
        loan_type="personal",
        requested_amount=15000.00,
        requested_term_months=36,
        purpose="Debt consolidation"
    )
    app4 = create_loan_application(store, app4_data)
    # Keep as draft
    
    app5_data = LoanApplicationCreate(
        borrower_id=borrower1["id"],
        loan_type="auto",
        requested_amount=28000.00,
        requested_term_months=48,
        purpose="Used vehicle purchase",
        collateral_description="2022 Honda Accord",
        collateral_value=30000.00
    )
    app5 = create_loan_application(store, app5_data)
    app5["status"] = "rejected"
    app5["credit_score_at_application"] = 720
    app5["debt_to_income_ratio"] = 45.0
    app5["risk_rating"] = "medium"
    app5["rejection_reason"] = "Debt-to-income ratio too high with existing loan"
    app5["submitted_at"] = datetime.utcnow() - timedelta(days=15)
    app5["decision_at"] = datetime.utcnow() - timedelta(days=10)
    
    # Create payments for the disbursed loan (app1)
    today = date.today()
    for i in range(1, 5):
        payment_data = PaymentCreate(
            loan_application_id=app1["id"],
            payment_type="emi",
            amount=app1["monthly_payment"],
            principal_amount=round(app1["monthly_payment"] * 0.7, 2),
            interest_amount=round(app1["monthly_payment"] * 0.3, 2),
            due_date=today + timedelta(days=30 * i)
        )
        payment = create_payment(store, payment_data)
    
    # Create a past payment that's completed
    past_payment_id = str(uuid.uuid4())
    past_payment = {
        "id": past_payment_id,
        "payment_number": "PMT-202401-00001",
        "loan_application_id": app1["id"],
        "application_number": app1["application_number"],
        "borrower_name": _get_borrower_name(store, app1["borrower_id"]),
        "payment_type": "emi",
        "amount": app1["monthly_payment"],
        "principal_amount": round(app1["monthly_payment"] * 0.7, 2),
        "interest_amount": round(app1["monthly_payment"] * 0.3, 2),
        "due_date": today - timedelta(days=30),
        "status": "completed",
        "retry_count": 0,
        "processed_at": datetime.utcnow() - timedelta(days=30),
        "failure_reason": None,
        "is_overdue": False,
        "created_at": datetime.utcnow() - timedelta(days=60),
        "updated_at": datetime.utcnow() - timedelta(days=30),
    }
    store[PAYMENTS][past_payment_id] = past_payment