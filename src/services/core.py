import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
import random

from src.schemas import (
    BorrowerCreate, BorrowerUpdate,
    LoanApplicationCreate, LoanApplicationUpdate, LoanApprovalRequest, LoanRejectionRequest,
    PaymentCreate, PaymentUpdate,
    DocumentCreate, DocumentUpdate, DocumentVerificationRequest
)


# Borrower Functions
def create_borrower(store: dict[str, Any], data: BorrowerCreate) -> dict:
    # Check email uniqueness
    for borrower in store["borrowers"].values():
        if borrower["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "credit_score": random.randint(580, 820),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["borrowers"][record_id] = record
    return record


def get_borrower(store: dict[str, Any], borrower_id: str) -> Optional[dict]:
    return store["borrowers"].get(borrower_id)


def list_borrowers(store: dict[str, Any], search: str = None, status: str = None,
                   sort_by: str = "created_at", order: str = "desc",
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store["borrowers"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("email", "").lower() or
            search_lower in i.get("phone", "").lower()
        )]
    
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


def update_borrower(store: dict[str, Any], borrower_id: str, data: BorrowerUpdate) -> Optional[dict]:
    record = store["borrowers"].get(borrower_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if updating email
    if "email" in update_data:
        for bid, borrower in store["borrowers"].items():
            if bid != borrower_id and borrower["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_borrower(store: dict[str, Any], borrower_id: str) -> dict:
    if borrower_id not in store["borrowers"]:
        return {"error": "Borrower not found"}
    
    # Check for active loan applications
    for app in store["loan_applications"].values():
        if app["borrower_id"] == borrower_id:
            return {"error": "Cannot delete borrower with existing loan applications"}
    
    del store["borrowers"][borrower_id]
    return {"success": True}


# Loan Application Functions
def _next_application_number(store: dict[str, Any]) -> str:
    today = date.today().strftime("%Y%m%d")
    count = len(store["loan_applications"])
    return f"LA-{today}-{count + 1:04d}"


def _calculate_monthly_payment(principal: float, annual_rate: float, term_months: int) -> float:
    if annual_rate == 0:
        return principal / term_months
    monthly_rate = annual_rate / 100 / 12
    payment = principal * (monthly_rate * (1 + monthly_rate) ** term_months) / ((1 + monthly_rate) ** term_months - 1)
    return round(payment, 2)


def _validate_loan_amount(loan_type: str, amount: float) -> Optional[str]:
    limits = {
        "personal": (1000, 50000),
        "home": (50000, 1000000),
        "auto": (5000, 100000)
    }
    min_amt, max_amt = limits.get(loan_type, (1000, 1000000))
    if amount < min_amt or amount > max_amt:
        return f"Amount for {loan_type} loan must be between ${min_amt:,} and ${max_amt:,}"
    return None


def _validate_loan_term(loan_type: str, term: int) -> Optional[str]:
    limits = {
        "personal": (12, 84),
        "home": (60, 360),
        "auto": (24, 84)
    }
    min_term, max_term = limits.get(loan_type, (12, 360))
    if term < min_term or term > max_term:
        return f"Term for {loan_type} loan must be between {min_term} and {max_term} months"
    return None


def create_loan_application(store: dict[str, Any], data: LoanApplicationCreate) -> dict:
    # Verify borrower exists
    borrower = store["borrowers"].get(data.borrower_id)
    if not borrower:
        return {"error": "Borrower not found"}
    
    # Validate amount
    amount_error = _validate_loan_amount(data.loan_type, data.amount_requested)
    if amount_error:
        return {"error": amount_error}
    
    # Validate term
    term_error = _validate_loan_term(data.loan_type, data.term_months)
    if term_error:
        return {"error": term_error}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        **data.model_dump(),
        "amount_approved": None,
        "interest_rate": None,
        "monthly_payment": None,
        "status": "draft",
        "credit_score_at_application": None,
        "debt_to_income_ratio": None,
        "rejection_reason": None,
        "approved_by": None,
        "approved_at": None,
        "disbursed_at": None,
        "borrower": borrower,
        "created_at": now,
        "updated_at": now,
    }
    store["loan_applications"][record_id] = record
    return record


def get_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    app = store["loan_applications"].get(application_id)
    if app:
        borrower = store["borrowers"].get(app["borrower_id"])
        app["borrower"] = borrower
    return app


def list_loan_applications(store: dict[str, Any], search: str = None, borrower_id: str = None,
                           loan_type: str = None, status: str = None,
                           sort_by: str = "created_at", order: str = "desc",
                           page: int = 1, page_size: int = 20) -> dict:
    items = list(store["loan_applications"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("application_number", "").lower()]
    
    if borrower_id:
        items = [i for i in items if i.get("borrower_id") == borrower_id]
    
    if loan_type:
        items = [i for i in items if i.get("loan_type") == loan_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Add borrower info
    for item in items:
        item["borrower"] = store["borrowers"].get(item["borrower_id"])
    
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
    record = store["loan_applications"].get(application_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": "Can only update applications in draft status"}
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate amount if updating
    if "amount_requested" in update_data:
        amount_error = _validate_loan_amount(record["loan_type"], update_data["amount_requested"])
        if amount_error:
            return {"error": amount_error}
    
    # Validate term if updating
    if "term_months" in update_data:
        term_error = _validate_loan_term(record["loan_type"], update_data["term_months"])
        if term_error:
            return {"error": term_error}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["borrower"] = store["borrowers"].get(record["borrower_id"])
    return record


def delete_loan_application(store: dict[str, Any], application_id: str) -> dict:
    if application_id not in store["loan_applications"]:
        return {"error": "Loan application not found"}
    
    record = store["loan_applications"][application_id]
    if record["status"] != "draft":
        return {"error": "Can only delete applications in draft status"}
    
    # Check for payments
    for payment in store["payments"].values():
        if payment["loan_application_id"] == application_id:
            return {"error": "Cannot delete application with existing payments"}
    
    del store["loan_applications"][application_id]
    return {"success": True}


def submit_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store["loan_applications"].get(application_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": "Can only submit applications in draft status"}
    
    # Check required documents
    borrower_docs = [d for d in store["documents"].values() if d["borrower_id"] == record["borrower_id"]]
    doc_types = {d["document_type"] for d in borrower_docs if d["status"] in ["pending", "verified"]}
    
    if "id_proof" not in doc_types or "income_proof" not in doc_types:
        return {"error": "Required documents (id_proof, income_proof) must be uploaded before submission"}
    
    borrower = store["borrowers"].get(record["borrower_id"])
    record["status"] = "submitted"
    record["credit_score_at_application"] = borrower.get("credit_score") if borrower else None
    record["updated_at"] = datetime.utcnow()
    record["borrower"] = borrower
    
    # Auto-transition to under_review
    record["status"] = "under_review"
    
    return record


def approve_loan_application(store: dict[str, Any], application_id: str, data: LoanApprovalRequest) -> Optional[dict]:
    record = store["loan_applications"].get(application_id)
    if not record:
        return None
    
    if record["status"] != "under_review":
        return {"error": "Can only approve applications under review"}
    
    record["amount_approved"] = data.amount_approved
    record["interest_rate"] = data.interest_rate
    record["approved_by"] = data.approved_by
    record["approved_at"] = datetime.utcnow()
    record["monthly_payment"] = _calculate_monthly_payment(data.amount_approved, data.interest_rate, record["term_months"])
    record["status"] = "approved"
    record["updated_at"] = datetime.utcnow()
    record["borrower"] = store["borrowers"].get(record["borrower_id"])
    return record


def reject_loan_application(store: dict[str, Any], application_id: str, data: LoanRejectionRequest) -> Optional[dict]:
    record = store["loan_applications"].get(application_id)
    if not record:
        return None
    
    if record["status"] != "under_review":
        return {"error": "Can only reject applications under review"}
    
    record["rejection_reason"] = data.rejection_reason
    record["status"] = "rejected"
    record["updated_at"] = datetime.utcnow()
    record["borrower"] = store["borrowers"].get(record["borrower_id"])
    return record


# Payment Functions
def _next_payment_number(store: dict[str, Any]) -> str:
    today = date.today().strftime("%Y%m%d")
    count = len(store["payments"])
    return f"PMT-{today}-{count + 1:04d}"


def create_payment(store: dict[str, Any], data: PaymentCreate) -> dict:
    # Verify loan application exists and is disbursed
    application = store["loan_applications"].get(data.loan_application_id)
    if not application:
        return {"error": "Loan application not found"}
    
    if application["status"] != "disbursed":
        return {"error": "Can only create payments for disbursed loans"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "payment_number": _next_payment_number(store),
        **data.model_dump(),
        "paid_date": None,
        "status": "scheduled",
        "retry_count": 0,
        "failure_reason": None,
        "transaction_reference": None,
        "loan_application": application,
        "created_at": now,
        "updated_at": now,
    }
    store["payments"][record_id] = record
    return record


def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    payment = store["payments"].get(payment_id)
    if payment:
        payment["loan_application"] = store["loan_applications"].get(payment["loan_application_id"])
    return payment


def list_payments(store: dict[str, Any], loan_application_id: str = None, status: str = None,
                  payment_type: str = None, sort_by: str = "due_date", order: str = "asc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["payments"].values())
    
    if loan_application_id:
        items = [i for i in items if i.get("loan_application_id") == loan_application_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if payment_type:
        items = [i for i in items if i.get("payment_type") == payment_type]
    
    # Add loan application info
    for item in items:
        item["loan_application"] = store["loan_applications"].get(item["loan_application_id"])
    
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
    record = store["payments"].get(payment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate status transitions
    if "status" in update_data:
        current_status = record["status"]
        new_status = update_data["status"]
        valid_transitions = {
            "scheduled": ["processing"],
            "processing": ["completed", "failed"],
            "failed": ["retry_pending"],
            "retry_pending": ["processing"],
            "completed": []
        }
        if new_status not in valid_transitions.get(current_status, []):
            return {"error": f"Invalid status transition from {current_status} to {new_status}"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["loan_application"] = store["loan_applications"].get(record["loan_application_id"])
    return record


def process_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    record = store["payments"].get(payment_id)
    if not record:
        return None
    
    if record["status"] not in ["scheduled", "retry_pending"]:
        return {"error": "Can only process scheduled or retry_pending payments"}
    
    record["status"] = "processing"
    record["updated_at"] = datetime.utcnow()
    
    # Simulate payment processing - 90% success rate
    if random.random() < 0.9:
        record["status"] = "completed"
        record["paid_date"] = date.today()
        record["transaction_reference"] = f"TXN-{uuid.uuid4().hex[:8].upper()}"
    else:
        record["status"] = "failed"
        record["retry_count"] = record.get("retry_count", 0) + 1
        record["failure_reason"] = "Payment processing failed - insufficient funds"
        if record["retry_count"] < 3:
            record["status"] = "retry_pending"
    
    record["updated_at"] = datetime.utcnow()
    record["loan_application"] = store["loan_applications"].get(record["loan_application_id"])
    return record


# Document Functions
def create_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    # Verify borrower exists
    borrower = store["borrowers"].get(data.borrower_id)
    if not borrower:
        return {"error": "Borrower not found"}
    
    # Verify loan application if provided
    if data.loan_application_id:
        application = store["loan_applications"].get(data.loan_application_id)
        if not application:
            return {"error": "Loan application not found"}
        if application["borrower_id"] != data.borrower_id:
            return {"error": "Loan application does not belong to this borrower"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "verification_notes": None,
        "verified_by": None,
        "verified_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["documents"][record_id] = record
    return record


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store["documents"].get(document_id)


def list_documents(store: dict[str, Any], loan_application_id: str = None, borrower_id: str = None,
                   document_type: str = None, status: str = None,
                   sort_by: str = "created_at", order: str = "desc",
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store["documents"].values())
    
    if loan_application_id:
        items = [i for i in items if i.get("loan_application_id") == loan_application_id]
    
    if borrower_id:
        items = [i for i in items if i.get("borrower_id") == borrower_id]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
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


def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    record = store["documents"].get(document_id)
    if not record:
        return None
    
    if record["status"] != "pending":
        return {"error": "Can only update documents in pending status"}
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_document(store: dict[str, Any], document_id: str) -> dict:
    if document_id not in store["documents"]:
        return {"error": "Document not found"}
    
    record = store["documents"][document_id]
    if record["status"] != "pending":
        return {"error": "Can only delete documents in pending status"}
    
    del store["documents"][document_id]
    return {"success": True}


def verify_document(store: dict[str, Any], document_id: str, data: DocumentVerificationRequest) -> Optional[dict]:
    record = store["documents"].get(document_id)
    if not record:
        return None
    
    record["status"] = data.status
    record["verified_by"] = data.verified_by
    record["verified_at"] = datetime.utcnow()
    if data.verification_notes:
        record["verification_notes"] = data.verification_notes
    record["updated_at"] = datetime.utcnow()
    return record


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    borrowers = list(store["borrowers"].values())
    applications = list(store["loan_applications"].values())
    payments = list(store["payments"].values())
    
    total_borrowers = len(borrowers)
    total_applications = len(applications)
    
    pending_applications = len([a for a in applications if a["status"] in ["draft", "submitted", "under_review"]])
    approved_applications = len([a for a in applications if a["status"] == "approved"])
    rejected_applications = len([a for a in applications if a["status"] == "rejected"])
    
    disbursed_apps = [a for a in applications if a["status"] == "disbursed"]
    total_disbursed_amount = sum(a.get("amount_approved", 0) or 0 for a in disbursed_apps)
    
    # Calculate outstanding amount (disbursed amount minus completed payments)
    completed_payments_amount = sum(
        p.get("amount", 0) for p in payments if p["status"] == "completed"
    )
    total_outstanding_amount = total_disbursed_amount - completed_payments_amount
    
    today = date.today()
    overdue_payments = [
        p for p in payments
        if p["status"] in ["scheduled", "retry_pending", "failed"] and p.get("due_date") and p["due_date"] < today
    ]
    overdue_payments_count = len(overdue_payments)
    
    week_end = today + timedelta(days=7)
    payments_due_this_week = len([
        p for p in payments
        if p["status"] == "scheduled" and p.get("due_date") and today <= p["due_date"] <= week_end
    ])
    
    applications_by_type = {
        "personal": len([a for a in applications if a["loan_type"] == "personal"]),
        "home": len([a for a in applications if a["loan_type"] == "home"]),
        "auto": len([a for a in applications if a["loan_type"] == "auto"]),
    }
    
    return {
        "total_borrowers": total_borrowers,
        "total_applications": total_applications,
        "pending_applications": pending_applications,
        "approved_applications": approved_applications,
        "rejected_applications": rejected_applications,
        "total_disbursed_amount": total_disbursed_amount,
        "total_outstanding_amount": max(0, total_outstanding_amount),
        "overdue_payments_count": overdue_payments_count,
        "payments_due_this_week": payments_due_this_week,
        "applications_by_type": applications_by_type,
    }


# Seed Data Function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store.get("borrowers"):
        return  # Already seeded
    
    # Create borrowers
    borrower1_data = BorrowerCreate(
        first_name="John",
        last_name="Smith",
        email="john.smith@email.com",
        phone="555-123-4567",
        date_of_birth=date(1985, 6, 15),
        ssn_last_four="1234",
        address_line1="123 Main Street",
        address_line2="Apt 4B",
        city="New York",
        state="NY",
        zip_code="10001",
        employment_status="employed",
        annual_income=85000.00
    )
    borrower1 = create_borrower(store, borrower1_data)
    borrower1["credit_score"] = 750
    
    borrower2_data = BorrowerCreate(
        first_name="Sarah",
        last_name="Johnson",
        email="sarah.johnson@email.com",
        phone="555-234-5678",
        date_of_birth=date(1990, 3, 22),
        ssn_last_four="5678",
        address_line1="456 Oak Avenue",
        city="Los Angeles",
        state="CA",
        zip_code="90001",
        employment_status="self_employed",
        annual_income=120000.00
    )
    borrower2 = create_borrower(store, borrower2_data)
    borrower2["credit_score"] = 680
    
    borrower3_data = BorrowerCreate(
        first_name="Michael",
        last_name="Williams",
        email="michael.williams@email.com",
        phone="555-345-6789",
        date_of_birth=date(1978, 11, 8),
        ssn_last_four="9012",
        address_line1="789 Pine Road",
        city="Chicago",
        state="IL",
        zip_code="60601",
        employment_status="employed",
        annual_income=95000.00
    )
    borrower3 = create_borrower(store, borrower3_data)
    borrower3["credit_score"] = 720
    
    borrower4_data = BorrowerCreate(
        first_name="Emily",
        last_name="Davis",
        email="emily.davis@email.com",
        phone="555-456-7890",
        date_of_birth=date(1982, 7, 30),
        ssn_last_four="3456",
        address_line1="321 Elm Street",
        city="Houston",
        state="TX",
        zip_code="77001",
        employment_status="employed",
        annual_income=72000.00
    )
    borrower4 = create_borrower(store, borrower4_data)
    borrower4["credit_score"] = 690
    
    # Create documents for borrowers
    doc1_data = DocumentCreate(
        borrower_id=borrower1["id"],
        document_type="id_proof",
        file_name="drivers_license_john.pdf",
        file_url="https://storage.example.com/docs/dl_john.pdf",
        file_size_bytes=245000,
        mime_type="application/pdf"
    )
    doc1 = create_document(store, doc1_data)
    doc1["status"] = "verified"
    doc1["verified_by"] = "Admin User"
    doc1["verified_at"] = datetime.utcnow()
    
    doc2_data = DocumentCreate(
        borrower_id=borrower1["id"],
        document_type="income_proof",
        file_name="w2_2023_john.pdf",
        file_url="https://storage.example.com/docs/w2_john.pdf",
        file_size_bytes=180000,
        mime_type="application/pdf"
    )
    doc2 = create_document(store, doc2_data)
    doc2["status"] = "verified"
    doc2["verified_by"] = "Admin User"
    doc2["verified_at"] = datetime.utcnow()
    
    doc3_data = DocumentCreate(
        borrower_id=borrower2["id"],
        document_type="id_proof",
        file_name="passport_sarah.pdf",
        file_url="https://storage.example.com/docs/passport_sarah.pdf",
        file_size_bytes=320000,
        mime_type="application/pdf"
    )
    doc3 = create_document(store, doc3_data)
    doc3["status"] = "verified"
    doc3["verified_by"] = "Admin User"
    doc3["verified_at"] = datetime.utcnow()
    
    doc4_data = DocumentCreate(
        borrower_id=borrower2["id"],
        document_type="income_proof",
        file_name="tax_return_sarah.pdf",
        file_url="https://storage.example.com/docs/tax_sarah.pdf",
        file_size_bytes=450000,
        mime_type="application/pdf"
    )
    doc4 = create_document(store, doc4_data)
    doc4["status"] = "verified"
    doc4["verified_by"] = "Admin User"
    doc4["verified_at"] = datetime.utcnow()
    
    doc5_data = DocumentCreate(
        borrower_id=borrower3["id"],
        document_type="id_proof",
        file_name="id_michael.pdf",
        file_url="https://storage.example.com/docs/id_michael.pdf",
        file_size_bytes=200000,
        mime_type="application/pdf"
    )
    doc5 = create_document(store, doc5_data)
    doc5["status"] = "verified"
    doc5["verified_by"] = "Admin User"
    doc5["verified_at"] = datetime.utcnow()
    
    doc6_data = DocumentCreate(
        borrower_id=borrower3["id"],
        document_type="income_proof",
        file_name="paystub_michael.pdf",
        file_url="https://storage.example.com/docs/paystub_michael.pdf",
        file_size_bytes=150000,
        mime_type="application/pdf"
    )
    doc6 = create_document(store, doc6_data)
    doc6["status"] = "verified"
    doc6["verified_by"] = "Admin User"
    doc6["verified_at"] = datetime.utcnow()
    
    doc7_data = DocumentCreate(
        borrower_id=borrower4["id"],
        document_type="id_proof",
        file_name="license_emily.pdf",
        file_url="https://storage.example.com/docs/license_emily.pdf",
        file_size_bytes=230000,
        mime_type="application/pdf"
    )
    create_document(store, doc7_data)
    
    doc8_data = DocumentCreate(
        borrower_id=borrower4["id"],
        document_type="income_proof",
        file_name="w2_emily.pdf",
        file_url="https://storage.example.com/docs/w2_emily.pdf",
        file_size_bytes=175000,
        mime_type="application/pdf"
    )
    create_document(store, doc8_data)
    
    # Create loan applications
    app1_data = LoanApplicationCreate(
        borrower_id=borrower1["id"],
        loan_type="personal",
        amount_requested=25000.00,
        term_months=36,
        purpose="Home renovation and kitchen upgrade"
    )
    app1 = create_loan_application(store, app1_data)
    app1["status"] = "disbursed"
    app1["credit_score_at_application"] = 750
    app1["amount_approved"] = 25000.00
    app1["interest_rate"] = 8.5
    app1["monthly_payment"] = _calculate_monthly_payment(25000, 8.5, 36)
    app1["approved_by"] = "Loan Officer A"
    app1["approved_at"] = datetime.utcnow() - timedelta(days=60)
    app1["disbursed_at"] = datetime.utcnow() - timedelta(days=55)
    
    app2_data = LoanApplicationCreate(
        borrower_id=borrower2["id"],
        loan_type="home",
        amount_requested=350000.00,
        term_months=360,
        purpose="Purchase of primary residence"
    )
    app2 = create_loan_application(store, app2_data)
    app2["status"] = "under_review"
    app2["credit_score_at_application"] = 680
    
    app3_data = LoanApplicationCreate(
        borrower_id=borrower3["id"],
        loan_type="auto",
        amount_requested=35000.00,
        term_months=60,
        purpose="Purchase of new vehicle"
    )
    app3 = create_loan_application(store, app3_data)
    app3["status"] = "approved"
    app3["credit_score_at_application"] = 720
    app3["amount_approved"] = 35000.00
    app3["interest_rate"] = 6.25
    app3["monthly_payment"] = _calculate_monthly_payment(35000, 6.25, 60)
    app3["approved_by"] = "Loan Officer B"
    app3["approved_at"] = datetime.utcnow() - timedelta(days=5)
    
    app4_data = LoanApplicationCreate(
        borrower_id=borrower4["id"],
        loan_type="personal",
        amount_requested=15000.00,
        term_months=24,
        purpose="Debt consolidation"
    )
    app4 = create_loan_application(store, app4_data)
    app4["status"] = "draft"
    
    app5_data = LoanApplicationCreate(
        borrower_id=borrower1["id"],
        loan_type="auto",
        amount_requested=28000.00,
        term_months=48,
        purpose="Vehicle purchase"
    )
    app5 = create_loan_application(store, app5_data)
    app5["status"] = "rejected"
    app5["credit_score_at_application"] = 750
    app5["rejection_reason"] = "Existing loan balance too high for additional debt"
    
    # Create payments for disbursed loan
    today = date.today()
    for i in range(1, 4):
        payment_data = PaymentCreate(
            loan_application_id=app1["id"],
            payment_type="emi",
            amount=app1["monthly_payment"],
            principal_amount=app1["monthly_payment"] * 0.7,
            interest_amount=app1["monthly_payment"] * 0.3,
            due_date=today - timedelta(days=30 * (3 - i))
        )
        payment = create_payment(store, payment_data)
        payment["status"] = "completed"
        payment["paid_date"] = payment["due_date"]
        payment["transaction_reference"] = f"TXN-{uuid.uuid4().hex[:8].upper()}"
    
    # Upcoming payment
    payment_upcoming = PaymentCreate(
        loan_application_id=app1["id"],
        payment_type="emi",
        amount=app1["monthly_payment"],
        principal_amount=app1["monthly_payment"] * 0.72,
        interest_amount=app1["monthly_payment"] * 0.28,
        due_date=today + timedelta(days=5)
    )
    create_payment(store, payment_upcoming)
    
    # Overdue payment
    payment_overdue = PaymentCreate(
        loan_application_id=app1["id"],
        payment_type="emi",
        amount=app1["monthly_payment"],
        principal_amount=app1["monthly_payment"] * 0.71,
        interest_amount=app1["monthly_payment"] * 0.29,
        due_date=today - timedelta(days=3)
    )
    overdue = create_payment(store, payment_overdue)
    overdue["status"] = "retry_pending"
    overdue["retry_count"] = 1
    overdue["failure_reason"] = "Insufficient funds"