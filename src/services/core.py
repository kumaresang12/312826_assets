import uuid
import base64
import math
from datetime import datetime, date, timedelta
from decimal import Decimal
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    CustomerRequest, LoanRequest, LoanUpdateRequest, 
    PaymentRequest, DocumentRequest
)
from src.database import get_store

# Collection keys
CUSTOMERS_COLLECTION = "customers"
LOANS_COLLECTION = "loans"
PAYMENTS_COLLECTION = "payments"
DOCUMENTS_COLLECTION = "documents"

def _next_loan_number(store: dict[str, Any]) -> str:
    count = len(store[LOANS_COLLECTION])
    return f"LN-{count + 1:06d}"

def _next_payment_number(store: dict[str, Any]) -> str:
    count = len(store[PAYMENTS_COLLECTION])
    return f"PY-{count + 1:06d}"

# Customer functions
def create_customer(store: dict[str, Any], data: CustomerRequest) -> dict:
    # Check email uniqueness
    for customer in store[CUSTOMERS_COLLECTION].values():
        if customer["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[CUSTOMERS_COLLECTION][record_id] = record
    return record

def get_customers(store: dict[str, Any], search: str = None, status: str = None, 
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CUSTOMERS_COLLECTION].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if (search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower() or 
                search_lower in str(i.get('email', '')).lower())
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "customers": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    return store[CUSTOMERS_COLLECTION].get(customer_id)

def update_customer(store: dict[str, Any], customer_id: str, data: CustomerRequest) -> Optional[dict]:
    record = store[CUSTOMERS_COLLECTION].get(customer_id)
    if not record:
        return None
    
    # Check email uniqueness (exclude current customer)
    for cust_id, customer in store[CUSTOMERS_COLLECTION].items():
        if cust_id != customer_id and customer["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Loan functions
def create_loan(store: dict[str, Any], data: LoanRequest) -> dict:
    # Verify customer exists
    if data.customer_id not in store[CUSTOMERS_COLLECTION]:
        raise HTTPException(status_code=422, detail="Customer not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "loan_number": _next_loan_number(store),
        **data.model_dump(),
        "status": "pending",
        "approved_amount": None,
        "approved_rate": None,
        "disbursement_date": None,
        "created_at": now,
        "updated_at": now,
    }
    store[LOANS_COLLECTION][record_id] = record
    return record

def get_loans(store: dict[str, Any], customer_id: str = None, status: str = None, 
              product_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[LOANS_COLLECTION].values())
    
    # Filter by customer_id
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by product_type
    if product_type:
        items = [i for i in items if i.get("product_type") == product_type]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "loans": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_loan(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    return store[LOANS_COLLECTION].get(loan_id)

def update_loan(store: dict[str, Any], loan_id: str, data: LoanUpdateRequest) -> Optional[dict]:
    record = store[LOANS_COLLECTION].get(loan_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def get_loan_emi_schedule(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    loan = store[LOANS_COLLECTION].get(loan_id)
    if not loan:
        return None
    
    approved_amount = loan.get("approved_amount")
    approved_rate = loan.get("approved_rate") 
    term_months = loan.get("term_months")
    
    if not all([approved_amount, approved_rate, term_months]):
        # Return empty schedule if loan not fully approved
        return {
            "loan_id": loan_id,
            "schedule": []
        }
    
    # Calculate EMI using standard amortization formula
    P = float(approved_amount)
    r = float(approved_rate) / 100 / 12  # monthly rate
    n = int(term_months)
    
    if r == 0:
        emi = P / n
    else:
        emi = P * r * (1 + r)**n / ((1 + r)**n - 1)
    
    schedule = []
    outstanding = P
    disbursement_date = loan.get("disbursement_date")
    
    # Use disbursement date or today as start date
    if disbursement_date:
        if isinstance(disbursement_date, str):
            start_date = datetime.strptime(disbursement_date, "%Y-%m-%d").date()
        else:
            start_date = disbursement_date
    else:
        start_date = date.today()
    
    for i in range(1, n + 1):
        interest = outstanding * r
        principal = emi - interest
        outstanding -= principal
        
        # Handle final installment rounding
        if i == n:
            principal += outstanding
            outstanding = 0
        
        due_date = start_date + timedelta(days=30 * i)  # Approximate monthly
        
        installment = {
            "installment_number": i,
            "due_date": due_date.isoformat(),
            "emi_amount": round(emi, 2),
            "principal": round(principal, 2),
            "interest": round(interest, 2),
            "outstanding_balance": round(max(0, outstanding), 2),
            "payment_status": "pending"
        }
        schedule.append(installment)
    
    return {
        "loan_id": loan_id,
        "schedule": schedule
    }

# Payment functions
def create_payment(store: dict[str, Any], data: PaymentRequest) -> dict:
    # Verify loan exists
    if data.loan_id not in store[LOANS_COLLECTION]:
        raise HTTPException(status_code=422, detail="Loan not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "payment_number": _next_payment_number(store),
        **data.model_dump(),
        "status": "pending",
        "transaction_id": None,
        "processed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[PAYMENTS_COLLECTION][record_id] = record
    return record

def get_payments(store: dict[str, Any], loan_id: str = None, customer_id: str = None,
                status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PAYMENTS_COLLECTION].values())
    
    # Filter by loan_id
    if loan_id:
        items = [i for i in items if i.get("loan_id") == loan_id]
    
    # Filter by customer_id (requires joining with loans)
    if customer_id:
        customer_loan_ids = {
            loan_id for loan_id, loan in store[LOANS_COLLECTION].items()
            if loan.get("customer_id") == customer_id
        }
        items = [i for i in items if i.get("loan_id") in customer_loan_ids]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "payments": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    return store[PAYMENTS_COLLECTION].get(payment_id)

# Document functions
def upload_document(store: dict[str, Any], data: DocumentRequest) -> dict:
    # Verify customer exists
    if data.customer_id not in store[CUSTOMERS_COLLECTION]:
        raise HTTPException(status_code=422, detail="Customer not found")
    
    # Verify loan exists if provided
    if data.loan_id and data.loan_id not in store[LOANS_COLLECTION]:
        raise HTTPException(status_code=422, detail="Loan not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate file size from base64 data
    try:
        file_size = len(base64.b64decode(data.file_data))
    except Exception:
        file_size = len(data.file_data) * 3 // 4  # Approximate
    
    record = {
        "id": record_id,
        "customer_id": data.customer_id,
        "loan_id": data.loan_id,
        "document_type": data.document_type,
        "filename": data.filename,
        "file_size": file_size,
        "description": data.description,
        "status": "uploaded",
        "created_at": now,
        "updated_at": now,
    }
    store[DOCUMENTS_COLLECTION][record_id] = record
    return record

def get_documents(store: dict[str, Any], customer_id: str = None, loan_id: str = None,
                 document_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[DOCUMENTS_COLLECTION].values())
    
    # Filter by customer_id
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    # Filter by loan_id
    if loan_id:
        items = [i for i in items if i.get("loan_id") == loan_id]
    
    # Filter by document_type
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "documents": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[DOCUMENTS_COLLECTION].get(document_id)

def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[DOCUMENTS_COLLECTION]:
        return False
    del store[DOCUMENTS_COLLECTION][document_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[CUSTOMERS_COLLECTION]:
        return  # Already seeded
    
    # Create sample customers
    customers_data = [
        {
            "first_name": "John",
            "last_name": "Smith", 
            "email": "john.smith@example.com",
            "phone": "+1234567890",
            "date_of_birth": date(1985, 5, 15),
            "address": "123 Main St, New York, NY 10001",
            "employment_status": "employed",
            "annual_income": Decimal("75000")
        },
        {
            "first_name": "Sarah",
            "last_name": "Johnson",
            "email": "sarah.johnson@example.com", 
            "phone": "+1234567891",
            "date_of_birth": date(1990, 8, 22),
            "address": "456 Oak Ave, Los Angeles, CA 90210",
            "employment_status": "self_employed",
            "annual_income": Decimal("95000")
        },
        {
            "first_name": "Michael",
            "last_name": "Brown",
            "email": "michael.brown@example.com",
            "phone": "+1234567892", 
            "date_of_birth": date(1982, 12, 3),
            "address": "789 Pine Rd, Chicago, IL 60601",
            "employment_status": "employed",
            "annual_income": Decimal("82000")
        }
    ]
    
    customer_ids = []
    for customer_data in customers_data:
        from src.schemas import CustomerRequest
        customer = create_customer(store, CustomerRequest(**customer_data))
        customer_ids.append(customer["id"])
    
    # Create sample loans
    loans_data = [
        {
            "customer_id": customer_ids[0],
            "product_type": "personal",
            "amount": Decimal("25000"),
            "purpose": "Home renovation",
            "term_months": 24,
            "requested_rate": Decimal("12.5")
        },
        {
            "customer_id": customer_ids[1], 
            "product_type": "home",
            "amount": Decimal("350000"),
            "purpose": "Purchase primary residence",
            "term_months": 300,
            "requested_rate": Decimal("4.25")
        },
        {
            "customer_id": customer_ids[2],
            "product_type": "auto",
            "amount": Decimal("45000"),
            "purpose": "Purchase new vehicle",
            "term_months": 60,
            "requested_rate": Decimal("7.5")
        }
    ]
    
    loan_ids = []
    for loan_data in loans_data:
        from src.schemas import LoanRequest
        loan = create_loan(store, LoanRequest(**loan_data))
        loan_ids.append(loan["id"])
        
        # Approve first loan
        if loan == loans_data[0]:
            from src.schemas import LoanUpdateRequest
            update_loan(store, loan["id"], LoanUpdateRequest(
                status="approved",
                approved_amount=Decimal("25000"),
                approved_rate=Decimal("12.5"),
                term_months=24
            ))
    
    # Create sample payments
    payments_data = [
        {
            "loan_id": loan_ids[0],
            "amount": Decimal("1200.50"),
            "payment_method": "bank_transfer",
            "payment_reference": "TXN123456789"
        },
        {
            "loan_id": loan_ids[1],
            "amount": Decimal("2500.00"), 
            "payment_method": "upi",
            "payment_reference": "UPI987654321"
        }
    ]
    
    for payment_data in payments_data:
        from src.schemas import PaymentRequest
        create_payment(store, PaymentRequest(**payment_data))
    
    # Create sample documents
    sample_base64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
    
    documents_data = [
        {
            "customer_id": customer_ids[0],
            "document_type": "identity",
            "filename": "passport.pdf",
            "file_data": sample_base64,
            "description": "Passport copy for identity verification"
        },
        {
            "customer_id": customer_ids[1],
            "loan_id": loan_ids[1],
            "document_type": "income",
            "filename": "salary_slip.pdf", 
            "file_data": sample_base64,
            "description": "Recent salary slip"
        },
        {
            "customer_id": customer_ids[2],
            "document_type": "bank_statement",
            "filename": "bank_statement_mar.pdf",
            "file_data": sample_base64,
            "description": "Bank statement for March 2024"
        }
    ]
    
    for document_data in documents_data:
        from src.schemas import DocumentRequest
        upload_document(store, DocumentRequest(**document_data))