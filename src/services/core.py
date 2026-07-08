import uuid
import hashlib
from datetime import datetime, date, timedelta
from typing import Any, Optional
import math
from src.schemas import (
    CustomerCreate, CustomerUpdate, LoanApplicationCreate, LoanApplicationUpdate,
    DocumentCreate, SupportTicketCreate, PersonalInfo, FinancialInfo
)
from src.database import get_store

_CUSTOMERS_COLLECTION = "customers"
_LOAN_APPLICATIONS_COLLECTION = "loan_applications"
_DOCUMENTS_COLLECTION = "documents"
_SUPPORT_TICKETS_COLLECTION = "support_tickets"

# Customer functions
def create_customer(store: dict[str, Any], data: CustomerCreate) -> dict:
    # Check for duplicate email
    for customer in store[_CUSTOMERS_COLLECTION].values():
        if customer["email"] == data.email:
            raise ValueError("Email already exists")
    
    customer_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Hash password
    password_hash = hashlib.sha256(data.password.encode()).hexdigest()
    
    customer = {
        "id": customer_id,
        "email": data.email,
        "password_hash": password_hash,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "phone": data.phone,
        "created_at": now,
        "updated_at": now,
    }
    store[_CUSTOMERS_COLLECTION][customer_id] = customer
    
    # Return without password_hash
    customer_response = customer.copy()
    del customer_response["password_hash"]
    return customer_response

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    customer = store[_CUSTOMERS_COLLECTION].get(customer_id)
    if customer:
        customer_response = customer.copy()
        if "password_hash" in customer_response:
            del customer_response["password_hash"]
        return customer_response
    return None

def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdate) -> Optional[dict]:
    customer = store[_CUSTOMERS_COLLECTION].get(customer_id)
    if not customer:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        customer[field] = value
    customer["updated_at"] = datetime.utcnow()
    
    customer_response = customer.copy()
    if "password_hash" in customer_response:
        del customer_response["password_hash"]
    return customer_response

# Loan Application functions
def _next_loan_reference_number(store: dict[str, Any]) -> str:
    today = datetime.utcnow().date()
    today_str = today.strftime("%Y%m%d")
    
    # Count existing applications created today
    count = 0
    for app in store[_LOAN_APPLICATIONS_COLLECTION].values():
        if app["created_at"].date() == today:
            count += 1
    
    return f"LN-{today_str}-{count + 1:05d}"

