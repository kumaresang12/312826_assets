import uuid
import hashlib
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    CustomerCreate, CustomerUpdate,
    DocumentCreate
)

_APPLICATIONS_COLLECTION = "applications"
_CUSTOMERS_COLLECTION = "customers"
_DOCUMENTS_COLLECTION = "documents"
_AUDIT_LOGS_COLLECTION = "audit_logs"

# Counter for sequential IDs
_counters = {"applications": 0, "customers": 0}

def _next_application_number(store: dict[str, Any]) -> str:
    _counters["applications"] += 1
    return f"APP-{_counters['applications']:06d}"

def _next_customer_number(store: dict[str, Any]) -> str:
    _counters["customers"] += 1
    return f"CUST-{_counters['customers']:06d}"

def _mask_ssn(ssn: str) -> str:
    if not ssn or len(ssn) < 4:
        return "***-**-****"
    return f"***-**-{ssn[-4:]}"

def _calculate_risk_score(credit_score: Optional[int], loan_amount: Decimal, employment_income: Optional[Decimal]) -> int:
    """Calculate risk score based on credit score, loan amount, and income."""
    base_score = 50
    
    # Credit score component (30-70 points based on credit score)
    if credit_score:
        if credit_score >= 750:
            base_score += 20
        elif credit_score >= 700:
            base_score += 10
        elif credit_score >= 650:
            base_score += 0
        elif credit_score >= 600:
            base_score -= 10
        else:
            base_score -= 20
    
    # Loan to income ratio component
    if employment_income and employment_income > 0:
        loan_to_income_ratio = float(loan_amount) / float(employment_income)
        if loan_to_income_ratio <= 2:
            base_score += 10
        elif loan_to_income_ratio <= 4:
            base_score += 0
        elif loan_to_income_ratio <= 6:
            base_score -= 10
        else:
            base_score -= 20
    
    # Loan amount component
    if loan_amount <= 50000:
        base_score += 10
    elif loan_amount <= 200000:
        base_score += 0
    else:
        base_score -= 10
    
    return max(1, min(100, base_score))

def _get_customer_name(store: dict[str, Any], customer_id: str) -> str:
    """Get customer full name by ID."""
    customer = store[_CUSTOMERS_COLLECTION].get(customer_id)
    if customer:
        return f"{customer.get('first_name', '')} {customer.get('last_name', '')}".strip()
    return "Unknown Customer"

def _log_audit(store: dict[str, Any], entity_type: str, entity_id: str, action: str, 
               user_id: str = "system", changes: dict = None):
    """Create an audit log entry."""
    audit_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    audit_record = {
        "id": audit_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "action": action,
        "user_id": user_id,
        "user_name": "System User",
        "changes": changes or {},
        "ip_address": "127.0.0.1",
        "user_agent": "Internal API",
        "created_at": now
    }
    
    store[_AUDIT_LOGS_COLLECTION][audit_id] = audit_record

# Application functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    # Verify customer exists
    if data.customer_id not in store[_CUSTOMERS_COLLECTION]:
        raise ValueError("Customer not found")
    
    app_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    risk_score = _calculate_risk_score(data.credit_score, data.loan_amount, data.employment_income)
    customer_name = _get_customer_name(store, data.customer_id)
    
    record = {
        "id": app_id,
        "application_number": _next_application_number(store),
        "customer_id": data.customer_id,
        "customer_name": customer_name,
        "product_type": data.product_type,
        "loan_amount": data.loan_amount,
        "loan_purpose": data.loan_purpose,
        "employment_income": data.employment_income,
        "credit_score": data.credit_score,
        "status": "draft",
        "risk_score": risk_score,
        "created_at": now,
        "updated_at": now
    }
    
    store[_APPLICATIONS_COLLECTION][app_id] = record
    _log_audit(store, "application", app_id, "create", changes=record)
    
    return record

def get_applications(store: dict[str, Any], status: str = None, product_type: str = None,
                    customer_name: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_APPLICATIONS_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if product_type:
        items = [i for i in items if i.get("product_type") == product_type]
    
    if customer_name:
        search_lower = customer_name.lower()
        items = [i for i in items if search_lower in str(i.get("customer_name", "")).lower()]
    
    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "applications": paginated,
        "total_count": total,
        "page": page,
        "page_size": page_size
    }

def get_application(store: dict[str, Any], app_id: str) -> Optional[dict]:
    return store[_APPLICATIONS_COLLECTION].get(app_id)

