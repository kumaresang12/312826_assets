import uuid
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional, List, Tuple
from decimal import Decimal
from src.schemas import (
    LoanApplicationRequest, LoanApplicationUpdate, PaymentRequest
)
from src.database import get_store

_APPLICATIONS_COLLECTION = "loan_applications"
_LOANS_COLLECTION = "loans"
_PAYMENTS_COLLECTION = "payments"
_DOCUMENTS_COLLECTION = "documents"

def _next_application_number(store: dict[str, Any]) -> str:
    """Generate next application number in format LA-YYYYMMDD-NNNN"""
    today = date.today()
    date_prefix = today.strftime("%Y%m%d")
    
    # Count existing applications for today
    existing_apps = [
        app for app in store[_APPLICATIONS_COLLECTION].values()
        if app.get("application_number", "").startswith(f"LA-{date_prefix}")
    ]
    
    next_num = len(existing_apps) + 1
    return f"LA-{date_prefix}-{next_num:04d}"

def _next_loan_number(store: dict[str, Any]) -> str:
    """Generate next loan number in format LN-YYYYMMDD-NNNN"""
    today = date.today()
    date_prefix = today.strftime("%Y%m%d")
    
    # Count existing loans for today
    existing_loans = [
        loan for loan in store[_LOANS_COLLECTION].values()
        if loan.get("loan_number", "").startswith(f"LN-{date_prefix}")
    ]
    
    next_num = len(existing_loans) + 1
    return f"LN-{date_prefix}-{next_num:04d}"

def _calculate_emi(principal: Decimal, rate: Decimal, tenure: int) -> Decimal:
    """Calculate EMI using standard formula"""
    monthly_rate = rate / (12 * 100)  # Convert annual % to monthly decimal
    emi = principal * monthly_rate * ((1 + monthly_rate) ** tenure) / (((1 + monthly_rate) ** tenure) - 1)
    return round(emi, 2)

def _calculate_credit_score(application: dict) -> int:
    """Simple credit score calculation based on application data"""
    base_score = 650
    
    # Income factor
    monthly_income = float(application.get("monthly_income", 0))
    if monthly_income > 100000:
        base_score += 100
    elif monthly_income > 50000:
        base_score += 50
    elif monthly_income < 25000:
        base_score -= 50
    
    # Employment type factor
    emp_type = application.get("employment_type")
    if emp_type == "SALARIED":
        base_score += 30
    elif emp_type == "BUSINESS":
        base_score += 10
    
    # Experience factor
    experience = application.get("work_experience_years", 0)
    if experience > 5:
        base_score += 20
    elif experience > 2:
        base_score += 10
    
    # Random factor for variability
    base_score += random.randint(-50, 50)
    
    return max(300, min(900, base_score))

def create_loan_application(store: dict[str, Any], data: LoanApplicationRequest) -> dict:
    """Create new loan application"""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        **data.model_dump(),
        "status": "DRAFT",
        "credit_score": None,
        "approval_amount": None,
        "interest_rate": None,
        "rejection_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_APPLICATIONS_COLLECTION][record_id] = record
    return record

def get_loan_applications(store: dict[str, Any], status: list[str] = None, 
                         search: str = None, page: int = 1, page_size: int = 20) -> dict:
    """Get paginated loan applications with filtering"""
    items = list(store[_APPLICATIONS_COLLECTION].values())
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") in status]
    
    # Search filter - search in name, email, phone
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("email", "")).lower() or
            search_lower in str(i.get("phone", "")).lower()
        )]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    """Get loan application by ID"""
    return store[_APPLICATIONS_COLLECTION].get(application_id)

