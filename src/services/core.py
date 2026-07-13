import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from src.schemas import *
from src.database import get_store

_CUSTOMERS_COLLECTION = "customers"
_LOANS_COLLECTION = "loans"
_DOCUMENTS_COLLECTION = "documents"
_PAYMENTS_COLLECTION = "payments"

# Customer functions
def create_customer(store: dict[str, Any], data: CustomerRequest) -> dict:
    # Check email uniqueness
    for customer in store[_CUSTOMERS_COLLECTION].values():
        if customer["email"] == data.email:
            raise HTTPException(status_code=400, detail="Email already exists")
        if customer["ssn"] == data.ssn:
            raise HTTPException(status_code=400, detail="SSN already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "full_name": f"{data.first_name} {data.last_name}",
        "created_at": now,
        "updated_at": now,
    }
    store[_CUSTOMERS_COLLECTION][record_id] = record
    return record

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    customer = store[_CUSTOMERS_COLLECTION].get(customer_id)
    if customer:
        customer["full_name"] = f"{customer['first_name']} {customer['last_name']}"
    return customer

def get_customers(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CUSTOMERS_COLLECTION].values())
    
    # Add full_name to each customer
    for item in items:
        item["full_name"] = f"{item['first_name']} {item['last_name']}"
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in i["full_name"].lower() or 
                search_lower in i["email"].lower()]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "customers": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_customer(store: dict[str, Any], customer_id: str, data: CustomerRequest) -> Optional[dict]:
    if customer_id not in store[_CUSTOMERS_COLLECTION]:
        return None
    
    # Check email/SSN uniqueness (excluding current record)
    for cust_id, customer in store[_CUSTOMERS_COLLECTION].items():
        if cust_id != customer_id:
            if customer["email"] == data.email:
                raise HTTPException(status_code=400, detail="Email already exists")
            if customer["ssn"] == data.ssn:
                raise HTTPException(status_code=400, detail="SSN already exists")
    
    record = store[_CUSTOMERS_COLLECTION][customer_id]
    for field, value in data.model_dump().items():
        record[field] = value
    
    record["full_name"] = f"{data.first_name} {data.last_name}"
    record["updated_at"] = datetime.utcnow()
    return record

# Loan functions
def _next_loan_number(store: dict[str, Any]) -> str:
    count = len(store[_LOANS_COLLECTION])
    return f"LN-{count + 1:06d}"

def create_loan(store: dict[str, Any], data: LoanRequest) -> dict:
    # Validate customer exists
    if data.customer_id not in store[_CUSTOMERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "loan_number": _next_loan_number(store),
        **data.model_dump(),
        "approved_amount": None,
        "interest_rate": None,
        "status": "draft",
        "credit_score": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_LOANS_COLLECTION][record_id] = record
    
    # Add customer name for response
    customer = store[_CUSTOMERS_COLLECTION][data.customer_id]
    record["customer_name"] = f"{customer['first_name']} {customer['last_name']}"
    
    return record