def update_application(store: dict[str, Any], app_id: str, data: ApplicationUpdate) -> Optional[dict]:
    record = store[_APPLICATIONS_COLLECTION].get(app_id)
    if not record:
        return None
    
    old_record = record.copy()
    changes = {}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "customer_id" and value != record.get("customer_id"):
            # Verify new customer exists
            if value not in store[_CUSTOMERS_COLLECTION]:
                raise ValueError("Customer not found")
            record["customer_name"] = _get_customer_name(store, value)
            changes["customer_name"] = record["customer_name"]
        
        if value != record.get(field):
            changes[field] = {"old": record.get(field), "new": value}
            record[field] = value
    
    if changes:
        record["updated_at"] = datetime.utcnow()
        
        # Recalculate risk score if relevant fields changed
        if any(field in changes for field in ["credit_score", "loan_amount", "employment_income"]):
            record["risk_score"] = _calculate_risk_score(
                record.get("credit_score"), 
                record.get("loan_amount"), 
                record.get("employment_income")
            )
            changes["risk_score"] = {"old": old_record.get("risk_score"), "new": record["risk_score"]}
        
        _log_audit(store, "application", app_id, "update", changes=changes)
    
    return record

def approve_application(store: dict[str, Any], app_id: str, notes: str) -> Optional[dict]:
    record = store[_APPLICATIONS_COLLECTION].get(app_id)
    if not record:
        return None
    
    if record.get("status") != "under_review":
        raise ValueError("Application must be under review to approve")
    
    record["status"] = "approved"
    record["updated_at"] = datetime.utcnow()
    
    _log_audit(store, "application", app_id, "approve", changes={"notes": notes, "status": "approved"})
    
    return record

def reject_application(store: dict[str, Any], app_id: str, reason: str) -> Optional[dict]:
    record = store[_APPLICATIONS_COLLECTION].get(app_id)
    if not record:
        return None
    
    if record.get("status") != "under_review":
        raise ValueError("Application must be under review to reject")
    
    record["status"] = "rejected"
    record["updated_at"] = datetime.utcnow()
    
    _log_audit(store, "application", app_id, "reject", changes={"reason": reason, "status": "rejected"})
    
    return record

# Customer functions
def create_customer(store: dict[str, Any], data: CustomerCreate) -> dict:
    # Check email uniqueness
    for customer in store[_CUSTOMERS_COLLECTION].values():
        if customer.get("email") == data.email:
            raise ValueError("Email already exists")
    
    customer_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": customer_id,
        "customer_number": _next_customer_number(store),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "phone": data.phone,
        "date_of_birth": data.date_of_birth,
        "ssn": data.ssn,  # Store as-is (would encrypt in real app)
        "ssn_masked": _mask_ssn(data.ssn) if data.ssn else None,
        "address_line1": data.address_line1,
        "address_line2": data.address_line2,
        "city": data.city,
        "state": data.state,
        "zip_code": data.zip_code,
        "kyc_status": "pending",
        "created_at": now,
        "updated_at": now
    }
    
    store[_CUSTOMERS_COLLECTION][customer_id] = record
    _log_audit(store, "customer", customer_id, "create", changes=record)
    
    return record

def get_customers(store: dict[str, Any], search: str = None, kyc_status: str = None,
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CUSTOMERS_COLLECTION].values())
    
    # Apply search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("email", "")).lower()
        )]
    
    # Apply kyc_status filter
    if kyc_status:
        items = [i for i in items if i.get("kyc_status") == kyc_status]
    
    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "customers": paginated,
        "total_count": total,
        "page": page,
        "page_size": page_size
    }

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    return store[_CUSTOMERS_COLLECTION].get(customer_id)

def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdate) -> Optional[dict]:
    record = store[_CUSTOMERS_COLLECTION].get(customer_id)
    if not record:
        return None
    
    changes = {}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "email" and value != record.get("email"):
            # Check email uniqueness
            for cust_id, customer in store[_CUSTOMERS_COLLECTION].items():
                if cust_id != customer_id and customer.get("email") == value:
                    raise ValueError("Email already exists")
        
        if value != record.get(field):
            changes[field] = {"old": record.get(field), "new": value}
            record[field] = value
            
            # Update masked SSN if SSN changes
            if field == "ssn":
                record["ssn_masked"] = _mask_ssn(value) if value else None
    
    if changes:
        record["updated_at"] = datetime.utcnow()
        _log_audit(store, "customer", customer_id, "update", changes=changes)
    
    return record

# Document functions
def upload_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    # Verify application exists
    if data.application_id not in store[_APPLICATIONS_COLLECTION]:
        raise ValueError("Application not found")
    
    doc_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": doc_id,
        "application_id": data.application_id,
        "document_type": data.document_type,
        "file_name": data.file_name,
        "file_url": data.file_url,
        "file_size": data.file_size,
        "status": "uploaded",
        "verification_notes": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[_DOCUMENTS_COLLECTION][doc_id] = record
    _log_audit(store, "document", doc_id, "create", changes=record)
    
    return record

def get_documents(store: dict[str, Any], application_id: str = None, document_type: str = None,
                 status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DOCUMENTS_COLLECTION].values())
    
    # Apply filters
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "documents": paginated,
        "total_count": total,
        "page": page,
        "page_size": page_size
    }

def get_document(store: dict[str, Any], doc_id: str) -> Optional[dict]:
    return store[_DOCUMENTS_COLLECTION].get(doc_id)

