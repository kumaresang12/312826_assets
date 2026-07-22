import uuid
import hashlib
import secrets
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from decimal import Decimal
from math import ceil
import io
from src.schemas import *
from src.database import get_store

# Collection names
_USERS = "users"
_CUSTOMERS = "customers" 
_LOAN_APPLICATIONS = "loan_applications"
_LOANS = "loans"
_PAYMENTS = "payments"
_DOCUMENTS = "documents"

# User Management
def create_user(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Hash password
    password_hash = hashlib.sha256(data["password"].encode()).hexdigest()
    
    record = {
        "id": record_id,
        "email": data["email"],
        "password_hash": password_hash,
        "role": data.get("role", "CUSTOMER"),
        "first_name": data["first_name"],
        "last_name": data["last_name"],
        "failed_login_attempts": 0,
        "account_locked_until": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_USERS][record_id] = record
    return record

def login_user(store: dict[str, Any], email: str, password: str) -> Optional[dict]:
    # Find user by email
    user = None
    for u in store[_USERS].values():
        if u["email"] == email:
            user = u
            break
    
    if not user:
        return None
    
    # Check if account is locked
    now = datetime.utcnow()
    if user.get("account_locked_until") and user["account_locked_until"] > now:
        return None
    
    # Verify password
    password_hash = hashlib.sha256(password.encode()).hexdigest()
    if user["password_hash"] != password_hash:
        # Increment failed attempts
        user["failed_login_attempts"] = user.get("failed_login_attempts", 0) + 1
        if user["failed_login_attempts"] >= 5:
            user["account_locked_until"] = now + timedelta(minutes=30)
        return None
    
    # Reset failed attempts on successful login
    user["failed_login_attempts"] = 0
    user["account_locked_until"] = None
    
    # Generate tokens
    access_token = secrets.token_urlsafe(32)
    refresh_token = secrets.token_urlsafe(32)
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "user": {
            "id": user["id"],
            "email": user["email"],
            "role": user["role"],
            "first_name": user["first_name"],
            "last_name": user["last_name"],
            "created_at": user["created_at"]
        }
    }

def refresh_token(store: dict[str, Any], refresh_token: str) -> Optional[dict]:
    # In a real app, we'd validate the refresh token
    # For this mock, just generate new tokens
    access_token = secrets.token_urlsafe(32)
    new_refresh_token = secrets.token_urlsafe(32)
    
    return {
        "access_token": access_token,
        "refresh_token": new_refresh_token,
        "user": {
            "id": str(uuid.uuid4()),
            "email": "user@example.com",
            "role": "CUSTOMER",
            "first_name": "Test",
            "last_name": "User",
            "created_at": datetime.utcnow()
        }
    }

# Customer Management
def create_customer(store: dict[str, Any], data: CustomerCreateRequest) -> dict:
    # Create user first
    user_data = {
        "email": data.email,
        "password": data.password,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "role": "CUSTOMER"
    }
    user = create_user(store, user_data)
    
    # Create customer record
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "user_id": user["id"],
        "email": data.email,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "phone": data.phone,
        "date_of_birth": data.date_of_birth,
        "address": data.address,
        "annual_income": data.annual_income,
        "status": "ACTIVE",
        "created_at": now,
        "updated_at": now,
    }
    store[_CUSTOMERS][record_id] = record
    return record

def get_customers(store: dict[str, Any], search: str = None, status: str = None, 
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CUSTOMERS].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in i.get("first_name", "").lower() or
                search_lower in i.get("last_name", "").lower() or
                search_lower in i.get("email", "").lower()]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": ceil(total / page_size) if total > 0 else 0
    }

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    return store[_CUSTOMERS].get(customer_id)