def update_loan_application(store: dict[str, Any], application_id: str, data: LoanApplicationUpdate) -> Optional[dict]:
    """Update loan application - only allowed in DRAFT status"""
    record = store[_APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None
    
    # Only allow updates in DRAFT status
    if record.get("status") != "DRAFT":
        return record  # Return unchanged record
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def submit_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    """Submit loan application for processing"""
    record = store[_APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None
    
    # Can only submit DRAFT applications
    if record.get("status") != "DRAFT":
        return record
    
    # Calculate credit score
    credit_score = _calculate_credit_score(record)
    record["credit_score"] = credit_score
    record["status"] = "SUBMITTED"
    
    # Auto-approve/reject based on credit score
    if credit_score >= 750:
        record["status"] = "APPROVED"
        record["approval_amount"] = record["loan_amount"]
        record["interest_rate"] = Decimal("10.5")  # Base rate for good credit
    elif credit_score >= 650:
        record["status"] = "SUBMITTED"  # Manual review required
    else:
        record["status"] = "REJECTED"
        record["rejection_reason"] = "Credit score below minimum threshold"
    
    record["updated_at"] = datetime.utcnow()
    return record

def create_loan(store: dict[str, Any], application_id: str) -> Optional[dict]:
    """Create loan from approved application"""
    application = store[_APPLICATIONS_COLLECTION].get(application_id)
    if not application or application.get("status") != "APPROVED":
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    
    principal = application["approval_amount"]
    rate = application["interest_rate"]
    tenure = application["tenure_months"]
    monthly_emi = _calculate_emi(principal, rate, tenure)
    
    record = {
        "id": record_id,
        "loan_number": _next_loan_number(store),
        "application_id": application_id,
        "customer_name": f"{application['first_name']} {application['last_name']}",
        "principal_amount": principal,
        "interest_rate": rate,
        "tenure_months": tenure,
        "monthly_emi": monthly_emi,
        "outstanding_balance": principal,
        "status": "ACTIVE",
        "disbursement_date": today,
        "next_due_date": today + timedelta(days=30),
        "created_at": now,
        "updated_at": now,
    }
    
    store[_LOANS_COLLECTION][record_id] = record
    
    # Update application status
    application["status"] = "DISBURSED"
    application["updated_at"] = now
    
    return record

def get_loans(store: dict[str, Any], status: list[str] = None, 
              customer_name: str = None, page: int = 1, page_size: int = 20) -> dict:
    """Get paginated loans with filtering"""
    items = list(store[_LOANS_COLLECTION].values())
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") in status]
    
    # Customer name filter
    if customer_name:
        name_lower = customer_name.lower()
        items = [i for i in items if name_lower in str(i.get("customer_name", "")).lower()]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_loan(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    """Get loan by ID"""
    return store[_LOANS_COLLECTION].get(loan_id)

def get_loan_payments(store: dict[str, Any], loan_id: str) -> Optional[List[dict]]:
    """Get all payments for a loan"""
    if loan_id not in store[_LOANS_COLLECTION]:
        return None
    
    payments = [
        payment for payment in store[_PAYMENTS_COLLECTION].values()
        if payment.get("loan_id") == loan_id
    ]
    
    # Sort by payment_date desc
    payments.sort(key=lambda p: p.get("payment_date") or date.min, reverse=True)
    
    return payments

def create_manual_payment(store: dict[str, Any], loan_id: str, data: PaymentRequest) -> Optional[dict]:
    """Record manual payment"""
    loan = store[_LOANS_COLLECTION].get(loan_id)
    if not loan:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    payment_date = data.payment_date or date.today()
    
    # Calculate principal and interest components (simplified)
    outstanding = loan["outstanding_balance"]
    monthly_rate = loan["interest_rate"] / (12 * 100)
    interest_component = outstanding * monthly_rate
    principal_component = data.amount - interest_component
    
    # Ensure components are non-negative
    if principal_component < 0:
        interest_component = data.amount
        principal_component = Decimal("0")
    
    record = {
        "id": record_id,
        "loan_id": loan_id,
        "amount": data.amount,
        "payment_method": data.payment_method,
        "payment_date": payment_date,
        "status": "COMPLETED",
        "transaction_reference": data.transaction_reference,
        "principal_component": principal_component,
        "interest_component": interest_component,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_PAYMENTS_COLLECTION][record_id] = record
    
    # Update loan outstanding balance
    new_balance = max(Decimal("0"), outstanding - principal_component)
    loan["outstanding_balance"] = new_balance
    
    # Update loan status if fully paid
    if new_balance == 0:
        loan["status"] = "PAID_OFF"
        loan["next_due_date"] = None
    else:
        # Update next due date (simplified - add 30 days)
        loan["next_due_date"] = payment_date + timedelta(days=30)
    
    loan["updated_at"] = now
    
    return record

def upload_document(store: dict[str, Any], file, document_type: str, application_id: str) -> Optional[dict]:
    """Upload document for loan application"""
    # Check if application exists
    if application_id not in store[_APPLICATIONS_COLLECTION]:
        return None
    
    # Validate document type
    valid_types = ["PAN_CARD", "AADHAAR", "SALARY_SLIP", "BANK_STATEMENT", "ID_PROOF"]
    if document_type not in valid_types:
        return None
    
    # Read file content (in real app, would store in S3/filesystem)
    file_content = file.file.read()
    file.file.seek(0)  # Reset for potential re-reads
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "application_id": application_id,
        "document_type": document_type,
        "file_name": file.filename,
        "file_path": f"documents/{record_id}_{file.filename}",  # Simulated path
        "file_size": len(file_content),
        "mime_type": file.content_type or "application/octet-stream",
        "upload_date": now,
        "status": "UPLOADED",
        "created_at": now,
        "_file_content": file_content,  # Store content in memory (for demo)
    }
    
    store[_DOCUMENTS_COLLECTION][record_id] = record
    return record

def get_document(store: dict[str, Any], document_id: str) -> Optional[Tuple[bytes, str, str]]:
    """Get document file content"""
    document = store[_DOCUMENTS_COLLECTION].get(document_id)
    if not document:
        return None
    
    file_content = document.get("_file_content", b"")
    file_name = document["file_name"]
    mime_type = document["mime_type"]
    
    return file_content, file_name, mime_type

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Check if already seeded
    if store[_APPLICATIONS_COLLECTION]:
        return
    
    # Create sample loan applications
    from src.schemas import LoanApplicationRequest
    
    sample_applications = [
        LoanApplicationRequest(
            first_name="Rajesh",
            last_name="Kumar",
            email="rajesh.kumar@email.com",
            phone="9876543210",
            pan_number="ABCDE1234F",
            aadhaar_number="123456789012",
            date_of_birth=date(1985, 3, 15),
            monthly_income=Decimal("75000"),
            employment_type="SALARIED",
            company_name="Tech Solutions Pvt Ltd",
            work_experience_years=8,
            loan_amount=Decimal("500000"),
            tenure_months=36,
            purpose="HOME_IMPROVEMENT"
        ),
        LoanApplicationRequest(
            first_name="Priya",
            last_name="Sharma",
            email="priya.sharma@email.com", 
            phone="9876543211",
            pan_number="BCDEF2345G",
            aadhaar_number="234567890123",
            date_of_birth=date(1990, 7, 22),
            monthly_income=Decimal("45000"),
            employment_type="SALARIED",
            company_name="Healthcare Corp",
            work_experience_years=4,
            loan_amount=Decimal("200000"),
            tenure_months=24,
            purpose="MEDICAL"
        ),
        LoanApplicationRequest(
            first_name="Amit",
            last_name="Patel",
            email="amit.patel@email.com",
            phone="9876543212",
            pan_number="CDEFG3456H",
            aadhaar_number="345678901234",
            date_of_birth=date(1982, 11, 8),
            monthly_income=Decimal("120000"),
            employment_type="BUSINESS",
            company_name="Patel Enterprises",
            work_experience_years=12,
            loan_amount=Decimal("1000000"),
            tenure_months=48,
            purpose="BUSINESS"
        ),
        LoanApplicationRequest(
            first_name="Sneha",
            last_name="Reddy",
            email="sneha.reddy@email.com",
            phone="9876543213",
            pan_number="DEFGH4567I",
            aadhaar_number="456789012345",
            date_of_birth=date(1988, 5, 12),
            monthly_income=Decimal("60000"),
            employment_type="SALARIED",
            company_name="Financial Services Ltd",
            work_experience_years=6,
            loan_amount=Decimal("300000"),
            tenure_months=30,
            purpose="EDUCATION"
        )
    ]
    
    # Create applications and some loans
    for i, app_data in enumerate(sample_applications):
        app = create_loan_application(store, app_data)
        
        # Submit and approve some applications
        if i < 2:  # First 2 applications
            submit_loan_application(store, app["id"])
            if app.get("status") == "APPROVED":
                loan = create_loan(store, app["id"])
                
                # Add some payments for the first loan
                if i == 0 and loan:
                    from src.schemas import PaymentRequest
                    payment_data = PaymentRequest(
                        amount=Decimal("15000"),
                        payment_method="UPI",
                        transaction_reference="UPI123456789",
                        payment_date=date.today() - timedelta(days=15)
                    )
                    create_manual_payment(store, loan["id"], payment_data)