def verify_document(store: dict[str, Any], doc_id: str, verified: bool, notes: str = None) -> Optional[dict]:
    record = store[_DOCUMENTS_COLLECTION].get(doc_id)
    if not record:
        return None
    
    record["status"] = "verified" if verified else "rejected"
    record["verification_notes"] = notes
    record["updated_at"] = datetime.utcnow()
    
    _log_audit(store, "document", doc_id, "verify", changes={
        "verified": verified,
        "status": record["status"],
        "notes": notes
    })
    
    return record

def delete_document(store: dict[str, Any], doc_id: str) -> bool:
    if doc_id not in store[_DOCUMENTS_COLLECTION]:
        return False
    
    _log_audit(store, "document", doc_id, "delete", changes={"deleted": True})
    del store[_DOCUMENTS_COLLECTION][doc_id]
    return True

# Audit log functions
def get_audit_logs(store: dict[str, Any], entity_type: str = None, entity_id: str = None,
                  action: str = None, user_id: str = None, start_date: str = None,
                  end_date: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_AUDIT_LOGS_COLLECTION].values())
    
    # Apply filters
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    
    if action:
        items = [i for i in items if i.get("action") == action]
    
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    
    if start_date:
        try:
            start_dt = datetime.fromisoformat(start_date.replace("Z", "+00:00"))
            items = [i for i in items if i.get("created_at") >= start_dt]
        except ValueError:
            pass
    
    if end_date:
        try:
            end_dt = datetime.fromisoformat(end_date.replace("Z", "+00:00"))
            items = [i for i in items if i.get("created_at") <= end_dt]
        except ValueError:
            pass
    
    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "audit_logs": paginated,
        "total_count": total,
        "page": page,
        "page_size": page_size
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Seed customers first
    if not store[_CUSTOMERS_COLLECTION]:
        customers_data = [
            {
                "first_name": "John",
                "last_name": "Smith", 
                "email": "john.smith@email.com",
                "phone": "+1-555-0123",
                "date_of_birth": date(1985, 6, 15),
                "ssn": "123-45-6789",
                "address_line1": "123 Main St",
                "city": "Boston",
                "state": "MA",
                "zip_code": "02101"
            },
            {
                "first_name": "Sarah",
                "last_name": "Johnson",
                "email": "sarah.johnson@email.com", 
                "phone": "+1-555-0124",
                "date_of_birth": date(1990, 3, 22),
                "ssn": "987-65-4321",
                "address_line1": "456 Oak Ave",
                "city": "New York",
                "state": "NY",
                "zip_code": "10001"
            },
            {
                "first_name": "Michael",
                "last_name": "Davis",
                "email": "michael.davis@email.com",
                "phone": "+1-555-0125", 
                "date_of_birth": date(1982, 11, 8),
                "address_line1": "789 Pine St",
                "city": "Chicago",
                "state": "IL", 
                "zip_code": "60601"
            }
        ]
        
        created_customers = []
        for data in customers_data:
            customer = create_customer(store, CustomerCreate(**data))
            created_customers.append(customer)
        
        # Seed applications
        applications_data = [
            {
                "customer_id": created_customers[0]["id"],
                "product_type": "personal",
                "loan_amount": Decimal("25000"),
                "loan_purpose": "Debt consolidation",
                "employment_income": Decimal("75000"),
                "credit_score": 720
            },
            {
                "customer_id": created_customers[1]["id"],
                "product_type": "home",
                "loan_amount": Decimal("350000"),
                "loan_purpose": "Primary residence purchase",
                "employment_income": Decimal("120000"),
                "credit_score": 780
            },
            {
                "customer_id": created_customers[2]["id"],
                "product_type": "auto",
                "loan_amount": Decimal("45000"),
                "loan_purpose": "Vehicle purchase",
                "employment_income": Decimal("85000"),
                "credit_score": 680
            }
        ]
        
        created_applications = []
        for data in applications_data:
            app = create_application(store, ApplicationCreate(**data))
            created_applications.append(app)
        
        # Update some application statuses
        if created_applications:
            # Set first application to under_review
            app1 = created_applications[0]
            app1["status"] = "under_review"
            app1["updated_at"] = datetime.utcnow()
            
            # Set second application to approved
            app2 = created_applications[1] 
            app2["status"] = "approved"
            app2["updated_at"] = datetime.utcnow()
        
        # Seed documents
        if created_applications:
            documents_data = [
                {
                    "application_id": created_applications[0]["id"],
                    "document_type": "identity",
                    "file_name": "drivers_license.pdf",
                    "file_url": "https://s3.example.com/docs/drivers_license.pdf",
                    "file_size": 245760
                },
                {
                    "application_id": created_applications[0]["id"],
                    "document_type": "income", 
                    "file_name": "pay_stub.pdf",
                    "file_url": "https://s3.example.com/docs/pay_stub.pdf",
                    "file_size": 189440
                },
                {
                    "application_id": created_applications[1]["id"],
                    "document_type": "bank_statement",
                    "file_name": "bank_statement_march.pdf", 
                    "file_url": "https://s3.example.com/docs/bank_statement.pdf",
                    "file_size": 512000
                }
            ]
            
            for data in documents_data:
                upload_document(store, DocumentCreate(**data))