def create_loan_application(store: dict[str, Any], data: LoanApplicationCreate) -> dict:
    application_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    application = {
        "id": application_id,
        "customer_id": data.customer_id,
        "reference_number": _next_loan_reference_number(store),
        "amount": data.amount,
        "term_months": data.term_months,
        "purpose": data.purpose,
        "status": "draft",
        "personal_info": data.personal_info.model_dump() if data.personal_info else None,
        "financial_info": data.financial_info.model_dump() if data.financial_info else None,
        "terms_accepted": False,
        "submitted_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_LOAN_APPLICATIONS_COLLECTION][application_id] = application
    return application

def get_loan_applications(store: dict[str, Any], customer_id: str, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = [app for app in store[_LOAN_APPLICATIONS_COLLECTION].values() if app["customer_id"] == customer_id]
    
    # Filter by status if provided
    if status:
        items = [app for app in items if app["status"] == status]
    
    # Sort by created_at DESC
    items.sort(key=lambda app: app["created_at"], reverse=True)
    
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
    return store[_LOAN_APPLICATIONS_COLLECTION].get(application_id)

def update_loan_application(store: dict[str, Any], application_id: str, data: LoanApplicationUpdate) -> Optional[dict]:
    application = store[_LOAN_APPLICATIONS_COLLECTION].get(application_id)
    if not application:
        return None
    
    # Only allow updates when status is 'draft'
    if application["status"] != "draft":
        raise ValueError("Cannot update submitted loan application")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "personal_info" and value:
            application[field] = value.model_dump() if hasattr(value, 'model_dump') else value
        elif field == "financial_info" and value:
            application[field] = value.model_dump() if hasattr(value, 'model_dump') else value
        else:
            application[field] = value
    
    application["updated_at"] = datetime.utcnow()
    return application

def submit_loan_application(store: dict[str, Any], application_id: str, terms_accepted: bool) -> Optional[dict]:
    application = store[_LOAN_APPLICATIONS_COLLECTION].get(application_id)
    if not application:
        return None
    
    if application["status"] != "draft":
        raise ValueError("Application is not in draft status")
    
    if not terms_accepted:
        raise ValueError("Terms must be accepted to submit application")
    
    now = datetime.utcnow()
    application["status"] = "submitted"
    application["terms_accepted"] = terms_accepted
    application["submitted_at"] = now
    application["updated_at"] = now
    
    return application

def calculate_monthly_payment(store: dict[str, Any], application_id: str) -> Optional[dict]:
    application = store[_LOAN_APPLICATIONS_COLLECTION].get(application_id)
    if not application:
        return None
    
    principal = application["amount"]
    term_months = application["term_months"]
    apr = 0.12  # Fixed 12% APR
    monthly_rate = apr / 12
    
    # Standard amortization formula: M = P * [r(1+r)^n] / [(1+r)^n - 1]
    if monthly_rate == 0:
        monthly_payment = principal / term_months
    else:
        monthly_payment = principal * (monthly_rate * (1 + monthly_rate) ** term_months) / ((1 + monthly_rate) ** term_months - 1)
    
    total_payment = monthly_payment * term_months
    total_interest = total_payment - principal
    
    return {
        "monthly_payment": round(monthly_payment, 2),
        "apr": apr,
        "total_payment": round(total_payment, 2),
        "total_interest": round(total_interest, 2)
    }

# Document functions
def upload_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    document_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Generate a mock S3 presigned URL
    upload_url = f"https://loan-docs-bucket.s3.amazonaws.com/{document_id}?X-Amz-Algorithm=AWS4-HMAC-SHA256"
    
    document = {
        "id": document_id,
        "loan_application_id": data.loan_application_id,
        "document_type": data.document_type,
        "filename": data.filename,
        "file_size": None,
        "s3_key": f"documents/{document_id}/{data.filename}",
        "status": "uploading",
        "created_at": now,
    }
    store[_DOCUMENTS_COLLECTION][document_id] = document
    
    return {
        "document_id": document_id,
        "upload_url": upload_url
    }

def get_documents(store: dict[str, Any], loan_application_id: str, document_type: str = None) -> list[dict]:
    items = [doc for doc in store[_DOCUMENTS_COLLECTION].values() if doc["loan_application_id"] == loan_application_id]
    
    # Filter by document_type if provided
    if document_type:
        items = [doc for doc in items if doc["document_type"] == document_type]
    
    # Sort by created_at DESC
    items.sort(key=lambda doc: doc["created_at"], reverse=True)
    
    # Add download_url for verified documents
    for item in items:
        if item["status"] == "verified":
            item["download_url"] = f"https://loan-docs-bucket.s3.amazonaws.com/{item['s3_key']}?X-Amz-Algorithm=AWS4-HMAC-SHA256"
        else:
            item["download_url"] = None
    
    return items

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    document = store[_DOCUMENTS_COLLECTION].get(document_id)
    if document:
        # Add download_url for verified documents
        if document["status"] == "verified":
            document["download_url"] = f"https://loan-docs-bucket.s3.amazonaws.com/{document['s3_key']}?X-Amz-Algorithm=AWS4-HMAC-SHA256"
        else:
            document["download_url"] = None
    return document

def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[_DOCUMENTS_COLLECTION]:
        return False
    del store[_DOCUMENTS_COLLECTION][document_id]
    return True

# Support Ticket functions
def _next_ticket_number(store: dict[str, Any]) -> str:
    today = datetime.utcnow().date()
    today_str = today.strftime("%Y%m%d")
    
    # Count existing tickets created today
    count = 0
    for ticket in store[_SUPPORT_TICKETS_COLLECTION].values():
        if ticket["created_at"].date() == today:
            count += 1
    
    return f"TK-{today_str}-{count + 1:05d}"

def create_support_ticket(store: dict[str, Any], data: SupportTicketCreate) -> dict:
    ticket_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    ticket = {
        "id": ticket_id,
        "customer_id": data.customer_id,
        "ticket_number": _next_ticket_number(store),
        "subject": data.subject,
        "description": data.description,
        "category": data.category,
        "status": "open",
        "created_at": now,
        "updated_at": now,
    }
    store[_SUPPORT_TICKETS_COLLECTION][ticket_id] = ticket
    return ticket

def get_support_tickets(store: dict[str, Any], customer_id: str, status: str = None) -> list[dict]:
    items = [ticket for ticket in store[_SUPPORT_TICKETS_COLLECTION].values() if ticket["customer_id"] == customer_id]
    
    # Filter by status if provided
    if status:
        items = [ticket for ticket in items if ticket["status"] == status]
    
    # Sort by created_at DESC
    items.sort(key=lambda ticket: ticket["created_at"], reverse=True)
    
    return items

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed customers
    if not store[_CUSTOMERS_COLLECTION]:
        customers_data = [
            CustomerCreate(
                email="john.doe@email.com",
                password="password123",
                first_name="John",
                last_name="Doe",
                phone="555-0101"
            ),
            CustomerCreate(
                email="jane.smith@email.com",
                password="password456",
                first_name="Jane",
                last_name="Smith",
                phone="555-0102"
            ),
            CustomerCreate(
                email="bob.johnson@email.com",
                password="password789",
                first_name="Bob",
                last_name="Johnson",
                phone="555-0103"
            ),
        ]
        
        created_customers = []
        for customer_data in customers_data:
            try:
                customer = create_customer(store, customer_data)
                created_customers.append(customer)
            except ValueError:
                pass  # Skip duplicate emails
    
    # Seed loan applications
    if not store[_LOAN_APPLICATIONS_COLLECTION] and store[_CUSTOMERS_COLLECTION]:
        customer_ids = list(store[_CUSTOMERS_COLLECTION].keys())
        
        applications_data = [
            LoanApplicationCreate(
                customer_id=customer_ids[0],
                amount=25000.00,
                term_months=48,
                purpose="Home improvement",
                personal_info=PersonalInfo(
                    ssn="123-45-6789",
                    date_of_birth=date(1985, 6, 15),
                    address_line1="123 Main St",
                    city="Springfield",
                    state="IL",
                    zip_code="62701"
                ),
                financial_info=FinancialInfo(
                    annual_income=75000.00,
                    employment_status="employed",
                    employer_name="Tech Corp",
                    employment_length_years=5
                )
            ),
            LoanApplicationCreate(
                customer_id=customer_ids[1],
                amount=15000.00,
                term_months=36,
                purpose="Debt consolidation"
            ),
            LoanApplicationCreate(
                customer_id=customer_ids[0],
                amount=30000.00,
                term_months=60,
                purpose="Vehicle purchase"
            ),
        ]
        
        for app_data in applications_data:
            create_loan_application(store, app_data)
    
    # Seed documents
    if not store[_DOCUMENTS_COLLECTION] and store[_LOAN_APPLICATIONS_COLLECTION]:
        application_ids = list(store[_LOAN_APPLICATIONS_COLLECTION].keys())
        
        documents_data = [
            DocumentCreate(
                loan_application_id=application_ids[0],
                document_type="government_id",
                filename="drivers_license.pdf"
            ),
            DocumentCreate(
                loan_application_id=application_ids[0],
                document_type="pay_stub",
                filename="pay_stub_march_2024.pdf"
            ),
        ]
        
        for doc_data in documents_data:
            upload_document(store, doc_data)
        
        # Update document status to verified for demo
        for doc_id, doc in store[_DOCUMENTS_COLLECTION].items():
            doc["status"] = "verified"
            doc["file_size"] = 125000
    
    # Seed support tickets
    if not store[_SUPPORT_TICKETS_COLLECTION] and store[_CUSTOMERS_COLLECTION]:
        customer_ids = list(store[_CUSTOMERS_COLLECTION].keys())
        
        tickets_data = [
            SupportTicketCreate(
                customer_id=customer_ids[0],
                subject="Question about application status",
                description="I submitted my loan application last week and wanted to check on the status.",
                category="application_help"
            ),
            SupportTicketCreate(
                customer_id=customer_ids[1],
                subject="Unable to upload document",
                description="I'm having trouble uploading my tax return. The page keeps timing out.",
                category="technical_issue"
            ),
        ]
        
        for ticket_data in tickets_data:
            create_support_ticket(store, ticket_data)