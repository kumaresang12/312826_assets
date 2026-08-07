import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
import random

from src.schemas import (
    VendorCreate,
    VendorUpdate,
    DocumentCreate,
    DocumentUpdate,
    ApprovalDecision,
)

VENDORS_COLLECTION = "vendors"
DOCUMENTS_COLLECTION = "documents"
APPROVALS_COLLECTION = "approvals"

_vendor_counter: dict[str, int] = {}


def _generate_vendor_id(store: dict[str, Any]) -> str:
    """Generate vendor_id as VND-YYYYMMDD-NNN."""
    today = datetime.utcnow().strftime("%Y%m%d")
    if today not in _vendor_counter:
        existing_today = sum(
            1
            for v in store[VENDORS_COLLECTION].values()
            if v.get("vendor_id", "").startswith(f"VND-{today}")
        )
        _vendor_counter[today] = existing_today
    _vendor_counter[today] += 1
    return f"VND-{today}-{_vendor_counter[today]:03d}"


def _calculate_risk_score() -> int:
    """Calculate a risk score for a vendor."""
    return random.randint(10, 90)


def _get_risk_tier(risk_score: int) -> str:
    """Derive risk tier from risk score."""
    if risk_score <= 25:
        return "LOW"
    elif risk_score <= 50:
        return "MEDIUM"
    elif risk_score <= 75:
        return "HIGH"
    else:
        return "CRITICAL"


def _calculate_due_date(risk_tier: str) -> datetime:
    """Calculate approval due date based on risk tier."""
    now = datetime.utcnow()
    if risk_tier in ("LOW", "MEDIUM"):
        return now + timedelta(days=2)
    else:
        return now + timedelta(days=1)


def _check_tax_id_exists(store: dict[str, Any], tax_id: str, exclude_id: Optional[str] = None) -> bool:
    """Check if tax_id already exists in the store."""
    for vendor_id, vendor in store[VENDORS_COLLECTION].items():
        if vendor.get("tax_id") == tax_id and vendor_id != exclude_id:
            return True
    return False