def get_loan(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    loan = store[_LOANS_COLLECTION].get(loan_id)
    if loan and loan["customer_id"] in store[_CUSTOMERS_COLLECTION]:
        customer = store[_CUSTOMERS_COLLECTION][loan["customer_id"]]
        loan["customer_name"] = f"{customer['first_name']} {customer['last_name']}"
    return loan

def get_loans(store: dict[str, Any], status: str = None, product_type: str = None, 
              search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_LOANS_COLLECTION].values())
    
    # Add customer names
    for item in items:
        if item["customer_id"] in store[_CUSTOMERS_COLLECTION]:
            customer = store[_CUSTOMERS_COLLECTION][item["customer_id"]]
            item["customer_name"] = f"{customer['first_name']} {customer['last_name']}"
        else:
            item["customer_name"] = "Unknown Customer"
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by product type
    if product_type:
        items = [i for i in items if i.get("product_type") == product_type]
    
    # Search by loan number or customer name
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in i.get("loan_number", "").lower() or
                search_lower in i.get("customer_name", "").lower()]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "loans": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_loan(store: dict[str, Any], loan_id: str, data: LoanRequest) -> Optional[dict]:
    if loan_id not in store[_LOANS_COLLECTION]:
        return None
    
    # Validate customer exists
    if data.customer_id not in store[_CUSTOMERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    record = store[_LOANS_COLLECTION][loan_id]
    
    # Only allow updates if status is draft
    if record.get("status") != "draft":
        raise HTTPException(status_code=422, detail="Can only update draft loans")
    
    for field, value in data.model_dump().items():
        if field not in ["loan_number"]:  # loan_number is immutable
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Add customer name
    customer = store[_CUSTOMERS_COLLECTION][record["customer_id"]]
    record["customer_name"] = f"{customer['first_name']} {customer['last_name']}"
    
    return record

def submit_loan(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    if loan_id not in store[_LOANS_COLLECTION]:
        return None
    
    record = store[_LOANS_COLLECTION][loan_id]
    
    if record.get("status") != "draft":
        raise HTTPException(status_code=422, detail="Can only submit draft loans")
    
    # Basic validation - ensure required fields are present
    if not record.get("term_months") or not record.get("employment_income"):
        raise HTTPException(status_code=422, detail="Missing required fields for submission")
    
    record["status"] = "submitted"
    record["updated_at"] = datetime.utcnow()
    
    # Add customer name
    customer = store[_CUSTOMERS_COLLECTION][record["customer_id"]]
    record["customer_name"] = f"{customer['first_name']} {customer['last_name']}"
    
    return record

# Document functions
def upload_document(store: dict[str, Any], data: DocumentRequest) -> dict:
    # Validate loan exists
    if data.loan_id not in store[_LOANS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Loan not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "verification_notes": None,
        "uploaded_at": now,
        "verified_at": None,
    }
    store[_DOCUMENTS_COLLECTION][record_id] = record
    return record

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[_DOCUMENTS_COLLECTION].get(document_id)

def get_documents(store: dict[str, Any], loan_id: str = None, document_type: str = None,
                 status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DOCUMENTS_COLLECTION].values())
    
    # Filter by loan_id
    if loan_id:
        items = [i for i in items if i.get("loan_id") == loan_id]
    
    # Filter by document_type
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by uploaded_at desc
    items.sort(key=lambda i: i.get("uploaded_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "documents": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_document(store: dict[str, Any], document_id: str, data: DocumentStatusUpdate) -> Optional[dict]:
    if document_id not in store[_DOCUMENTS_COLLECTION]:
        return None
    
    record = store[_DOCUMENTS_COLLECTION][document_id]
    
    record["status"] = data.status
    if data.verification_notes:
        record["verification_notes"] = data.verification_notes
    
    if data.status == "verified":
        record["verified_at"] = datetime.utcnow()
    
    return record

# Payment functions
def record_payment(store: dict[str, Any], data: PaymentRequest) -> dict:
    # Validate loan exists
    if data.loan_id not in store[_LOANS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Loan not found")
    
    loan = store[_LOANS_COLLECTION][data.loan_id]
    
    # Calculate principal and interest split (simplified - 50/50 split)
    principal_amount = data.amount * Decimal('0.6')  # 60% to principal
    interest_amount = data.amount * Decimal('0.4')   # 40% to interest
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Set due date as payment date + 30 days (simplified)
    due_date = data.payment_date + timedelta(days=30)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "loan_number": loan["loan_number"],
        "due_date": due_date,
        "status": "pending",
        "principal_amount": principal_amount,
        "interest_amount": interest_amount,
        "created_at": now,
        "processed_at": None,
    }
    store[_PAYMENTS_COLLECTION][record_id] = record
    return record

def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    payment = store[_PAYMENTS_COLLECTION].get(payment_id)
    if payment and payment["loan_id"] in store[_LOANS_COLLECTION]:
        loan = store[_LOANS_COLLECTION][payment["loan_id"]]
        payment["loan_number"] = loan["loan_number"]
    return payment

def get_payments(store: dict[str, Any], loan_id: str = None, status: str = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PAYMENTS_COLLECTION].values())
    
    # Add loan numbers
    for item in items:
        if item["loan_id"] in store[_LOANS_COLLECTION]:
            loan = store[_LOANS_COLLECTION][item["loan_id"]]
            item["loan_number"] = loan["loan_number"]
        else:
            item["loan_number"] = "Unknown"
    
    # Filter by loan_id
    if loan_id:
        items = [i for i in items if i.get("loan_id") == loan_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "payments": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

# Dashboard stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    loans = list(store[_LOANS_COLLECTION].values())
    payments = list(store[_PAYMENTS_COLLECTION].values())
    
    total_loans = len(loans)
    pending_reviews = sum(1 for loan in loans if loan.get("status") == "under_review")
    
    # Approved today (simplified - count approved loans)
    approved_today = sum(1 for loan in loans if loan.get("status") == "approved")
    
    # Total disbursed amount
    total_disbursed = sum(
        loan.get("approved_amount", 0) or 0 
        for loan in loans 
        if loan.get("status") == "disbursed"
    )
    
    # Overdue payments (simplified - payments with due_date before today)
    today = date.today()
    overdue_payments = 0
    collections_due = Decimal(0)
    
    for payment in payments:
        if payment.get("status") == "pending" and payment.get("due_date"):
            if isinstance(payment["due_date"], str):
                # Handle string dates
                try:
                    payment_due_date = datetime.fromisoformat(payment["due_date"]).date()
                except:
                    payment_due_date = date.today()  # fallback
            else:
                payment_due_date = payment["due_date"]
            
            if payment_due_date < today:
                overdue_payments += 1
                collections_due += payment.get("amount", 0) or 0
    
    return {
        "total_loans": total_loans,
        "pending_reviews": pending_reviews,
        "approved_today": approved_today,
        "total_disbursed": Decimal(str(total_disbursed)),
        "overdue_payments": overdue_payments,
        "collections_due": collections_due
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed customers
    if not store[_CUSTOMERS_COLLECTION]:
        customers_data = [
            {
                "first_name": "John", "last_name": "Smith", "email": "john.smith@email.com",
                "phone": "555-0101", "date_of_birth": date(1985, 3, 15), "ssn": "123-45-6789",
                "address": "123 Main St", "city": "New York", "state": "NY", "zip_code": "10001",
                "employer": "Tech Corp", "job_title": "Software Engineer"
            },
            {
                "first_name": "Sarah", "last_name": "Johnson", "email": "sarah.johnson@email.com",
                "phone": "555-0102", "date_of_birth": date(1990, 7, 22), "ssn": "987-65-4321",
                "address": "456 Oak Ave", "city": "Los Angeles", "state": "CA", "zip_code": "90210",
                "employer": "Marketing Inc", "job_title": "Marketing Manager"
            },
            {
                "first_name": "Michael", "last_name": "Brown", "email": "michael.brown@email.com",
                "phone": "555-0103", "date_of_birth": date(1982, 11, 8), "ssn": "456-78-9012",
                "address": "789 Pine Rd", "city": "Chicago", "state": "IL", "zip_code": "60601",
                "employer": "Finance Group", "job_title": "Financial Analyst"
            },
            {
                "first_name": "Emily", "last_name": "Davis", "email": "emily.davis@email.com",
                "phone": "555-0104", "date_of_birth": date(1988, 5, 12), "ssn": "789-01-2345",
                "address": "321 Elm St", "city": "Houston", "state": "TX", "zip_code": "77001",
                "employer": "Healthcare Plus", "job_title": "Nurse Practitioner"
            }
        ]
        
        customer_ids = []
        for cust_data in customers_data:
            customer = create_customer(store, CustomerRequest(**cust_data))
            customer_ids.append(customer["id"])
    
    # Seed loans
    if not store[_LOANS_COLLECTION]:
        loan_data = [
            {
                "customer_id": customer_ids[0], "product_type": "personal",
                "requested_amount": Decimal("15000"), "term_months": 36,
                "purpose": "Debt consolidation", "employment_income": Decimal("75000"),
                "other_income": Decimal("5000")
            },
            {
                "customer_id": customer_ids[1], "product_type": "home",
                "requested_amount": Decimal("350000"), "term_months": 360,
                "purpose": "Home purchase", "employment_income": Decimal("95000"),
                "collateral_value": Decimal("380000")
            },
            {
                "customer_id": customer_ids[2], "product_type": "auto",
                "requested_amount": Decimal("25000"), "term_months": 60,
                "purpose": "Vehicle purchase", "employment_income": Decimal("65000"),
                "collateral_value": Decimal("28000")
            },
            {
                "customer_id": customer_ids[3], "product_type": "sme",
                "requested_amount": Decimal("100000"), "term_months": 84,
                "purpose": "Business expansion", "employment_income": Decimal("120000"),
                "other_income": Decimal("25000")
            }
        ]
        
        loan_ids = []
        for loan in loan_data:
            created_loan = create_loan(store, LoanRequest(**loan))
            loan_ids.append(created_loan["id"])
            
            # Update some loan statuses
            if len(loan_ids) > 1:
                store[_LOANS_COLLECTION][loan_ids[1]]["status"] = "under_review"
                store[_LOANS_COLLECTION][loan_ids[1]]["updated_at"] = datetime.utcnow()
    
    # Seed documents
    if not store[_DOCUMENTS_COLLECTION] and loan_ids:
        doc_data = [
            {
                "loan_id": loan_ids[0], "document_type": "identity",
                "file_name": "drivers_license.pdf", "file_url": "https://example.com/docs/dl1.pdf",
                "description": "Driver's license copy"
            },
            {
                "loan_id": loan_ids[0], "document_type": "income",
                "file_name": "pay_stub.pdf", "file_url": "https://example.com/docs/pay1.pdf",
                "description": "Recent pay stub"
            },
            {
                "loan_id": loan_ids[1], "document_type": "bank_statement",
                "file_name": "bank_statement.pdf", "file_url": "https://example.com/docs/bank1.pdf",
                "description": "Last 3 months bank statement"
            }
        ]
        
        for doc in doc_data:
            upload_document(store, DocumentRequest(**doc))
    
    # Seed payments
    if not store[_PAYMENTS_COLLECTION] and loan_ids:
        today = date.today()
        payment_data = [
            {
                "loan_id": loan_ids[0], "amount": Decimal("500.00"),
                "payment_date": today - timedelta(days=5), "payment_method": "ach",
                "reference_number": "ACH123456"
            },
            {
                "loan_id": loan_ids[1], "amount": Decimal("1200.00"),
                "payment_date": today - timedelta(days=2), "payment_method": "wire",
                "reference_number": "WIRE789012"
            },
            {
                "loan_id": loan_ids[2], "amount": Decimal("450.00"),
                "payment_date": today - timedelta(days=35), "payment_method": "ach",
                "reference_number": "ACH345678"
            }
        ]
        
        for payment in payment_data:
            record_payment(store, PaymentRequest(**payment))