def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdateRequest) -> Optional[dict]:
    record = store[_CUSTOMERS].get(customer_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    loans = list(store[_LOANS].values())
    applications = list(store[_LOAN_APPLICATIONS].values())
    payments = list(store[_PAYMENTS].values())
    
    active_loans = sum(1 for loan in loans if loan.get("status") == "ACTIVE")
    pending_applications = sum(1 for app in applications if app.get("status") == "SUBMITTED")
    
    total_outstanding = sum(
        Decimal(str(loan.get("outstanding_balance", 0)))
        for loan in loans if loan.get("status") == "ACTIVE"
    )
    
    # Find next payment due
    today = date.today()
    next_payment_due = None
    overdue_payments = 0
    
    for payment in payments:
        if payment.get("status") == "PENDING":
            payment_date = payment.get("payment_date")
            if isinstance(payment_date, str):
                payment_date = datetime.strptime(payment_date, "%Y-%m-%d").date()
            elif isinstance(payment_date, datetime):
                payment_date = payment_date.date()
            
            if payment_date:
                if payment_date < today:
                    overdue_payments += 1
                elif not next_payment_due or payment_date < next_payment_due:
                    next_payment_due = payment_date
    
    return {
        "active_loans": active_loans,
        "pending_applications": pending_applications,
        "total_outstanding": total_outstanding,
        "next_payment_due": next_payment_due,
        "overdue_payments": overdue_payments
    }

# Loan Application Management
def create_loan_application(store: dict[str, Any], data: LoanApplicationCreateRequest) -> dict:
    # Verify customer exists
    if not store[_CUSTOMERS].get(data.customer_id):
        raise ValueError("Customer not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "SUBMITTED",
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_LOAN_APPLICATIONS][record_id] = record
    return record

def get_loan_applications(store: dict[str, Any], customer_id: str = None, loan_type: str = None,
                         status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_LOAN_APPLICATIONS].values())
    
    # Filters
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    if loan_type:
        items = [i for i in items if i.get("loan_type") == loan_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": ceil(total / page_size) if total > 0 else 0
    }

def get_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[_LOAN_APPLICATIONS].get(application_id)

def update_loan_application(store: dict[str, Any], application_id: str, data: LoanApplicationUpdateRequest) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Create loan if status changed to DISBURSED
    if data.status == "DISBURSED" and record.get("status") != "DISBURSED":
        create_loan_from_application(store, record)
    
    return record

def create_loan_from_application(store: dict[str, Any], application: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate interest rate based on loan type
    interest_rates = {
        "PERSONAL": Decimal("18.0"),
        "HOME": Decimal("9.5"),
        "AUTO": Decimal("12.0"),
        "SME": Decimal("15.0")
    }
    
    principal = Decimal(str(application["amount"]))
    rate = interest_rates.get(application["loan_type"], Decimal("15.0"))
    tenure = application.get("tenure_months", 12)
    
    # Calculate EMI using simple formula
    monthly_rate = rate / Decimal("1200")  # Annual to monthly percentage
    emi_amount = principal * monthly_rate * (1 + monthly_rate) ** tenure / ((1 + monthly_rate) ** tenure - 1)
    
    record = {
        "id": record_id,
        "customer_id": application["customer_id"],
        "application_id": application["id"],
        "loan_type": application["loan_type"],
        "principal_amount": principal,
        "interest_rate": rate,
        "tenure_months": tenure,
        "emi_amount": emi_amount.quantize(Decimal("0.01")),
        "outstanding_balance": principal,
        "status": "ACTIVE",
        "disbursed_at": now,
        "created_at": now,
    }
    store[_LOANS][record_id] = record
    return record

# Loan Management
def get_loans(store: dict[str, Any], customer_id: str = None, loan_type: str = None,
             status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_LOANS].values())
    
    # Filters
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    if loan_type:
        items = [i for i in items if i.get("loan_type") == loan_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": ceil(total / page_size) if total > 0 else 0
    }

