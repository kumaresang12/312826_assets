import uuid
import base64
from datetime import datetime, date, timedelta
from decimal import Decimal
from typing import Any, Optional
from src.schemas import (
    ApplicationRequest, DocumentRequest, PaymentRequest,
    CreditCheckResponse, EMICalculationResponse, PaymentProcessResponse
)
from src.database import get_store

# Collection names
APPLICATIONS_COLLECTION = "applications"
DOCUMENTS_COLLECTION = "documents"
PAYMENTS_COLLECTION = "payments"

# Application CRUD operations
def create_application(store: dict[str, Any], data: ApplicationRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Generate application number
    app_number = _next_application_number(store)
    
    record = {
        "id": record_id,
        "application_number": app_number,
        "status": "draft",
        "interest_rate": None,
        "emi_amount": None,
        "approval_date": None,
        "disbursement_date": None,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[APPLICATIONS_COLLECTION][record_id] = record
    return record

def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[APPLICATIONS_COLLECTION].get(application_id)

def get_applications(store: dict[str, Any], status: list[str] = None, loan_type: list[str] = None,
                    sort_by: str = "created_at", order: str = "desc",
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[APPLICATIONS_COLLECTION].values())

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") in status]
    
    # Filter by loan_type
    if loan_type:
        items = [i for i in items if i.get("loan_type") in loan_type]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "applications": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_count": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_application(store: dict[str, Any], application_id: str, data: ApplicationRequest) -> Optional[dict]:
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None
    
    # Update fields from request data
    update_data = data.model_dump()
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def initiate_credit_check(store: dict[str, Any], application_id: str, consent_given: bool) -> Optional[dict]:
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None
    
    if not consent_given:
        return None
        
    # Update application status to credit_check
    record["status"] = "credit_check"
    record["updated_at"] = datetime.utcnow()
    
    # Generate a mock check ID
    check_id = str(uuid.uuid4())
    
    return {
        "status": "initiated",
        "check_id": check_id
    }

def calculate_emi(loan_amount: Decimal, tenure_months: int, interest_rate: Decimal) -> dict:
    """Calculate EMI using compound interest formula: EMI = P * r * (1+r)^n / ((1+r)^n - 1)"""
    P = float(loan_amount)
    r = float(interest_rate) / 100 / 12  # Monthly interest rate
    n = tenure_months
    
    if r == 0:
        emi = P / n
    else:
        emi = P * r * ((1 + r) ** n) / (((1 + r) ** n) - 1)
    
    total_amount = emi * n
    total_interest = total_amount - P
    
    return {
        "emi_amount": round(Decimal(str(emi)), 2),
        "total_interest": round(Decimal(str(total_interest)), 2),
        "total_amount": round(Decimal(str(total_amount)), 2)
    }

# Document CRUD operations
def upload_document(store: dict[str, Any], data: DocumentRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate file size from base64 content if not provided
    file_size = data.file_size
    if not file_size and data.file_content:
        # Rough calculation: base64 encoded size is ~4/3 of original
        encoded_size = len(data.file_content)
        file_size = int(encoded_size * 3 / 4)
    
    # Generate S3 URL (mock)
    s3_key = f"documents/{record_id}/{data.file_name}"
    s3_url = f"https://loan-docs.s3.amazonaws.com/{s3_key}"
    
    record = {
        "id": record_id,
        "status": "uploaded",
        "s3_url": s3_url,
        "s3_key": s3_key,
        "verification_notes": None,
        "file_size": file_size or 0,
        **data.model_dump(exclude={"file_content"}),  # Don't store file content in metadata
        "created_at": now,
        "updated_at": now,
    }
    store[DOCUMENTS_COLLECTION][record_id] = record
    return record

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[DOCUMENTS_COLLECTION].get(document_id)

def get_documents(store: dict[str, Any], application_id: str = None, 
                 document_type: list[str] = None, status: list[str] = None,
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[DOCUMENTS_COLLECTION].values())

    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    # Filter by document_type
    if document_type:
        items = [i for i in items if i.get("document_type") in document_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") in status]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "documents": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_count": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[DOCUMENTS_COLLECTION]:
        return False
    del store[DOCUMENTS_COLLECTION][document_id]
    return True

# Payment CRUD operations
def create_payment(store: dict[str, Any], data: PaymentRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate principal/interest split for EMI payments
    principal_amount = None
    interest_amount = None
    
    if data.payment_type == "emi":
        # Get application details for calculation
        app = get_application(store, data.application_id)
        if app and app.get("emi_amount") and app.get("interest_rate"):
            # Simplified calculation - in real system this would be more complex
            total_emi = float(data.amount)
            rate = float(app.get("interest_rate", 0)) / 100 / 12
            # Rough split - interest first, then principal
            interest_portion = total_emi * 0.7  # Approximate early payment split
            principal_portion = total_emi - interest_portion
            
            principal_amount = round(Decimal(str(principal_portion)), 2)
            interest_amount = round(Decimal(str(interest_portion)), 2)
    
    record = {
        "id": record_id,
        "status": "pending",
        "paid_date": None,
        "stripe_payment_intent_id": None,
        "transaction_id": None,
        "receipt_url": None,
        "principal_amount": principal_amount,
        "interest_amount": interest_amount,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[PAYMENTS_COLLECTION][record_id] = record
    return record

def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    return store[PAYMENTS_COLLECTION].get(payment_id)

def get_payments(store: dict[str, Any], application_id: str = None,
                status: list[str] = None, payment_type: list[str] = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PAYMENTS_COLLECTION].values())

    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") in status]
    
    # Filter by payment_type
    if payment_type:
        items = [i for i in items if i.get("payment_type") in payment_type]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "payments": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_count": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def process_payment(store: dict[str, Any], payment_id: str, stripe_token: str, payment_method: str) -> dict:
    """Process payment via Stripe (mock implementation)"""
    payment = get_payment(store, payment_id)
    if not payment:
        return None
    
    # Mock Stripe processing
    import random
    success = random.choice([True, True, True, False])  # 75% success rate
    
    transaction_id = f"txn_{uuid.uuid4().hex[:12]}"
    receipt_url = f"https://stripe.com/receipts/{transaction_id}" if success else None
    
    # Update payment record
    payment["status"] = "completed" if success else "failed"
    payment["paid_date"] = datetime.utcnow() if success else None
    payment["stripe_payment_intent_id"] = f"pi_{uuid.uuid4().hex[:16]}"
    payment["transaction_id"] = transaction_id
    payment["receipt_url"] = receipt_url
    payment["updated_at"] = datetime.utcnow()
    
    return {
        "status": "completed" if success else "failed",
        "transaction_id": transaction_id,
        "receipt_url": receipt_url
    }

# Helper functions
def _next_application_number(store: dict[str, Any]) -> str:
    """Generate next application number in format LOAN-NNNNNN"""
    count = len(store[APPLICATIONS_COLLECTION])
    return f"LOAN-{count + 1:06d}"

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[APPLICATIONS_COLLECTION]:
        return  # Already seeded
    
    # Create sample applications
    from src.schemas import ApplicationRequest, DocumentRequest, PaymentRequest, PersonalInfo, EmploymentInfo, FinancialInfo
    
    sample_apps = [
        ApplicationRequest(
            loan_type="personal",
            loan_amount=Decimal("200000"),
            tenure_months=24,
            purpose="Home renovation and interior design",
            personal_info=PersonalInfo(
                first_name="Rajesh",
                last_name="Kumar", 
                date_of_birth=date(1985, 6, 15),
                phone="+91-9876543210",
                email="rajesh.kumar@email.com",
                address="123 MG Road, Bangalore, Karnataka 560001"
            ),
            employment_info=EmploymentInfo(
                employment_type="salaried",
                employer_name="Tech Solutions Pvt Ltd",
                monthly_income=Decimal("85000"),
                work_experience_years=8
            ),
            financial_info=FinancialInfo(
                monthly_expenses=Decimal("35000"),
                existing_loans=Decimal("50000"),
                bank_account_number="1234567890123",
                ifsc_code="HDFC0001234"
            )
        ),
        ApplicationRequest(
            loan_type="home",
            loan_amount=Decimal("2500000"),
            tenure_months=240,
            purpose="Purchase of 2BHK apartment in Whitefield",
            personal_info=PersonalInfo(
                first_name="Priya",
                last_name="Sharma",
                date_of_birth=date(1990, 3, 22),
                phone="+91-9765432108",
                email="priya.sharma@email.com", 
                address="456 Brigade Road, Bangalore, Karnataka 560025"
            ),
            employment_info=EmploymentInfo(
                employment_type="salaried",
                employer_name="Global Finance Corp",
                monthly_income=Decimal("125000"),
                work_experience_years=5
            ),
            financial_info=FinancialInfo(
                monthly_expenses=Decimal("45000"),
                existing_loans=Decimal("0"),
                bank_account_number="9876543210987",
                ifsc_code="ICICI0009876"
            )
        ),
        ApplicationRequest(
            loan_type="auto",
            loan_amount=Decimal("800000"),
            tenure_months=60,
            purpose="Purchase of Honda City sedan",
            personal_info=PersonalInfo(
                first_name="Amit",
                last_name="Patel",
                date_of_birth=date(1988, 11, 8),
                phone="+91-9654321076",
                email="amit.patel@email.com",
                address="789 Commercial Street, Bangalore, Karnataka 560012"
            ),
            employment_info=EmploymentInfo(
                employment_type="self_employed",
                employer_name="Patel Trading Company",
                monthly_income=Decimal("95000"),
                work_experience_years=12
            ),
            financial_info=FinancialInfo(
                monthly_expenses=Decimal("40000"),
                existing_loans=Decimal("150000"),
                bank_account_number="5432109876543",
                ifsc_code="SBI000054321"
            )
        ),
        ApplicationRequest(
            loan_type="business",
            loan_amount=Decimal("1200000"),
            tenure_months=48,
            purpose="Expansion of retail electronics store",
            personal_info=PersonalInfo(
                first_name="Sunita",
                last_name="Reddy",
                date_of_birth=date(1982, 9, 12),
                phone="+91-9543210987",
                email="sunita.reddy@email.com",
                address="321 Indiranagar, Bangalore, Karnataka 560038"
            ),
            employment_info=EmploymentInfo(
                employment_type="business",
                employer_name="Reddy Electronics",
                monthly_income=Decimal("180000"),
                work_experience_years=15
            ),
            financial_info=FinancialInfo(
                monthly_expenses=Decimal("65000"),
                existing_loans=Decimal("300000"),
                bank_account_number="6789012345678",
                ifsc_code="AXIS0006789"
            )
        )
    ]
    
    created_apps = []
    for app_data in sample_apps:
        app = create_application(store, app_data)
        created_apps.append(app)
    
    # Update some applications to have different statuses
    if len(created_apps) >= 2:
        created_apps[1]["status"] = "submitted"
        created_apps[1]["updated_at"] = datetime.utcnow()
    
    if len(created_apps) >= 3:
        created_apps[2]["status"] = "approved"
        created_apps[2]["interest_rate"] = Decimal("8.5")
        created_apps[2]["emi_amount"] = Decimal("16500")
        created_apps[2]["approval_date"] = datetime.utcnow() - timedelta(days=5)
        created_apps[2]["updated_at"] = datetime.utcnow()
    
    # Create sample documents for first application
    if created_apps:
        app_id = created_apps[0]["id"]
        
        sample_docs = [
            DocumentRequest(
                application_id=app_id,
                document_type="identity",
                file_name="aadhaar_card.pdf",
                file_content=base64.b64encode(b"Mock Aadhaar card content").decode(),
                file_size=245760,
                mime_type="application/pdf"
            ),
            DocumentRequest(
                application_id=app_id,
                document_type="income", 
                file_name="salary_slip_march.pdf",
                file_content=base64.b64encode(b"Mock salary slip content").decode(),
                file_size=156832,
                mime_type="application/pdf"
            ),
            DocumentRequest(
                application_id=app_id,
                document_type="bank_statement",
                file_name="bank_statement_6months.pdf", 
                file_content=base64.b64encode(b"Mock bank statement content").decode(),
                file_size=512000,
                mime_type="application/pdf"
            )
        ]
        
        for doc_data in sample_docs:
            upload_document(store, doc_data)
    
    # Create sample payments for approved application
    if len(created_apps) >= 3:
        approved_app_id = created_apps[2]["id"]
        
        sample_payments = [
            PaymentRequest(
                application_id=approved_app_id,
                payment_type="processing_fee",
                amount=Decimal("5000"),
                description="Loan processing fee"
            ),
            PaymentRequest(
                application_id=approved_app_id,
                payment_type="emi",
                amount=Decimal("16500"),
                due_date=date.today() + timedelta(days=30),
                description="EMI for month 1"
            ),
            PaymentRequest(
                application_id=approved_app_id, 
                payment_type="emi",
                amount=Decimal("16500"),
                due_date=date.today() + timedelta(days=60),
                description="EMI for month 2"
            )
        ]
        
        created_payments = []
        for payment_data in sample_payments:
            payment = create_payment(store, payment_data)
            created_payments.append(payment)
        
        # Mark first payment as completed
        if created_payments:
            created_payments[0]["status"] = "completed"
            created_payments[0]["paid_date"] = datetime.utcnow() - timedelta(days=3)
            created_payments[0]["transaction_id"] = "txn_1234567890ab"
            created_payments[0]["receipt_url"] = "https://stripe.com/receipts/txn_1234567890ab"
            created_payments[0]["updated_at"] = datetime.utcnow()