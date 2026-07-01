import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    CustomerCreate,
    CustomerUpdate,
    ApplicationCreate,
    ApplicationUpdate,
    ApplicationDecision,
    ApplicationRejection,
)
from src.database import get_store

VALID_DOCUMENT_TYPES = [
    "PROOF_OF_INCOME",
    "TAX_RETURNS",
    "BANK_STATEMENTS",
    "GOVERNMENT_ID",
    "PROOF_OF_RESIDENCE",
    "EMPLOYMENT_VERIFICATION",
]

REQUIRED_DOCUMENT_TYPES = ["PROOF_OF_INCOME", "GOVERNMENT_ID", "BANK_STATEMENTS"]

VALID_MIME_TYPES = ["application/pdf", "image/jpeg", "image/png"]

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB
MAX_TOTAL_SIZE = 100 * 1024 * 1024  # 100MB


# Helper Functions
def _generate_application_number(store: dict[str, Any]) -> str:
    today = datetime.utcnow().strftime("%Y%m%d")
    sequence_key = f"seq_{today}"
    
    if "application_sequence" not in store:
        store["application_sequence"] = {}
    
    current = store["application_sequence"].get(sequence_key, 0)
    current += 1
    store["application_sequence"][sequence_key] = current
    
    return f"APP-{today}-{current:05d}"


def _compute_dti_ratio(record: dict) -> Optional[float]:
    annual_income = record.get("annual_income")
    monthly_expenses = record.get("monthly_expenses") or 0
    existing_debt = record.get("existing_debt") or 0
    
    if not annual_income or annual_income == 0:
        return None
    
    monthly_income = annual_income / 12
    monthly_debt_payment = existing_debt / 12
    total_monthly_obligations = monthly_expenses + monthly_debt_payment
    
    return round((total_monthly_obligations / monthly_income) * 100, 2)


def _check_documents_complete(store: dict[str, Any], application_id: str) -> bool:
    docs = [
        d for d in store["documents"].values() if d.get("application_id") == application_id
    ]
    
    for req_type in REQUIRED_DOCUMENT_TYPES:
        has_clean_doc = any(
            d.get("document_type") == req_type and d.get("scan_status") == "CLEAN"
            for d in docs
        )
        if not has_clean_doc:
            return False
    return True


def _get_customer_application_count(store: dict[str, Any], customer_id: str) -> int:
    return sum(
        1 for a in store["applications"].values() if a.get("customer_id") == customer_id
    )


def _enrich_application(store: dict[str, Any], record: dict) -> dict:
    customer = store["customers"].get(record.get("customer_id"))
    enriched = dict(record)
    
    if customer:
        enriched["customer_name"] = f"{customer.get('first_name', '')} {customer.get('last_name', '')}".strip()
        enriched["customer_email"] = customer.get("email")
    else:
        enriched["customer_name"] = None
        enriched["customer_email"] = None
    
    enriched["dti_ratio"] = _compute_dti_ratio(record)
    enriched["documents_complete"] = _check_documents_complete(store, record["id"])
    
    return enriched


def _enrich_customer(store: dict[str, Any], record: dict) -> dict:
    enriched = dict(record)
    enriched["full_name"] = f"{record.get('first_name', '')} {record.get('last_name', '')}".strip()
    enriched["application_count"] = _get_customer_application_count(store, record["id"])
    return enriched


def _create_audit_log(
    store: dict[str, Any],
    action: str,
    entity_type: str,
    entity_id: str,
    application_id: Optional[str] = None,
    details: Optional[str] = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    application_number = None
    if application_id:
        app = store["applications"].get(application_id)
        if app:
            application_number = app.get("application_number")
    
    record = {
        "id": record_id,
        "application_id": application_id,
        "application_number": application_number,
        "action": action,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "user_id": None,
        "user_email": None,
        "details": details,
        "ip_address": None,
        "created_at": now,
    }
    store["audit_logs"][record_id] = record
    return record


# Customer Functions
def create_customer(store: dict[str, Any], data: CustomerCreate) -> Optional[dict]:
    # Check email uniqueness
    for c in store["customers"].values():
        if c.get("email", "").lower() == data.email.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "phone": data.phone,
        "date_of_birth": data.date_of_birth,
        "ssn_last_four": data.ssn_last_four,
        "ssn_encrypted": f"encrypted_{data.ssn_last_four}",
        "email_verified": False,
        "created_at": now,
        "updated_at": now,
    }
    store["customers"][record_id] = record
    
    _create_audit_log(store, "CREATE", "Customer", record_id)
    
    return _enrich_customer(store, record)


