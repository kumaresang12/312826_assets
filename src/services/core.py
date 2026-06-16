import uuid
import hashlib
import re
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import (
    CustomerCreateRequest, CustomerUpdateRequest,
    KYCInitiateRequest, KYCUpdateRequest,
    LoanApplicationCreateRequest, LoanApplicationUpdateRequest,
    LoanApprovalRequest, LoanRejectionRequest,
    DocumentCreateRequest, DocumentVerificationRequest
)

_CUSTOMERS = "customers"
_LOAN_APPLICATIONS = "loan_applications"
_DOCUMENTS = "documents"


def _next_customer_number(store: dict[str, Any]) -> str:
    count = len(store[_CUSTOMERS])
    return f"CUST-{count + 1:06d}"


def _next_application_number(store: dict[str, Any]) -> str:
    count = len(store[_LOAN_APPLICATIONS])
    return f"LOAN-{count + 1:06d}"


def _generate_file_hash(file_url: str) -> str:
    return hashlib.sha256(file_url.encode()).hexdigest()


def _encrypt_field(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    return value


def _validate_pan(pan: str) -> bool:
    pattern = r'^[A-Z]{5}[0-9]{4}[A-Z]{1}$'
    return bool(re.match(pattern, pan.upper()))


def _validate_aadhar(aadhar: str) -> bool:
    pattern = r'^\d{12}$'
    return bool(re.match(pattern, aadhar))


# Customer functions
def create_customer(store: dict[str, Any], data: CustomerCreateRequest) -> dict:
    for customer in store[_CUSTOMERS].values():
        if customer["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "customer_number": _next_customer_number(store),
        "full_name": data.full_name,
        "email": data.email,
        "phone_number": data.phone_number,
        "date_of_birth": data.date_of_birth,
        "pan_number": _encrypt_field(data.pan_number),
        "aadhar_number": _encrypt_field(data.aadhar_number),
        "address_line1": _encrypt_field(data.address_line1),
        "address_line2": _encrypt_field(data.address_line2),
        "city": data.city,
        "state": data.state,
        "postal_code": data.postal_code,
        "employment_type": data.employment_type,
        "annual_income": data.annual_income,
        "kyc_status": "PENDING",
        "risk_category": None,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store[_CUSTOMERS][record_id] = record
    return record


def list_customers(
    store: dict[str, Any],
    search: str = None,
    kyc_status: str = None,
    risk_category: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [c for c in store[_CUSTOMERS].values() if c.get("is_active", True)]
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("full_name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
            or search_lower in str(i.get("phone_number", "")).lower()
        ]
    
    if kyc_status:
        items = [i for i in items if i.get("kyc_status") == kyc_status]
    
    if risk_category:
        items = [i for i in items if i.get("risk_category") == risk_category]
    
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


def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    customer = store[_CUSTOMERS].get(customer_id)
    if customer and customer.get("is_active", True):
        return customer
    return None


def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdateRequest) -> Optional[dict]:
    record = store[_CUSTOMERS].get(customer_id)
    if not record or not record.get("is_active", True):
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != record["email"]:
        return {"error": "Email cannot be changed after creation"}
    
    for field, value in update_data.items():
        if field in ["pan_number", "aadhar_number", "address_line1", "address_line2"]:
            record[field] = _encrypt_field(value)
        else:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    record = store[_CUSTOMERS].get(customer_id)
    if not record or not record.get("is_active", True):
        return None
    
    active_statuses = ["DRAFT", "SUBMITTED", "UNDER_REVIEW", "RISK_ASSESSMENT", "APPROVED", "DISBURSED", "ACTIVE"]
    for loan in store[_LOAN_APPLICATIONS].values():
        if loan.get("customer_id") == customer_id and loan.get("status") in active_statuses:
            return {"error": "Cannot delete customer with active loan applications"}
    
    record["is_active"] = False
    record["updated_at"] = datetime.utcnow()
    return {"success": True}


def initiate_kyc(store: dict[str, Any], customer_id: str, data: KYCInitiateRequest) -> Optional[dict]:
    record = store[_CUSTOMERS].get(customer_id)
    if not record or not record.get("is_active", True):
        return None
    
    if not _validate_pan(data.pan_number):
        return {"error": "Invalid PAN number format"}
    
    if not _validate_aadhar(data.aadhar_number):
        return {"error": "Invalid Aadhar number format"}
    
    record["pan_number"] = _encrypt_field(data.pan_number.upper())
    record["aadhar_number"] = _encrypt_field(data.aadhar_number)
    record["kyc_status"] = "IN_PROGRESS"
    record["updated_at"] = datetime.utcnow()
    return record


def update_kyc_status(store: dict[str, Any], customer_id: str, data: KYCUpdateRequest) -> Optional[dict]:
    record = store[_CUSTOMERS].get(customer_id)
    if not record or not record.get("is_active", True):
        return None
    
    current_status = record.get("kyc_status")
    new_status = data.kyc_status
    
    valid_transitions = {
        "PENDING": ["IN_PROGRESS"],
        "IN_PROGRESS": ["VERIFIED", "REJECTED"],
    }
    
    allowed = valid_transitions.get(current_status, [])
    if new_status not in allowed:
        return {"error": f"Invalid KYC status transition from {current_status} to {new_status}"}
    
    record["kyc_status"] = new_status
    record["updated_at"] = datetime.utcnow()
    return record


# Loan Application functions
def create_loan_application(store: dict[str, Any], data: LoanApplicationCreateRequest) -> dict:
    customer = store[_CUSTOMERS].get(data.customer_id)
    if not customer or not customer.get("is_active", True):
        return {"error": "Customer not found"}
    
    if customer.get("kyc_status") != "VERIFIED":
        return {"error": "Customer KYC must be verified to create loan application"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        "customer_id": data.customer_id,
        "customer_name": customer.get("full_name"),
        "loan_type": data.loan_type,
        "requested_amount": data.requested_amount,
        "approved_amount": None,
        "interest_rate": None,
        "tenure_months": data.tenure_months,
        "purpose": data.purpose,
        "status": "DRAFT",
        "collateral_description": data.collateral_description,
        "collateral_value": data.collateral_value,
        "rejection_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_LOAN_APPLICATIONS][record_id] = record
    return record


def list_loan_applications(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    loan_type: str = None,
    customer_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_LOAN_APPLICATIONS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("application_number", "")).lower()
            or search_lower in str(i.get("customer_name", "")).lower()
        ]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if loan_type:
        items = [i for i in items if i.get("loan_type") == loan_type]
    
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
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


def get_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    application = store[_LOAN_APPLICATIONS].get(application_id)
    if application:
        customer = store[_CUSTOMERS].get(application.get("customer_id"))
        if customer:
            application["customer_name"] = customer.get("full_name")
    return application


def update_loan_application(store: dict[str, Any], application_id: str, data: LoanApplicationUpdateRequest) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record.get("status") != "DRAFT":
        return {"error": "Can only update applications in DRAFT status"}
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record.get("status") != "DRAFT":
        return {"error": "Can only delete applications in DRAFT status"}
    
    del store[_LOAN_APPLICATIONS][application_id]
    return {"success": True}


def submit_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record.get("status") != "DRAFT":
        return {"error": "Can only submit applications in DRAFT status"}
    
    record["status"] = "SUBMITTED"
    record["updated_at"] = datetime.utcnow()
    return record


def approve_loan_application(store: dict[str, Any], application_id: str, data: LoanApprovalRequest) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    allowed_statuses = ["UNDER_REVIEW", "RISK_ASSESSMENT"]
    if record.get("status") not in allowed_statuses:
        return {"error": f"Can only approve applications in {', '.join(allowed_statuses)} status"}
    
    record["status"] = "APPROVED"
    record["approved_amount"] = data.approved_amount
    record["interest_rate"] = data.interest_rate
    record["updated_at"] = datetime.utcnow()
    return record


def reject_loan_application(store: dict[str, Any], application_id: str, data: LoanRejectionRequest) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    allowed_statuses = ["UNDER_REVIEW", "RISK_ASSESSMENT"]
    if record.get("status") not in allowed_statuses:
        return {"error": f"Can only reject applications in {', '.join(allowed_statuses)} status"}
    
    record["status"] = "REJECTED"
    record["rejection_reason"] = data.rejection_reason
    record["updated_at"] = datetime.utcnow()
    return record


# Document functions
def create_document(store: dict[str, Any], data: DocumentCreateRequest) -> dict:
    customer = store[_CUSTOMERS].get(data.customer_id)
    if not customer or not customer.get("is_active", True):
        return {"error": "Customer not found"}
    
    if data.loan_application_id:
        loan_app = store[_LOAN_APPLICATIONS].get(data.loan_application_id)
        if not loan_app:
            return {"error": "Loan application not found"}
        if loan_app.get("customer_id") != data.customer_id:
            return {"error": "Loan application does not belong to this customer"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "customer_id": data.customer_id,
        "customer_name": customer.get("full_name"),
        "loan_application_id": data.loan_application_id,
        "document_type": data.document_type,
        "file_name": data.file_name,
        "file_url": data.file_url,
        "file_size_bytes": data.file_size_bytes,
        "mime_type": data.mime_type,
        "file_hash": _generate_file_hash(data.file_url),
        "verification_status": "PENDING",
        "verification_notes": None,
        "verified_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCUMENTS][record_id] = record
    return record


def list_documents(
    store: dict[str, Any],
    customer_id: str = None,
    loan_application_id: str = None,
    document_type: str = None,
    verification_status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_DOCUMENTS].values())
    
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    if loan_application_id:
        items = [i for i in items if i.get("loan_application_id") == loan_application_id]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    if verification_status:
        items = [i for i in items if i.get("verification_status") == verification_status]
    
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


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    document = store[_DOCUMENTS].get(document_id)
    if document:
        customer = store[_CUSTOMERS].get(document.get("customer_id"))
        if customer:
            document["customer_name"] = customer.get("full_name")
    return document


def delete_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    record = store[_DOCUMENTS].get(document_id)
    if not record:
        return None
    
    if record.get("verification_status") != "PENDING":
        return {"error": "Can only delete documents with PENDING verification status"}
    
    del store[_DOCUMENTS][document_id]
    return {"success": True}


def verify_document(store: dict[str, Any], document_id: str, data: DocumentVerificationRequest) -> Optional[dict]:
    record = store[_DOCUMENTS].get(document_id)
    if not record:
        return None
    
    record["verification_status"] = data.verification_status
    record["verification_notes"] = data.verification_notes
    record["verified_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return record


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    customers = [c for c in store[_CUSTOMERS].values() if c.get("is_active", True)]
    loan_apps = list(store[_LOAN_APPLICATIONS].values())
    documents = list(store[_DOCUMENTS].values())
    
    total_customers = len(customers)
    customers_pending_kyc = sum(1 for c in customers if c.get("kyc_status") == "PENDING")
    customers_verified = sum(1 for c in customers if c.get("kyc_status") == "VERIFIED")
    
    total_loan_applications = len(loan_apps)
    applications_pending_review = sum(
        1 for a in loan_apps 
        if a.get("status") in ["SUBMITTED", "UNDER_REVIEW", "RISK_ASSESSMENT"]
    )
    applications_approved = sum(1 for a in loan_apps if a.get("status") == "APPROVED")
    applications_rejected = sum(1 for a in loan_apps if a.get("status") == "REJECTED")
    
    total_documents = len(documents)
    documents_pending_verification = sum(
        1 for d in documents if d.get("verification_status") == "PENDING"
    )
    
    total_disbursed_amount = sum(
        a.get("approved_amount", 0) or 0
        for a in loan_apps
        if a.get("status") in ["DISBURSED", "ACTIVE"]
    )
    
    return {
        "total_customers": total_customers,
        "customers_pending_kyc": customers_pending_kyc,
        "customers_verified": customers_verified,
        "total_loan_applications": total_loan_applications,
        "applications_pending_review": applications_pending_review,
        "applications_approved": applications_approved,
        "applications_rejected": applications_rejected,
        "total_documents": total_documents,
        "documents_pending_verification": documents_pending_verification,
        "total_disbursed_amount": total_disbursed_amount
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_CUSTOMERS]:
        return
    
    # Create sample customers
    customer1_id = str(uuid.uuid4())
    customer2_id = str(uuid.uuid4())
    customer3_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store[_CUSTOMERS][customer1_id] = {
        "id": customer1_id,
        "customer_number": "CUST-000001",
        "full_name": "Rajesh Kumar Sharma",
        "email": "rajesh.sharma@email.com",
        "phone_number": "9876543210",
        "date_of_birth": date(1985, 5, 15),
        "pan_number": "ABCDE1234F",
        "aadhar_number": "123456789012",
        "address_line1": "123 MG Road",
        "address_line2": "Sector 5",
        "city": "Mumbai",
        "state": "Maharashtra",
        "postal_code": "400001",
        "employment_type": "SALARIED",
        "annual_income": 1200000.00,
        "kyc_status": "VERIFIED",
        "risk_category": "LOW",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_CUSTOMERS][customer2_id] = {
        "id": customer2_id,
        "customer_number": "CUST-000002",
        "full_name": "Priya Patel",
        "email": "priya.patel@email.com",
        "phone_number": "9876543211",
        "date_of_birth": date(1990, 8, 22),
        "pan_number": "FGHIJ5678K",
        "aadhar_number": "234567890123",
        "address_line1": "456 Park Street",
        "address_line2": None,
        "city": "Bangalore",
        "state": "Karnataka",
        "postal_code": "560001",
        "employment_type": "SELF_EMPLOYED",
        "annual_income": 1800000.00,
        "kyc_status": "VERIFIED",
        "risk_category": "MEDIUM",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_CUSTOMERS][customer3_id] = {
        "id": customer3_id,
        "customer_number": "CUST-000003",
        "full_name": "Amit Singh",
        "email": "amit.singh@email.com",
        "phone_number": "9876543212",
        "date_of_birth": date(1988, 3, 10),
        "pan_number": None,
        "aadhar_number": None,
        "address_line1": "789 Gandhi Nagar",
        "address_line2": "Block B",
        "city": "Delhi",
        "state": "Delhi",
        "postal_code": "110001",
        "employment_type": "BUSINESS",
        "annual_income": 2500000.00,
        "kyc_status": "PENDING",
        "risk_category": None,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create sample loan applications
    loan1_id = str(uuid.uuid4())
    loan2_id = str(uuid.uuid4())
    
    store[_LOAN_APPLICATIONS][loan1_id] = {
        "id": loan1_id,
        "application_number": "LOAN-000001",
        "customer_id": customer1_id,
        "customer_name": "Rajesh Kumar Sharma",
        "loan_type": "HOME",
        "requested_amount": 5000000.00,
        "approved_amount": 4500000.00,
        "interest_rate": 8.5,
        "tenure_months": 240,
        "purpose": "Purchase of residential property in Mumbai suburbs",
        "status": "DISBURSED",
        "collateral_description": "Property at Thane, Maharashtra",
        "collateral_value": 6000000.00,
        "rejection_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_LOAN_APPLICATIONS][loan2_id] = {
        "id": loan2_id,
        "application_number": "LOAN-000002",
        "customer_id": customer2_id,
        "customer_name": "Priya Patel",
        "loan_type": "PERSONAL",
        "requested_amount": 500000.00,
        "approved_amount": None,
        "interest_rate": None,
        "tenure_months": 36,
        "purpose": "Business expansion for textile showroom",
        "status": "UNDER_REVIEW",
        "collateral_description": None,
        "collateral_value": None,
        "rejection_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create sample documents
    doc1_id = str(uuid.uuid4())
    doc2_id = str(uuid.uuid4())
    doc3_id = str(uuid.uuid4())
    
    store[_DOCUMENTS][doc1_id] = {
        "id": doc1_id,
        "customer_id": customer1_id,
        "customer_name": "Rajesh Kumar Sharma",
        "loan_application_id": loan1_id,
        "document_type": "SALARY_SLIP",
        "file_name": "salary_slip_jan2024.pdf",
        "file_url": "https://storage.example.com/docs/salary_slip_jan2024.pdf",
        "file_size_bytes": 125000,
        "mime_type": "application/pdf",
        "file_hash": _generate_file_hash("https://storage.example.com/docs/salary_slip_jan2024.pdf"),
        "verification_status": "VERIFIED",
        "verification_notes": "Verified against employer records",
        "verified_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_DOCUMENTS][doc2_id] = {
        "id": doc2_id,
        "customer_id": customer1_id,
        "customer_name": "Rajesh Kumar Sharma",
        "loan_application_id": loan1_id,
        "document_type": "PROPERTY_DEED",
        "file_name": "property_deed_thane.pdf",
        "file_url": "https://storage.example.com/docs/property_deed_thane.pdf",
        "file_size_bytes": 450000,
        "mime_type": "application/pdf",
        "file_hash": _generate_file_hash("https://storage.example.com/docs/property_deed_thane.pdf"),
        "verification_status": "VERIFIED",
        "verification_notes": "Property ownership confirmed",
        "verified_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_DOCUMENTS][doc3_id] = {
        "id": doc3_id,
        "customer_id": customer2_id,
        "customer_name": "Priya Patel",
        "loan_application_id": loan2_id,
        "document_type": "BANK_STATEMENT",
        "file_name": "bank_statement_6months.pdf",
        "file_url": "https://storage.example.com/docs/bank_statement_6months.pdf",
        "file_size_bytes": 280000,
        "mime_type": "application/pdf",
        "file_hash": _generate_file_hash("https://storage.example.com/docs/bank_statement_6months.pdf"),
        "verification_status": "PENDING",
        "verification_notes": None,
        "verified_at": None,
        "created_at": now,
        "updated_at": now,
    }