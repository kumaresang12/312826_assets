import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    CustomerCreate, CustomerUpdate,
    LoanApplicationCreate, LoanApplicationUpdate, ApprovalDecision, RejectionDecision,
    DocumentCreate, DocumentVerification,
    EMIPayment
)


# Customer Functions
def create_customer(store: dict[str, Any], data: CustomerCreate) -> Optional[dict]:
    # Check email uniqueness
    for customer in store["customers"].values():
        if customer["email"].lower() == data.email.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["customers"][record_id] = record
    return record


def get_customers(store: dict[str, Any], search: str = None, status: str = None,
                  sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["customers"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("full_name", "").lower() or search_lower in i.get("email", "").lower()]
    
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


def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    return store["customers"].get(customer_id)


def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdate) -> Optional[dict]:
    record = store["customers"].get(customer_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_customer(store: dict[str, Any], customer_id: str):
    if customer_id not in store["customers"]:
        return False
    
    # Check for non-draft loan applications
    for app in store["loan_applications"].values():
        if app["customer_id"] == customer_id and app["status"] != "draft":
            return "has_applications"
    
    # Soft delete
    store["customers"][customer_id]["status"] = "inactive"
    store["customers"][customer_id]["updated_at"] = datetime.utcnow()
    return True


# Loan Application Functions
def _generate_application_number(store: dict[str, Any]) -> str:
    today = date.today()
    date_str = today.strftime("%Y%m%d")
    
    count = 1
    for app in store["loan_applications"].values():
        app_num = app.get("application_number", "")
        if app_num.startswith(f"LA-{date_str}"):
            count += 1
    
    return f"LA-{date_str}-{count:03d}"


def create_loan_application(store: dict[str, Any], data: LoanApplicationCreate):
    # Verify customer exists
    customer = store["customers"].get(data.customer_id)
    if not customer:
        return "customer_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "application_number": _generate_application_number(store),
        **data.model_dump(),
        "customer_name": customer["full_name"],
        "interest_rate": None,
        "status": "draft",
        "credit_score": None,
        "approved_amount": None,
        "rejection_reason": None,
        "reviewer_notes": None,
        "submitted_at": None,
        "reviewed_at": None,
        "disbursed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["loan_applications"][record_id] = record
    return record


def get_loan_applications(store: dict[str, Any], search: str = None, customer_id: str = None,
                          status: str = None, sort_by: str = "created_at", order: str = "desc",
                          page: int = 1, page_size: int = 20) -> dict:
    items = list(store["loan_applications"].values())
    
    # Update customer_name for each application
    for item in items:
        customer = store["customers"].get(item["customer_id"])
        if customer:
            item["customer_name"] = customer["full_name"]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("application_number", "").lower()]
    
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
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


def get_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    app = store["loan_applications"].get(application_id)
    if app:
        customer = store["customers"].get(app["customer_id"])
        if customer:
            app["customer_name"] = customer["full_name"]
    return app