# Vendor Functions
def create_vendor(store: dict[str, Any], data: VendorCreate) -> dict:
    if _check_tax_id_exists(store, data.tax_id):
        return {"error": "Tax ID already exists"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    vendor_id = _generate_vendor_id(store)

    record = {
        "id": record_id,
        "vendor_id": vendor_id,
        **data.model_dump(),
        "status": "DRAFT",
        "risk_score": None,
        "risk_tier": None,
        "created_at": now,
        "updated_at": now,
    }
    store[VENDORS_COLLECTION][record_id] = record
    return record


def list_vendors(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    risk_tier: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[VENDORS_COLLECTION].values())

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in str(i.get("company_name", "")).lower()
            or search_lower in str(i.get("tax_id", "")).lower()
        ]

    if status:
        items = [i for i in items if i.get("status") == status]

    if risk_tier:
        items = [i for i in items if i.get("risk_tier") == risk_tier]

    reverse = order == "desc"

    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(sort_by, str) else 0
        return val

    items.sort(key=sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_vendor(store: dict[str, Any], vendor_id: str) -> Optional[dict]:
    return store[VENDORS_COLLECTION].get(vendor_id)


def update_vendor(store: dict[str, Any], vendor_id: str, data: VendorUpdate) -> Optional[dict]:
    record = store[VENDORS_COLLECTION].get(vendor_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field not in ("tax_id", "vendor_id"):
            record[field] = value

    record["updated_at"] = datetime.utcnow()
    return record


def delete_vendor(store: dict[str, Any], vendor_id: str) -> bool:
    if vendor_id not in store[VENDORS_COLLECTION]:
        return False

    del store[VENDORS_COLLECTION][vendor_id]

    docs_to_delete = [
        doc_id
        for doc_id, doc in store[DOCUMENTS_COLLECTION].items()
        if doc.get("vendor_id") == vendor_id
    ]
    for doc_id in docs_to_delete:
        del store[DOCUMENTS_COLLECTION][doc_id]

    approvals_to_delete = [
        appr_id
        for appr_id, appr in store[APPROVALS_COLLECTION].items()
        if appr.get("vendor_id") == vendor_id
    ]
    for appr_id in approvals_to_delete:
        del store[APPROVALS_COLLECTION][appr_id]

    return True


def submit_vendor(store: dict[str, Any], vendor_id: str) -> dict:
    vendor = store[VENDORS_COLLECTION].get(vendor_id)
    if not vendor:
        return {"error": "Vendor not found", "status_code": 404}

    if vendor.get("status") != "DRAFT":
        return {"error": "Vendor can only be submitted from DRAFT status"}

    vendor_docs = [
        doc
        for doc in store[DOCUMENTS_COLLECTION].values()
        if doc.get("vendor_id") == vendor_id
    ]
    if not vendor_docs:
        return {"error": "Vendor must have at least one document to submit"}

    risk_score = _calculate_risk_score()
    risk_tier = _get_risk_tier(risk_score)
    due_date = _calculate_due_date(risk_tier)

    vendor["status"] = "SUBMITTED"
    vendor["risk_score"] = risk_score
    vendor["risk_tier"] = risk_tier
    vendor["updated_at"] = datetime.utcnow()

    approval_id = str(uuid.uuid4())
    now = datetime.utcnow()
    approval = {
        "id": approval_id,
        "vendor_id": vendor_id,
        "vendor_name": vendor.get("company_name"),
        "status": "PENDING",
        "risk_score": risk_score,
        "risk_tier": risk_tier,
        "assigned_to": None,
        "due_date": due_date,
        "decision_comments": None,
        "decided_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[APPROVALS_COLLECTION][approval_id] = approval

    return vendor


# Document Functions
def create_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    vendor = store[VENDORS_COLLECTION].get(data.vendor_id)
    if not vendor:
        return {"error": "Vendor not found", "status_code": 404}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "PENDING",
        "created_at": now,
        "updated_at": now,
    }
    store[DOCUMENTS_COLLECTION][record_id] = record
    return record


def list_documents(
    store: dict[str, Any],
    vendor_id: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[DOCUMENTS_COLLECTION].values())
    today = date.today()

    for item in items:
        expiry = item.get("expiry_date")
        if expiry and item.get("status") not in ("REJECTED",):
            if isinstance(expiry, date) and expiry < today:
                item["status"] = "EXPIRED"

    if vendor_id:
        items = [i for i in items if i.get("vendor_id") == vendor_id]

    if category:
        items = [i for i in items if i.get("category") == category]

    if status:
        items = [i for i in items if i.get("status") == status]

    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    doc = store[DOCUMENTS_COLLECTION].get(document_id)
    if doc:
        expiry = doc.get("expiry_date")
        if expiry and doc.get("status") not in ("REJECTED",):
            if isinstance(expiry, date) and expiry < date.today():
                doc["status"] = "EXPIRED"
    return doc


def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    record = store[DOCUMENTS_COLLECTION].get(document_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field != "file_url":
            record[field] = value

    record["updated_at"] = datetime.utcnow()
    return record


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[DOCUMENTS_COLLECTION]:
        return False
    del store[DOCUMENTS_COLLECTION][document_id]
    return True


# Approval Functions
def list_approvals(
    store: dict[str, Any],
    status: Optional[str] = None,
    assigned_to: Optional[str] = None,
    risk_tier: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[APPROVALS_COLLECTION].values())

    if status:
        items = [i for i in items if i.get("status") == status]

    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]

    if risk_tier:
        items = [i for i in items if i.get("risk_tier") == risk_tier]

    reverse = order == "desc"

    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return datetime.min if sort_by in ("created_at", "due_date") else 0
        return val

    items.sort(key=sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_approval(store: dict[str, Any], approval_id: str) -> Optional[dict]:
    approval = store[APPROVALS_COLLECTION].get(approval_id)
    if approval:
        vendor = store[VENDORS_COLLECTION].get(approval.get("vendor_id"))
        if vendor:
            approval["vendor_name"] = vendor.get("company_name")
    return approval


def decide_approval(store: dict[str, Any], approval_id: str, data: ApprovalDecision) -> dict:
    approval = store[APPROVALS_COLLECTION].get(approval_id)
    if not approval:
        return {"error": "Approval not found", "status_code": 404}

    if approval.get("status") not in ("PENDING", "ESCALATED"):
        return {"error": "Approval decision can only be made on PENDING or ESCALATED approvals"}

    now = datetime.utcnow()
    approval["status"] = data.decision
    approval["decision_comments"] = data.comments
    approval["decided_at"] = now
    approval["updated_at"] = now

    vendor_id = approval.get("vendor_id")
    vendor = store[VENDORS_COLLECTION].get(vendor_id)
    if vendor:
        if data.decision == "APPROVED":
            vendor["status"] = "APPROVED"
        elif data.decision == "REJECTED":
            vendor["status"] = "REJECTED"
        elif data.decision == "ESCALATED":
            vendor["status"] = "UNDER_REVIEW"
        vendor["updated_at"] = now

    return approval


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    vendors = list(store[VENDORS_COLLECTION].values())
    documents = list(store[DOCUMENTS_COLLECTION].values())
    approvals = list(store[APPROVALS_COLLECTION].values())

    total_vendors = len(vendors)
    vendors_pending_review = sum(1 for v in vendors if v.get("status") in ("SUBMITTED", "UNDER_REVIEW"))
    vendors_approved = sum(1 for v in vendors if v.get("status") == "APPROVED")
    vendors_rejected = sum(1 for v in vendors if v.get("status") == "REJECTED")

    documents_pending = sum(1 for d in documents if d.get("status") == "PENDING")

    today = date.today()
    thirty_days = today + timedelta(days=30)
    documents_expiring_soon = 0
    for d in documents:
        expiry = d.get("expiry_date")
        if expiry and isinstance(expiry, date):
            if today <= expiry <= thirty_days:
                documents_expiring_soon += 1

    approvals_pending = sum(1 for a in approvals if a.get("status") == "PENDING")

    completed_approvals = [a for a in approvals if a.get("decided_at") and a.get("created_at")]
    if completed_approvals:
        total_hours = 0
        for a in completed_approvals:
            created = a.get("created_at")
            decided = a.get("decided_at")
            if isinstance(created, datetime) and isinstance(decided, datetime):
                delta = decided - created
                total_hours += delta.total_seconds() / 3600
        avg_approval_time_hours = total_hours / len(completed_approvals)
    else:
        avg_approval_time_hours = 0.0

    return {
        "total_vendors": total_vendors,
        "vendors_pending_review": vendors_pending_review,
        "vendors_approved": vendors_approved,
        "vendors_rejected": vendors_rejected,
        "documents_pending": documents_pending,
        "documents_expiring_soon": documents_expiring_soon,
        "approvals_pending": approvals_pending,
        "avg_approval_time_hours": round(avg_approval_time_hours, 2),
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store

    store = get_store()

    if store[VENDORS_COLLECTION]:
        return

    vendors_data = [
        {
            "company_name": "Acme Manufacturing Inc.",
            "tax_id": "12-3456789",
            "address_line_1": "123 Industrial Blvd",
            "city": "Chicago",
            "state": "IL",
            "zip_code": "60601",
            "country": "USA",
            "contact_name": "John Smith",
            "contact_email": "john.smith@acmemfg.com",
            "contact_phone": "312-555-0101",
            "business_type": "CORPORATION",
            "industry": "Manufacturing",
            "bank_name": "First National Bank",
            "payment_terms": "NET_30",
        },
        {
            "company_name": "Tech Solutions LLC",
            "tax_id": "98-7654321",
            "address_line_1": "456 Tech Park Drive",
            "city": "Austin",
            "state": "TX",
            "zip_code": "78701",
            "country": "USA",
            "contact_name": "Sarah Johnson",
            "contact_email": "sarah@techsolutions.com",
            "contact_phone": "512-555-0202",
            "business_type": "LLC",
            "industry": "Technology",
            "bank_name": "Silicon Valley Bank",
            "payment_terms": "NET_45",
        },
        {
            "company_name": "Green Earth Supplies",
            "tax_id": "45-6789012",
            "address_line_1": "789 Eco Way",
            "city": "Portland",
            "state": "OR",
            "zip_code": "97201",
            "country": "USA",
            "contact_name": "Michael Green",
            "contact_email": "mgreen@greenearth.com",
            "contact_phone": "503-555-0303",
            "business_type": "PARTNERSHIP",
            "industry": "Environmental Services",
            "payment_terms": "NET_30",
        },
        {
            "company_name": "Quality Consulting Group",
            "tax_id": "67-8901234",
            "address_line_1": "321 Business Center",
            "city": "New York",
            "state": "NY",
            "zip_code": "10001",
            "country": "USA",
            "contact_name": "Emily Davis",
            "contact_email": "emily@qualityconsulting.com",
            "contact_phone": "212-555-0404",
            "business_type": "CORPORATION",
            "industry": "Consulting",
            "bank_name": "Chase Bank",
            "payment_terms": "NET_60",
        },
    ]

    vendor_ids = []
    for vendor_data in vendors_data:
        vendor_create = VendorCreate(**vendor_data)
        vendor = create_vendor(store, vendor_create)
        vendor_ids.append(vendor["id"])

    documents_data = [
        {
            "vendor_id": vendor_ids[0],
            "category": "TAX",
            "document_type": "W-9",
            "file_name": "acme_w9.pdf",
            "file_url": "/uploads/acme_w9.pdf",
            "file_size_bytes": 125000,
            "expiry_date": date.today() + timedelta(days=365),
        },
        {
            "vendor_id": vendor_ids[0],
            "category": "INSURANCE",
            "document_type": "COI",
            "file_name": "acme_insurance.pdf",
            "file_url": "/uploads/acme_insurance.pdf",
            "file_size_bytes": 250000,
            "expiry_date": date.today() + timedelta(days=90),
        },
        {
            "vendor_id": vendor_ids[1],
            "category": "TAX",
            "document_type": "W-9",
            "file_name": "techsolutions_w9.pdf",
            "file_url": "/uploads/techsolutions_w9.pdf",
            "file_size_bytes": 118000,
            "expiry_date": date.today() + timedelta(days=365),
        },
        {
            "vendor_id": vendor_ids[1],
            "category": "BANK",
            "document_type": "Voided Check",
            "file_name": "techsolutions_check.pdf",
            "file_url": "/uploads/techsolutions_check.pdf",
            "file_size_bytes": 45000,
        },
        {
            "vendor_id": vendor_ids[2],
            "category": "CERTIFICATION",
            "document_type": "ISO 14001",
            "file_name": "greenearth_iso.pdf",
            "file_url": "/uploads/greenearth_iso.pdf",
            "file_size_bytes": 350000,
            "expiry_date": date.today() + timedelta(days=180),
        },
    ]

    for doc_data in documents_data:
        doc_create = DocumentCreate(**doc_data)
        create_document(store, doc_create)

    submit_vendor(store, vendor_ids[0])
    submit_vendor(store, vendor_ids[1])