def get_loan(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    return store[_LOANS].get(loan_id)

def get_emi_schedule(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    loan = store[_LOANS].get(loan_id)
    if not loan:
        return None
    
    principal = Decimal(str(loan["principal_amount"]))
    rate = Decimal(str(loan["interest_rate"]))
    tenure = loan["tenure_months"]
    emi_amount = Decimal(str(loan["emi_amount"]))
    
    installments = []
    outstanding = principal
    start_date = loan.get("disbursed_at", datetime.utcnow())
    if isinstance(start_date, str):
        start_date = datetime.fromisoformat(start_date.replace("Z", "+00:00"))
    
    monthly_rate = rate / Decimal("1200")
    
    for i in range(1, tenure + 1):
        due_date = start_date + timedelta(days=30 * i)
        
        interest_component = outstanding * monthly_rate
        principal_component = emi_amount - interest_component
        
        if principal_component > outstanding:
            principal_component = outstanding
            total_amount = outstanding + interest_component
        else:
            total_amount = emi_amount
        
        outstanding -= principal_component
        
        installments.append({
            "installment_number": i,
            "due_date": due_date.date(),
            "principal_amount": principal_component.quantize(Decimal("0.01")),
            "interest_amount": interest_component.quantize(Decimal("0.01")),
            "total_amount": total_amount.quantize(Decimal("0.01")),
            "status": "PENDING"
        })
        
        if outstanding <= 0:
            break
    
    return {
        "loan_id": loan_id,
        "installments": installments
    }

# Payment Management
def record_payment(store: dict[str, Any], data: PaymentCreateRequest) -> dict:
    # Verify loan exists
    if not store[_LOANS].get(data.loan_id):
        raise ValueError("Loan not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    payment_date = data.payment_date or date.today()
    
    record = {
        "id": record_id,
        "loan_id": data.loan_id,
        "amount": data.amount,
        "payment_method": data.payment_method,
        "reference_number": data.reference_number,
        "status": "PENDING",
        "payment_date": payment_date,
        "created_at": now,
    }
    store[_PAYMENTS][record_id] = record
    return record

def get_payments(store: dict[str, Any], customer_id: str = None, loan_id: str = None,
                status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PAYMENTS].values())
    
    # Filter by loan_id first, then by customer_id if needed
    if loan_id:
        items = [i for i in items if i.get("loan_id") == loan_id]
    elif customer_id:
        # Find all loans for this customer
        customer_loans = [l["id"] for l in store[_LOANS].values() if l.get("customer_id") == customer_id]
        items = [i for i in items if i.get("loan_id") in customer_loans]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": ceil(total / page_size) if total > 0 else 0
    }

def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    return store[_PAYMENTS].get(payment_id)

def get_payment_receipt(store: dict[str, Any], payment_id: str) -> Optional[bytes]:
    payment = store[_PAYMENTS].get(payment_id)
    if not payment:
        return None
    
    # Generate a simple PDF-like content (mock)
    receipt_content = f"""
    PAYMENT RECEIPT
    ===============
    Payment ID: {payment['id']}
    Loan ID: {payment['loan_id']}
    Amount: ₹{payment['amount']}
    Method: {payment['payment_method']}
    Date: {payment['payment_date']}
    Status: {payment['status']}
    """
    return receipt_content.encode('utf-8')

# Document Management
def upload_document(store: dict[str, Any], file, document_type: str, application_id: str) -> dict:
    # Verify application exists
    if not store[_LOAN_APPLICATIONS].get(application_id):
        raise ValueError("Loan application not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Mock file handling - in real app would upload to S3
    file_size = len(file.file.read()) if hasattr(file, 'file') else 1024
    file.file.seek(0) if hasattr(file, 'file') else None
    
    record = {
        "id": record_id,
        "application_id": application_id,
        "document_type": document_type,
        "filename": file.filename,
        "file_size": file_size,
        "download_url": f"/api/v1/documents/{record_id}/download",
        "uploaded_at": now,
    }
    store[_DOCUMENTS][record_id] = record
    return record

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[_DOCUMENTS].get(document_id)

def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[_DOCUMENTS]:
        return False
    del store[_DOCUMENTS][document_id]
    return True

def download_document(store: dict[str, Any], document_id: str) -> Optional[bytes]:
    document = store[_DOCUMENTS].get(document_id)
    if not document:
        return None
    
    # Mock file content
    return b"Mock document content"

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed users and customers
    if not store[_CUSTOMERS]:
        # Create sample customers
        customers_data = [
            {
                "email": "john.doe@example.com",
                "password": "password123",
                "first_name": "John",
                "last_name": "Doe",
                "phone": "+91-9876543210",
                "date_of_birth": date(1985, 6, 15),
                "address": "123 Main Street, Mumbai, Maharashtra",
                "annual_income": Decimal("800000")
            },
            {
                "email": "jane.smith@example.com", 
                "password": "password123",
                "first_name": "Jane",
                "last_name": "Smith",
                "phone": "+91-9876543211",
                "date_of_birth": date(1990, 3, 22),
                "address": "456 Park Avenue, Delhi",
                "annual_income": Decimal("1200000")
            },
            {
                "email": "raj.patel@example.com",
                "password": "password123", 
                "first_name": "Raj",
                "last_name": "Patel",
                "phone": "+91-9876543212",
                "date_of_birth": date(1988, 11, 8),
                "address": "789 Garden Road, Bangalore, Karnataka",
                "annual_income": Decimal("950000")
            }
        ]
        
        created_customers = []
        for customer_data in customers_data:
            customer = create_customer(store, CustomerCreateRequest(**customer_data))
            created_customers.append(customer)
    
    # Seed loan applications
    if not store[_LOAN_APPLICATIONS] and created_customers:
        applications_data = [
            {
                "customer_id": created_customers[0]["id"],
                "loan_type": "PERSONAL",
                "amount": Decimal("500000"),
                "purpose": "Home renovation and furniture",
                "tenure_months": 24
            },
            {
                "customer_id": created_customers[1]["id"], 
                "loan_type": "HOME",
                "amount": Decimal("2500000"),
                "purpose": "Purchase of residential property",
                "tenure_months": 240,
                "property_value": Decimal("3500000"),
                "property_address": "Sector 15, Noida, UP"
            },
            {
                "customer_id": created_customers[2]["id"],
                "loan_type": "AUTO", 
                "amount": Decimal("800000"),
                "purpose": "Purchase of new car",
                "tenure_months": 60,
                "vehicle_make": "Honda",
                "vehicle_model": "City",
                "vehicle_year": 2024
            }
        ]
        
        created_applications = []
        for app_data in applications_data:
            app = create_loan_application(store, LoanApplicationCreateRequest(**app_data))
            created_applications.append(app)
            
            # Approve and disburse some applications to create loans
            if len(created_applications) <= 2:
                update_data = LoanApplicationUpdateRequest(status="APPROVED", notes="Application approved after verification")
                update_loan_application(store, app["id"], update_data)
                
                disburse_data = LoanApplicationUpdateRequest(status="DISBURSED", notes="Loan amount disbursed to customer account")
                update_loan_application(store, app["id"], disburse_data)
    
    # Seed payments for existing loans
    if not store[_PAYMENTS]:
        loans = list(store[_LOANS].values())
        if loans:
            payments_data = [
                {
                    "loan_id": loans[0]["id"],
                    "amount": loans[0]["emi_amount"],
                    "payment_method": "UPI",
                    "reference_number": "UPI123456789",
                    "payment_date": date.today() - timedelta(days=30)
                },
                {
                    "loan_id": loans[0]["id"],
                    "amount": loans[0]["emi_amount"], 
                    "payment_method": "BANK_TRANSFER",
                    "reference_number": "TXN987654321",
                    "payment_date": date.today() + timedelta(days=5)
                }
            ]
            
            if len(loans) > 1:
                payments_data.append({
                    "loan_id": loans[1]["id"],
                    "amount": loans[1]["emi_amount"],
                    "payment_method": "DEBIT_CARD", 
                    "reference_number": "CARD555666777",
                    "payment_date": date.today() - timedelta(days=15)
                })
            
            for payment_data in payments_data:
                payment = record_payment(store, PaymentCreateRequest(**payment_data))
                # Mark past payments as completed
                if payment_data["payment_date"] < date.today():
                    payment["status"] = "COMPLETED"