def update_loan_application(store: dict[str, Any], application_id: str, data: LoanApplicationUpdate):
    record = store["loan_applications"].get(application_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return "not_draft"
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_loan_application(store: dict[str, Any], application_id: str):
    record = store["loan_applications"].get(application_id)
    if not record:
        return False
    
    if record["status"] != "draft":
        return "not_draft"
    
    # Delete associated documents
    docs_to_delete = [doc_id for doc_id, doc in store["documents"].items() if doc["application_id"] == application_id]
    for doc_id in docs_to_delete:
        del store["documents"][doc_id]
    
    del store["loan_applications"][application_id]
    return True


def submit_loan_application(store: dict[str, Any], application_id: str):
    record = store["loan_applications"].get(application_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return "not_draft"
    
    # Check for required documents
    docs = [d for d in store["documents"].values() if d["application_id"] == application_id]
    has_identity = any(d["document_type"] == "identity_proof" for d in docs)
    has_income = any(d["document_type"] == "income_proof" for d in docs)
    
    if not has_identity or not has_income:
        return "missing_documents"
    
    record["status"] = "submitted"
    record["submitted_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return record


def _generate_emi_schedule(store: dict[str, Any], application_id: str, principal: float, rate: float, tenure: int):
    monthly_rate = rate / 100 / 12
    
    if monthly_rate > 0:
        emi = (principal * monthly_rate * ((1 + monthly_rate) ** tenure)) / (((1 + monthly_rate) ** tenure) - 1)
    else:
        emi = principal / tenure
    
    outstanding = principal
    today = date.today()
    
    for i in range(1, tenure + 1):
        interest_amount = outstanding * monthly_rate
        principal_amount = emi - interest_amount
        outstanding -= principal_amount
        
        if outstanding < 0:
            outstanding = 0
        
        due_date = today + timedelta(days=30 * i)
        
        emi_record = {
            "id": str(uuid.uuid4()),
            "application_id": application_id,
            "installment_number": i,
            "due_date": due_date,
            "principal_amount": round(principal_amount, 2),
            "interest_amount": round(interest_amount, 2),
            "total_amount": round(emi, 2),
            "outstanding_balance": round(outstanding, 2),
            "status": "pending",
            "paid_at": None,
            "payment_reference": None,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
        }
        store["emi_schedules"][emi_record["id"]] = emi_record


def approve_loan_application(store: dict[str, Any], application_id: str, data: ApprovalDecision):
    record = store["loan_applications"].get(application_id)
    if not record:
        return None
    
    if record["status"] != "under_review":
        return "not_under_review"
    
    record["status"] = "approved"
    record["approved_amount"] = data.approved_amount
    record["interest_rate"] = data.interest_rate
    record["reviewer_notes"] = data.reviewer_notes
    record["reviewed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    # Generate EMI schedule
    _generate_emi_schedule(store, application_id, data.approved_amount, data.interest_rate, record["loan_tenure_months"])
    
    return record


def reject_loan_application(store: dict[str, Any], application_id: str, data: RejectionDecision):
    record = store["loan_applications"].get(application_id)
    if not record:
        return None
    
    if record["status"] != "under_review":
        return "not_under_review"
    
    record["status"] = "rejected"
    record["rejection_reason"] = data.rejection_reason
    record["reviewer_notes"] = data.reviewer_notes
    record["reviewed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return record


# Document Functions
def upload_document(store: dict[str, Any], data: DocumentCreate):
    app = store["loan_applications"].get(data.application_id)
    if not app:
        return "application_not_found"
    
    if app["status"] not in ["draft", "submitted"]:
        return "invalid_status"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "verification_notes": None,
        "verified_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["documents"][record_id] = record
    return record


def get_documents(store: dict[str, Any], application_id: str = None, document_type: str = None,
                  status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["documents"].values())
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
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
    return store["documents"].get(document_id)


def delete_document(store: dict[str, Any], document_id: str):
    record = store["documents"].get(document_id)
    if not record:
        return False
    
    if record["status"] != "pending":
        return "cannot_delete"
    
    app = store["loan_applications"].get(record["application_id"])
    if app and app["status"] != "draft":
        return "cannot_delete"
    
    del store["documents"][document_id]
    return True


def verify_document(store: dict[str, Any], document_id: str, data: DocumentVerification) -> Optional[dict]:
    record = store["documents"].get(document_id)
    if not record:
        return None
    
    record["status"] = data.status
    record["verification_notes"] = data.verification_notes
    record["verified_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return record


# EMI Schedule Functions
def get_emi_schedules(store: dict[str, Any], application_id: str = None, status: str = None,
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["emi_schedules"].values())
    today = date.today()
    
    # Update overdue status
    for item in items:
        if item["status"] == "pending":
            due = item.get("due_date")
            if due and due < today:
                item["status"] = "overdue"
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("installment_number", 0))
    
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


def get_emi_schedule(store: dict[str, Any], emi_id: str) -> Optional[dict]:
    record = store["emi_schedules"].get(emi_id)
    if record:
        today = date.today()
        if record["status"] == "pending" and record.get("due_date") and record["due_date"] < today:
            record["status"] = "overdue"
    return record


def mark_emi_paid(store: dict[str, Any], emi_id: str, data: EMIPayment):
    record = store["emi_schedules"].get(emi_id)
    if not record:
        return None
    
    if record["status"] == "paid":
        return "already_paid"
    
    record["status"] = "paid"
    record["paid_at"] = datetime.utcnow()
    record["payment_reference"] = data.payment_reference
    record["updated_at"] = datetime.utcnow()
    return record


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    applications = list(store["loan_applications"].values())
    customers = list(store["customers"].values())
    emi_schedules = list(store["emi_schedules"].values())
    
    total_applications = len(applications)
    pending_review = sum(1 for a in applications if a["status"] in ["submitted", "under_review"])
    
    now = datetime.utcnow()
    first_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    approved_this_month = sum(1 for a in applications 
                              if a["status"] in ["approved", "disbursed"] 
                              and a.get("reviewed_at") and a["reviewed_at"] >= first_of_month)
    
    rejected_this_month = sum(1 for a in applications 
                              if a["status"] == "rejected" 
                              and a.get("reviewed_at") and a["reviewed_at"] >= first_of_month)
    
    total_disbursed_amount = sum(a.get("approved_amount", 0) or 0 for a in applications if a["status"] == "disbursed")
    
    total_customers = len(customers)
    
    today = date.today()
    overdue_emis = sum(1 for e in emi_schedules 
                       if e["status"] in ["pending", "overdue"] 
                       and e.get("due_date") and e["due_date"] < today)
    
    return {
        "total_applications": total_applications,
        "pending_review": pending_review,
        "approved_this_month": approved_this_month,
        "rejected_this_month": rejected_this_month,
        "total_disbursed_amount": total_disbursed_amount,
        "total_customers": total_customers,
        "overdue_emis": overdue_emis,
    }


# Seed Data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store["customers"]:
        return
    
    # Create customers
    customer1_id = str(uuid.uuid4())
    customer2_id = str(uuid.uuid4())
    customer3_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    store["customers"][customer1_id] = {
        "id": customer1_id,
        "full_name": "Rajesh Kumar",
        "email": "rajesh.kumar@email.com",
        "phone": "9876543210",
        "date_of_birth": date(1985, 5, 15),
        "pan_number": "ABCPK1234A",
        "address": "123 MG Road, Sector 5",
        "city": "Mumbai",
        "state": "Maharashtra",
        "pincode": "400001",
        "employment_type": "salaried",
        "monthly_income": 85000.00,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    store["customers"][customer2_id] = {
        "id": customer2_id,
        "full_name": "Priya Sharma",
        "email": "priya.sharma@email.com",
        "phone": "9876543211",
        "date_of_birth": date(1990, 8, 22),
        "pan_number": "BCQPS5678B",
        "address": "456 Nehru Place",
        "city": "Delhi",
        "state": "Delhi",
        "pincode": "110019",
        "employment_type": "self_employed",
        "monthly_income": 120000.00,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    store["customers"][customer3_id] = {
        "id": customer3_id,
        "full_name": "Amit Patel",
        "email": "amit.patel@email.com",
        "phone": "9876543212",
        "date_of_birth": date(1982, 3, 10),
        "pan_number": "CDRAP9012C",
        "address": "789 SG Highway",
        "city": "Ahmedabad",
        "state": "Gujarat",
        "pincode": "380015",
        "employment_type": "business",
        "monthly_income": 200000.00,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create loan applications
    app1_id = str(uuid.uuid4())
    app2_id = str(uuid.uuid4())
    app3_id = str(uuid.uuid4())
    
    store["loan_applications"][app1_id] = {
        "id": app1_id,
        "application_number": "LA-20240115-001",
        "customer_id": customer1_id,
        "customer_name": "Rajesh Kumar",
        "loan_amount": 500000.00,
        "loan_tenure_months": 36,
        "interest_rate": 12.5,
        "purpose": "personal",
        "employer_name": "TechCorp India Pvt Ltd",
        "employment_tenure_months": 48,
        "bank_account_number": "1234567890",
        "bank_ifsc": "HDFC0001234",
        "status": "under_review",
        "credit_score": 750,
        "approved_amount": None,
        "rejection_reason": None,
        "reviewer_notes": None,
        "submitted_at": now - timedelta(days=5),
        "reviewed_at": None,
        "disbursed_at": None,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=5),
    }
    
    store["loan_applications"][app2_id] = {
        "id": app2_id,
        "application_number": "LA-20240115-002",
        "customer_id": customer2_id,
        "customer_name": "Priya Sharma",
        "loan_amount": 300000.00,
        "loan_tenure_months": 24,
        "interest_rate": 11.0,
        "purpose": "medical",
        "employer_name": "Self Employed - Consultant",
        "employment_tenure_months": 60,
        "bank_account_number": "9876543210",
        "bank_ifsc": "ICIC0002345",
        "status": "approved",
        "credit_score": 780,
        "approved_amount": 300000.00,
        "rejection_reason": None,
        "reviewer_notes": "Good credit history, approved as requested",
        "submitted_at": now - timedelta(days=15),
        "reviewed_at": now - timedelta(days=10),
        "disbursed_at": None,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=10),
    }
    
    store["loan_applications"][app3_id] = {
        "id": app3_id,
        "application_number": "LA-20240115-003",
        "customer_id": customer3_id,
        "customer_name": "Amit Patel",
        "loan_amount": 1000000.00,
        "loan_tenure_months": 60,
        "interest_rate": None,
        "purpose": "home_improvement",
        "employer_name": "Patel Enterprises",
        "employment_tenure_months": 120,
        "bank_account_number": "5678901234",
        "bank_ifsc": "SBIN0003456",
        "status": "draft",
        "credit_score": None,
        "approved_amount": None,
        "rejection_reason": None,
        "reviewer_notes": None,
        "submitted_at": None,
        "reviewed_at": None,
        "disbursed_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    
    # Create documents for app1
    doc1_id = str(uuid.uuid4())
    doc2_id = str(uuid.uuid4())
    
    store["documents"][doc1_id] = {
        "id": doc1_id,
        "application_id": app1_id,
        "document_type": "identity_proof",
        "file_name": "aadhar_card.pdf",
        "file_size_bytes": 256000,
        "mime_type": "application/pdf",
        "storage_path": "/uploads/aadhar_card.pdf",
        "status": "verified",
        "verification_notes": "Document verified",
        "verified_at": now - timedelta(days=3),
        "created_at": now - timedelta(days=8),
        "updated_at": now - timedelta(days=3),
    }
    
    store["documents"][doc2_id] = {
        "id": doc2_id,
        "application_id": app1_id,
        "document_type": "income_proof",
        "file_name": "salary_slip.pdf",
        "file_size_bytes": 128000,
        "mime_type": "application/pdf",
        "storage_path": "/uploads/salary_slip.pdf",
        "status": "verified",
        "verification_notes": "Income verified",
        "verified_at": now - timedelta(days=3),
        "created_at": now - timedelta(days=8),
        "updated_at": now - timedelta(days=3),
    }
    
    # Create EMI schedules for app2 (approved loan)
    _generate_emi_schedule(store, app2_id, 300000.00, 11.0, 24)