def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    record = store["customers"].get(customer_id)
    if not record:
        return None
    return _enrich_customer(store, record)


def list_customers(
    store: dict[str, Any],
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["customers"].values())
    
    if search:
        search_lower = search.lower()
        items = [
            c for c in items
            if search_lower in c.get("first_name", "").lower()
            or search_lower in c.get("last_name", "").lower()
            or search_lower in c.get("email", "").lower()
        ]
    
    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": [_enrich_customer(store, c) for c in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def update_customer(
    store: dict[str, Any], customer_id: str, data: CustomerUpdate
) -> Optional[Any]:
    record = store["customers"].get(customer_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being updated
    if "email" in update_data:
        for c in store["customers"].values():
            if c["id"] != customer_id and c.get("email", "").lower() == update_data["email"].lower():
                return "email_exists"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    _create_audit_log(store, "UPDATE", "Customer", customer_id)
    
    return _enrich_customer(store, record)


# Application Functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> Any:
    # Verify customer exists
    if data.customer_id not in store["customers"]:
        return "customer_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    application_number = _generate_application_number(store)
    
    record = {
        "id": record_id,
        "application_number": application_number,
        "customer_id": data.customer_id,
        "status": "DRAFT",
        "loan_amount": data.loan_amount,
        "loan_purpose": data.loan_purpose,
        "loan_term_months": data.loan_term_months,
        "employer_name": data.employer_name,
        "job_title": data.job_title,
        "employment_status": data.employment_status,
        "years_employed": data.years_employed,
        "annual_income": data.annual_income,
        "monthly_expenses": data.monthly_expenses,
        "existing_debt": data.existing_debt,
        "residential_address": data.residential_address,
        "residential_city": data.residential_city,
        "residential_state": data.residential_state,
        "residential_zip": data.residential_zip,
        "rejection_reason": None,
        "decision_notes": None,
        "submitted_at": None,
        "decided_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["applications"][record_id] = record
    
    _create_audit_log(store, "CREATE", "Application", record_id, application_id=record_id)
    
    return _enrich_application(store, record)


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store["applications"].get(application_id)
    if not record:
        return None
    return _enrich_application(store, record)


def list_applications(
    store: dict[str, Any],
    status: Optional[str] = None,
    customer_id: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["applications"].values())
    
    if status:
        items = [a for a in items if a.get("status") == status]
    
    if customer_id:
        items = [a for a in items if a.get("customer_id") == customer_id]
    
    if search:
        search_lower = search.lower()
        items = [
            a for a in items
            if search_lower in a.get("application_number", "").lower()
        ]
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val
    
    reverse = order == "desc"
    items.sort(key=get_sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": [_enrich_application(store, a) for a in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def update_application(
    store: dict[str, Any], application_id: str, data: ApplicationUpdate
) -> Optional[Any]:
    record = store["applications"].get(application_id)
    if not record:
        return None
    
    if record.get("status") != "DRAFT":
        return "not_draft"
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    _create_audit_log(store, "UPDATE", "Application", application_id, application_id=application_id)
    
    return _enrich_application(store, record)


def delete_application(store: dict[str, Any], application_id: str) -> Optional[Any]:
    record = store["applications"].get(application_id)
    if not record:
        return None
    
    if record.get("status") != "DRAFT":
        return "not_draft"
    
    # Cascade delete documents
    doc_ids_to_delete = [
        d_id for d_id, d in store["documents"].items()
        if d.get("application_id") == application_id
    ]
    for d_id in doc_ids_to_delete:
        del store["documents"][d_id]
    
    del store["applications"][application_id]
    
    _create_audit_log(store, "DELETE", "Application", application_id, application_id=application_id)
    
    return True


def submit_application(store: dict[str, Any], application_id: str) -> Optional[Any]:
    record = store["applications"].get(application_id)
    if not record:
        return None
    
    if record.get("status") != "DRAFT":
        return "not_draft"
    
    if not _check_documents_complete(store, application_id):
        return "documents_incomplete"
    
    now = datetime.utcnow()
    record["status"] = "SUBMITTED"
    record["submitted_at"] = now
    record["updated_at"] = now
    
    _create_audit_log(store, "SUBMIT", "Application", application_id, application_id=application_id)
    
    return _enrich_application(store, record)


def approve_application(
    store: dict[str, Any], application_id: str, decision: Optional[ApplicationDecision]
) -> Optional[Any]:
    record = store["applications"].get(application_id)
    if not record:
        return None
    
    if record.get("status") not in ["SUBMITTED", "UNDER_REVIEW"]:
        return "invalid_status"
    
    now = datetime.utcnow()
    record["status"] = "APPROVED"
    record["decided_at"] = now
    record["updated_at"] = now
    
    if decision and decision.notes:
        record["decision_notes"] = decision.notes
    
    _create_audit_log(
        store, "APPROVE", "Application", application_id,
        application_id=application_id,
        details=decision.notes if decision else None
    )
    
    return _enrich_application(store, record)


def reject_application(
    store: dict[str, Any], application_id: str, rejection: ApplicationRejection
) -> Optional[Any]:
    record = store["applications"].get(application_id)
    if not record:
        return None
    
    if record.get("status") not in ["SUBMITTED", "UNDER_REVIEW"]:
        return "invalid_status"
    
    now = datetime.utcnow()
    record["status"] = "REJECTED"
    record["rejection_reason"] = rejection.rejection_reason
    record["decided_at"] = now
    record["updated_at"] = now
    
    if rejection.notes:
        record["decision_notes"] = rejection.notes
    
    _create_audit_log(
        store, "REJECT", "Application", application_id,
        application_id=application_id,
        details=rejection.rejection_reason
    )
    
    return _enrich_application(store, record)


# Document Functions
def list_documents(
    store: dict[str, Any],
    application_id: str,
    document_type: Optional[str] = None,
) -> dict:
    items = [
        d for d in store["documents"].values()
        if d.get("application_id") == application_id
    ]
    
    if document_type:
        items = [d for d in items if d.get("document_type") == document_type]
    
    items.sort(key=lambda x: x.get("uploaded_at") or datetime.min, reverse=True)
    
    return {
        "items": items,
        "total": len(items),
    }


def upload_document(
    store: dict[str, Any],
    application_id: str,
    document_type: str,
    file_name: str,
    file_content: bytes,
    content_type: str,
) -> Any:
    # Verify application exists
    application = store["applications"].get(application_id)
    if not application:
        return "application_not_found"
    
    if application.get("status") != "DRAFT":
        return "not_draft"
    
    if document_type not in VALID_DOCUMENT_TYPES:
        return "invalid_document_type"
    
    if content_type not in VALID_MIME_TYPES:
        return "invalid_type"
    
    file_size = len(file_content)
    if file_size > MAX_FILE_SIZE:
        return "file_too_large"
    
    # Check total size
    existing_docs = [
        d for d in store["documents"].values()
        if d.get("application_id") == application_id
    ]
    total_size = sum(d.get("file_size", 0) for d in existing_docs)
    if total_size + file_size > MAX_TOTAL_SIZE:
        return "total_size_exceeded"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "application_id": application_id,
        "document_type": document_type,
        "file_name": file_name,
        "file_size": file_size,
        "mime_type": content_type,
        "s3_key": f"documents/{application_id}/{record_id}/{file_name}",
        "scan_status": "CLEAN",  # Auto-set to CLEAN for simplicity
        "file_content": file_content,  # Store in memory
        "uploaded_at": now,
    }
    store["documents"][record_id] = record
    
    _create_audit_log(
        store, "UPLOAD", "Document", record_id,
        application_id=application_id,
        details=f"Uploaded {document_type}: {file_name}"
    )
    
    # Return without file_content
    return {k: v for k, v in record.items() if k != "file_content"}


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    record = store["documents"].get(document_id)
    if not record:
        return None
    return {k: v for k, v in record.items() if k != "file_content"}


def download_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    record = store["documents"].get(document_id)
    if not record:
        return None
    return {
        "content": record.get("file_content", b""),
        "mime_type": record.get("mime_type", "application/octet-stream"),
        "file_name": record.get("file_name", "download"),
    }


def delete_document(store: dict[str, Any], document_id: str) -> Optional[Any]:
    record = store["documents"].get(document_id)
    if not record:
        return None
    
    application = store["applications"].get(record.get("application_id"))
    if application and application.get("status") != "DRAFT":
        return "not_draft"
    
    _create_audit_log(
        store, "DELETE", "Document", document_id,
        application_id=record.get("application_id"),
        details=f"Deleted {record.get('document_type')}: {record.get('file_name')}"
    )
    
    del store["documents"][document_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    applications = list(store["applications"].values())
    total = len(applications)
    
    pending_review = sum(
        1 for a in applications
        if a.get("status") in ["SUBMITTED", "UNDER_REVIEW"]
    )
    
    now = datetime.utcnow()
    first_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    approved_this_month = sum(
        1 for a in applications
        if a.get("status") == "APPROVED"
        and a.get("decided_at")
        and a["decided_at"] >= first_of_month
    )
    
    rejected_this_month = sum(
        1 for a in applications
        if a.get("status") == "REJECTED"
        and a.get("decided_at")
        and a["decided_at"] >= first_of_month
    )
    
    approved_apps = [a for a in applications if a.get("status") == "APPROVED"]
    total_loan_amount_approved = sum(a.get("loan_amount", 0) for a in approved_apps)
    
    average_loan_amount = 0.0
    if total > 0:
        average_loan_amount = sum(a.get("loan_amount", 0) for a in applications) / total
    
    # Calculate average processing days
    processing_days = []
    for a in applications:
        if a.get("submitted_at") and a.get("decided_at"):
            delta = a["decided_at"] - a["submitted_at"]
            processing_days.append(delta.total_seconds() / 86400)
    
    average_processing_days = 0.0
    if processing_days:
        average_processing_days = sum(processing_days) / len(processing_days)
    
    return {
        "total_applications": total,
        "pending_review": pending_review,
        "approved_this_month": approved_this_month,
        "rejected_this_month": rejected_this_month,
        "total_loan_amount_approved": round(total_loan_amount_approved, 2),
        "average_loan_amount": round(average_loan_amount, 2),
        "average_processing_days": round(average_processing_days, 2),
    }


# Audit Log Functions
def list_audit_logs(
    store: dict[str, Any],
    application_id: Optional[str] = None,
    action: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["audit_logs"].values())
    
    if application_id:
        items = [a for a in items if a.get("application_id") == application_id]
    
    if action:
        items = [a for a in items if a.get("action") == action]
    
    if start_date:
        start_dt = datetime.combine(start_date, datetime.min.time())
        items = [a for a in items if a.get("created_at") and a["created_at"] >= start_dt]
    
    if end_date:
        end_dt = datetime.combine(end_date, datetime.max.time())
        items = [a for a in items if a.get("created_at") and a["created_at"] <= end_dt]
    
    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["customers"]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create sample customers
    customer1_id = str(uuid.uuid4())
    customer1 = {
        "id": customer1_id,
        "first_name": "John",
        "last_name": "Smith",
        "email": "john.smith@email.com",
        "phone": "555-123-4567",
        "date_of_birth": date(1985, 3, 15),
        "ssn_last_four": "1234",
        "ssn_encrypted": "encrypted_1234",
        "email_verified": True,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }
    store["customers"][customer1_id] = customer1
    
    customer2_id = str(uuid.uuid4())
    customer2 = {
        "id": customer2_id,
        "first_name": "Sarah",
        "last_name": "Johnson",
        "email": "sarah.johnson@email.com",
        "phone": "555-987-6543",
        "date_of_birth": date(1990, 7, 22),
        "ssn_last_four": "5678",
        "ssn_encrypted": "encrypted_5678",
        "email_verified": True,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=25),
    }
    store["customers"][customer2_id] = customer2
    
    customer3_id = str(uuid.uuid4())
    customer3 = {
        "id": customer3_id,
        "first_name": "Michael",
        "last_name": "Davis",
        "email": "michael.davis@email.com",
        "phone": "555-456-7890",
        "date_of_birth": date(1978, 11, 8),
        "ssn_last_four": "9012",
        "ssn_encrypted": "encrypted_9012",
        "email_verified": False,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=10),
    }
    store["customers"][customer3_id] = customer3
    
    # Create sample applications
    app1_id = str(uuid.uuid4())
    app1 = {
        "id": app1_id,
        "application_number": "APP-20240115-00001",
        "customer_id": customer1_id,
        "status": "APPROVED",
        "loan_amount": 25000.00,
        "loan_purpose": "HOME_IMPROVEMENT",
        "loan_term_months": 36,
        "employer_name": "Tech Corp Inc",
        "job_title": "Software Engineer",
        "employment_status": "EMPLOYED",
        "years_employed": 5.5,
        "annual_income": 95000.00,
        "monthly_expenses": 2500.00,
        "existing_debt": 5000.00,
        "residential_address": "123 Main Street",
        "residential_city": "Austin",
        "residential_state": "TX",
        "residential_zip": "78701",
        "rejection_reason": None,
        "decision_notes": "Strong income, low DTI ratio",
        "submitted_at": now - timedelta(days=20),
        "decided_at": now - timedelta(days=15),
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=15),
    }
    store["applications"][app1_id] = app1
    
    app2_id = str(uuid.uuid4())
    app2 = {
        "id": app2_id,
        "application_number": "APP-20240118-00001",
        "customer_id": customer2_id,
        "status": "SUBMITTED",
        "loan_amount": 15000.00,
        "loan_purpose": "DEBT_CONSOLIDATION",
        "loan_term_months": 24,
        "employer_name": "Healthcare Plus",
        "job_title": "Registered Nurse",
        "employment_status": "EMPLOYED",
        "years_employed": 8.0,
        "annual_income": 72000.00,
        "monthly_expenses": 2000.00,
        "existing_debt": 12000.00,
        "residential_address": "456 Oak Avenue",
        "residential_city": "Dallas",
        "residential_state": "TX",
        "residential_zip": "75201",
        "rejection_reason": None,
        "decision_notes": None,
        "submitted_at": now - timedelta(days=3),
        "decided_at": None,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=3),
    }
    store["applications"][app2_id] = app2
    
    app3_id = str(uuid.uuid4())
    app3 = {
        "id": app3_id,
        "application_number": "APP-20240120-00001",
        "customer_id": customer3_id,
        "status": "DRAFT",
        "loan_amount": 50000.00,
        "loan_purpose": "MAJOR_PURCHASE",
        "loan_term_months": 60,
        "employer_name": "Self Employed",
        "job_title": "Consultant",
        "employment_status": "SELF_EMPLOYED",
        "years_employed": 3.0,
        "annual_income": 120000.00,
        "monthly_expenses": 4000.00,
        "existing_debt": 20000.00,
        "residential_address": "789 Pine Street",
        "residential_city": "Houston",
        "residential_state": "TX",
        "residential_zip": "77001",
        "rejection_reason": None,
        "decision_notes": None,
        "submitted_at": None,
        "decided_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    store["applications"][app3_id] = app3
    
    app4_id = str(uuid.uuid4())
    app4 = {
        "id": app4_id,
        "application_number": "APP-20240110-00001",
        "customer_id": customer1_id,
        "status": "REJECTED",
        "loan_amount": 75000.00,
        "loan_purpose": "OTHER",
        "loan_term_months": 48,
        "employer_name": "Tech Corp Inc",
        "job_title": "Software Engineer",
        "employment_status": "EMPLOYED",
        "years_employed": 5.0,
        "annual_income": 85000.00,
        "monthly_expenses": 3500.00,
        "existing_debt": 40000.00,
        "residential_address": "123 Main Street",
        "residential_city": "Austin",
        "residential_state": "TX",
        "residential_zip": "78701",
        "rejection_reason": "DTI ratio exceeds acceptable threshold",
        "decision_notes": "Applicant has high existing debt relative to income",
        "submitted_at": now - timedelta(days=35),
        "decided_at": now - timedelta(days=30),
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=30),
    }
    store["applications"][app4_id] = app4
    
    # Create sample documents for approved application
    doc1_id = str(uuid.uuid4())
    doc1 = {
        "id": doc1_id,
        "application_id": app1_id,
        "document_type": "PROOF_OF_INCOME",
        "file_name": "pay_stubs_jan2024.pdf",
        "file_size": 245678,
        "mime_type": "application/pdf",
        "s3_key": f"documents/{app1_id}/{doc1_id}/pay_stubs_jan2024.pdf",
        "scan_status": "CLEAN",
        "file_content": b"Sample PDF content for pay stubs",
        "uploaded_at": now - timedelta(days=22),
    }
    store["documents"][doc1_id] = doc1
    
    doc2_id = str(uuid.uuid4())
    doc2 = {
        "id": doc2_id,
        "application_id": app1_id,
        "document_type": "GOVERNMENT_ID",
        "file_name": "drivers_license.jpg",
        "file_size": 156789,
        "mime_type": "image/jpeg",
        "s3_key": f"documents/{app1_id}/{doc2_id}/drivers_license.jpg",
        "scan_status": "CLEAN",
        "file_content": b"Sample JPEG content for ID",
        "uploaded_at": now - timedelta(days=22),
    }
    store["documents"][doc2_id] = doc2
    
    doc3_id = str(uuid.uuid4())
    doc3 = {
        "id": doc3_id,
        "application_id": app1_id,
        "document_type": "BANK_STATEMENTS",
        "file_name": "bank_statement_dec2023.pdf",
        "file_size": 312456,
        "mime_type": "application/pdf",
        "s3_key": f"documents/{app1_id}/{doc3_id}/bank_statement_dec2023.pdf",
        "scan_status": "CLEAN",
        "file_content": b"Sample PDF content for bank statement",
        "uploaded_at": now - timedelta(days=21),
    }
    store["documents"][doc3_id] = doc3
    
    # Documents for submitted application
    doc4_id = str(uuid.uuid4())
    doc4 = {
        "id": doc4_id,
        "application_id": app2_id,
        "document_type": "PROOF_OF_INCOME",
        "file_name": "w2_form_2023.pdf",
        "file_size": 189234,
        "mime_type": "application/pdf",
        "s3_key": f"documents/{app2_id}/{doc4_id}/w2_form_2023.pdf",
        "scan_status": "CLEAN",
        "file_content": b"Sample PDF content for W2",
        "uploaded_at": now - timedelta(days=5),
    }
    store["documents"][doc4_id] = doc4
    
    doc5_id = str(uuid.uuid4())
    doc5 = {
        "id": doc5_id,
        "application_id": app2_id,
        "document_type": "GOVERNMENT_ID",
        "file_name": "passport.png",
        "file_size": 234567,
        "mime_type": "image/png",
        "s3_key": f"documents/{app2_id}/{doc5_id}/passport.png",
        "scan_status": "CLEAN",
        "file_content": b"Sample PNG content for passport",
        "uploaded_at": now - timedelta(days=5),
    }
    store["documents"][doc5_id] = doc5
    
    doc6_id = str(uuid.uuid4())
    doc6 = {
        "id": doc6_id,
        "application_id": app2_id,
        "document_type": "BANK_STATEMENTS",
        "file_name": "chase_statement.pdf",
        "file_size": 278945,
        "mime_type": "application/pdf",
        "s3_key": f"documents/{app2_id}/{doc6_id}/chase_statement.pdf",
        "scan_status": "CLEAN",
        "file_content": b"Sample PDF content for Chase statement",
        "uploaded_at": now - timedelta(days=4),
    }
    store["documents"][doc6_id] = doc6
    
    # Create sample audit logs
    audit1_id = str(uuid.uuid4())
    store["audit_logs"][audit1_id] = {
        "id": audit1_id,
        "application_id": app1_id,
        "application_number": "APP-20240115-00001",
        "action": "CREATE",
        "entity_type": "Application",
        "entity_id": app1_id,
        "user_id": None,
        "user_email": None,
        "details": None,
        "ip_address": None,
        "created_at": now - timedelta(days=25),
    }
    
    audit2_id = str(uuid.uuid4())
    store["audit_logs"][audit2_id] = {
        "id": audit2_id,
        "application_id": app1_id,
        "application_number": "APP-20240115-00001",
        "action": "SUBMIT",
        "entity_type": "Application",
        "entity_id": app1_id,
        "user_id": None,
        "user_email": None,
        "details": None,
        "ip_address": None,
        "created_at": now - timedelta(days=20),
    }
    
    audit3_id = str(uuid.uuid4())
    store["audit_logs"][audit3_id] = {
        "id": audit3_id,
        "application_id": app1_id,
        "application_number": "APP-20240115-00001",
        "action": "APPROVE",
        "entity_type": "Application",
        "entity_id": app1_id,
        "user_id": None,
        "user_email": None,
        "details": "Strong income, low DTI ratio",
        "ip_address": None,
        "created_at": now - timedelta(days=15),
    }
    
    audit4_id = str(uuid.uuid4())
    store["audit_logs"][audit4_id] = {
        "id": audit4_id,
        "application_id": app2_id,
        "application_number": "APP-20240118-00001",
        "action": "CREATE",
        "entity_type": "Application",
        "entity_id": app2_id,
        "user_id": None,
        "user_email": None,
        "details": None,
        "ip_address": None,
        "created_at": now - timedelta(days=10),
    }
    
    audit5_id = str(uuid.uuid4())
    store["audit_logs"][audit5_id] = {
        "id": audit5_id,
        "application_id": app2_id,
        "application_number": "APP-20240118-00001",
        "action": "SUBMIT",
        "entity_type": "Application",
        "entity_id": app2_id,
        "user_id": None,
        "user_email": None,
        "details": None,
        "ip_address": None,
        "created_at": now - timedelta(days=3),
    }