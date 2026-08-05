import uuid
import hashlib
import base64
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    VendorCreate, VendorUpdate,
    DocumentCreate, DocumentUpdate,
    ApprovalDecision,
)

VENDORS_COLLECTION = "vendors"
DOCUMENTS_COLLECTION = "documents"
APPROVALS_COLLECTION = "approvals"
AUDIT_LOGS_COLLECTION = "audit_logs"

# Document requirements by risk tier
REQUIRED_DOCS = {
    "HIGH": ["W9_TAX_FORM", "BUSINESS_LICENSE", "INSURANCE_CERTIFICATE", "BANK_VERIFICATION", "COMPLIANCE_CERTIFICATE"],
    "MEDIUM": ["W9_TAX_FORM", "BUSINESS_LICENSE", "INSURANCE_CERTIFICATE"],
    "LOW": ["W9_TAX_FORM", "BUSINESS_LICENSE"],
}

# Vendor sequence counter
_vendor_sequence: dict[str, int] = {}


def _encrypt_value(value: str) -> str:
    """Simple base64 encoding to simulate encryption."""
    if not value:
        return value
    return base64.b64encode(value.encode()).decode()


def _decrypt_value(value: str) -> str:
    """Simple base64 decoding to simulate decryption."""
    if not value:
        return value
    try:
        return base64.b64decode(value.encode()).decode()
    except Exception:
        return value


def _mask_tax_id(tax_id: str) -> str:
    """Mask tax ID showing only last 4 digits."""
    if not tax_id:
        return ""
    decrypted = _decrypt_value(tax_id)
    if len(decrypted) <= 4:
        return "***-**-" + decrypted
    return "***-**-" + decrypted[-4:]


def _mask_bank_account(account: str) -> str:
    """Mask bank account showing only last 4 digits."""
    if not account:
        return None
    decrypted = _decrypt_value(account)
    if len(decrypted) <= 4:
        return "****" + decrypted
    return "****" + decrypted[-4:]


def _generate_vendor_id() -> str:
    """Generate vendor ID in format V-YYYYMM-SEQUENCE-CHECK."""
    now = datetime.utcnow()
    year_month = now.strftime("%Y%m")
    key = year_month
    if key not in _vendor_sequence:
        _vendor_sequence[key] = 0
    _vendor_sequence[key] += 1
    seq = _vendor_sequence[key]
    check_char = chr(65 + (seq % 26))
    return f"V-{year_month}-{seq:04d}-{check_char}"


def _compute_integrity_hash(entity_type: str, entity_id: str, action: str, actor_name: str, timestamp: str, changes: Any) -> str:
    """Compute SHA-256 hash for audit log integrity."""
    data = f"{entity_type}{entity_id}{action}{actor_name}{timestamp}{str(changes)}"
    return hashlib.sha256(data.encode()).hexdigest()


def _calculate_document_completion(store: dict[str, Any], vendor_id: str, risk_tier: str) -> int:
    """Calculate document completion percentage based on risk tier requirements."""
    required = REQUIRED_DOCS.get(risk_tier, REQUIRED_DOCS["MEDIUM"])
    documents = store[DOCUMENTS_COLLECTION]
    vendor_docs = [d for d in documents.values() if d.get("vendor_id") == vendor_id]
    uploaded_types = {d.get("document_type") for d in vendor_docs}
    completed = sum(1 for req in required if req in uploaded_types)
    return int((completed / len(required)) * 100) if required else 100


def _add_business_days(start_date: date, days: int) -> date:
    """Add business days to a date."""
    current = start_date
    added = 0
    while added < days:
        current += timedelta(days=1)
        if current.weekday() < 5:
            added += 1
    return current


def _is_overdue(due_date_str: str, status: str) -> bool:
    """Check if an approval is overdue."""
    if status != "PENDING":
        return False
    try:
        due_date = datetime.strptime(due_date_str, "%Y-%m-%d").date()
        return due_date < date.today()
    except Exception:
        return False


def _fuzzy_match(s1: str, s2: str) -> float:
    """Simple fuzzy match ratio (Jaccard similarity on character trigrams)."""
    if not s1 or not s2:
        return 0.0
    s1_lower = s1.lower()
    s2_lower = s2.lower()
    if s1_lower == s2_lower:
        return 1.0
    trigrams1 = {s1_lower[i:i+3] for i in range(len(s1_lower) - 2)} if len(s1_lower) >= 3 else {s1_lower}
    trigrams2 = {s2_lower[i:i+3] for i in range(len(s2_lower) - 2)} if len(s2_lower) >= 3 else {s2_lower}
    intersection = len(trigrams1 & trigrams2)
    union = len(trigrams1 | trigrams2)
    return intersection / union if union > 0 else 0.0


def create_audit_log(store: dict[str, Any], entity_type: str, entity_id: str, action: str,
                     actor_name: str = "System", actor_role: str = "System",
                     changes: Optional[dict] = None, ip_address: Optional[str] = None) -> dict:
    """Create an audit log entry."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    timestamp_str = now.isoformat() + "Z"
    integrity_hash = _compute_integrity_hash(entity_type, entity_id, action, actor_name, timestamp_str, changes)
    
    record = {
        "id": record_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "action": action,
        "actor_name": actor_name,
        "actor_role": actor_role,
        "changes": changes,
        "ip_address": ip_address,
        "integrity_hash": integrity_hash,
        "created_at": now,
    }
    store[AUDIT_LOGS_COLLECTION][record_id] = record
    return record


def _prepare_vendor_response(store: dict[str, Any], vendor: dict) -> dict:
    """Prepare vendor response with masked fields and computed values."""
    return {
        **vendor,
        "tax_id_masked": _mask_tax_id(vendor.get("tax_id", "")),
        "bank_account_masked": _mask_bank_account(vendor.get("bank_account_number")),
        "document_completion_percent": _calculate_document_completion(
            store, vendor["id"], vendor.get("risk_tier", "MEDIUM")
        ),
    }


# Vendor Functions
def create_vendor(store: dict[str, Any], data: VendorCreate) -> dict:
    """Create a new vendor."""
    vendors = store[VENDORS_COLLECTION]
    
    # Check for duplicate tax_id
    encrypted_tax_id = _encrypt_value(data.tax_id)
    for v in vendors.values():
        if v.get("tax_id") == encrypted_tax_id:
            return {"error": "Duplicate tax_id: A vendor with this tax ID already exists"}
    
    # Check for fuzzy match on legal_name + state
    for v in vendors.values():
        similarity = _fuzzy_match(data.legal_name, v.get("legal_name", ""))
        if similarity > 0.8 and data.state and data.state == v.get("state"):
            return {"error": f"Potential duplicate: Similar vendor '{v.get('legal_name')}' exists in the same state"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    vendor_id = _generate_vendor_id()
    
    record = {
        "id": record_id,
        "vendor_id": vendor_id,
        "legal_name": data.legal_name,
        "dba_name": data.dba_name,
        "tax_id": encrypted_tax_id,
        "business_type": data.business_type,
        "business_registration_number": data.business_registration_number,
        "country": data.country,
        "state": data.state,
        "city": data.city,
        "address_line_1": data.address_line_1,
        "address_line_2": data.address_line_2,
        "postal_code": data.postal_code,
        "primary_contact_name": data.primary_contact_name,
        "primary_contact_email": data.primary_contact_email,
        "primary_contact_phone": data.primary_contact_phone,
        "bank_name": data.bank_name,
        "bank_account_number": _encrypt_value(data.bank_account_number) if data.bank_account_number else None,
        "bank_routing_number": _encrypt_value(data.bank_routing_number) if data.bank_routing_number else None,
        "risk_tier": data.risk_tier,
        "status": "DRAFT",
        "payment_terms": data.payment_terms,
        "verification_score": None,
        "created_by": "System",
        "created_at": now,
        "updated_at": now,
    }
    
    vendors[record_id] = record
    create_audit_log(store, "VENDOR", record_id, "CREATE", changes={"vendor_id": vendor_id})
    
    return _prepare_vendor_response(store, record)


def list_vendors(store: dict[str, Any], search: str = None, status: str = None,
                 risk_tier: str = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    """List vendors with filtering and pagination."""
    items = list(store[VENDORS_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("legal_name", "").lower() 
                 or search_lower in i.get("vendor_id", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if risk_tier:
        items = [i for i in items if i.get("risk_tier") == risk_tier]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    response_items = [_prepare_vendor_response(store, v) for v in paginated]
    
    return {
        "items": response_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0,
    }


def get_vendor(store: dict[str, Any], vendor_id: str) -> Optional[dict]:
    """Get vendor by ID."""
    vendor = store[VENDORS_COLLECTION].get(vendor_id)
    if not vendor:
        for v in store[VENDORS_COLLECTION].values():
            if v.get("vendor_id") == vendor_id:
                vendor = v
                break
    if vendor:
        return _prepare_vendor_response(store, vendor)
    return None


def update_vendor(store: dict[str, Any], vendor_id: str, data: VendorUpdate) -> Optional[dict]:
    """Update vendor information."""
    vendor = store[VENDORS_COLLECTION].get(vendor_id)
    if not vendor:
        return None
    
    if vendor.get("status") not in ("DRAFT", "PENDING_REVIEW", "REJECTED"):
        return {"error": "Cannot update vendor in current status"}
    
    changes = {}
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if field in ("bank_account_number", "bank_routing_number") and value:
            value = _encrypt_value(value)
        old_value = vendor.get(field)
        if old_value != value:
            changes[field] = {"old": old_value, "new": value}
        vendor[field] = value
    
    vendor["updated_at"] = datetime.utcnow()
    
    if changes:
        create_audit_log(store, "VENDOR", vendor_id, "UPDATE", changes=changes)
    
    return _prepare_vendor_response(store, vendor)


def delete_vendor(store: dict[str, Any], vendor_id: str) -> Optional[dict]:
    """Delete a vendor (only DRAFT status)."""
    vendor = store[VENDORS_COLLECTION].get(vendor_id)
    if not vendor:
        return None
    
    if vendor.get("status") != "DRAFT":
        return {"error": "Can only delete vendors in DRAFT status"}
    
    # Cascade delete documents
    docs_to_delete = [d_id for d_id, d in store[DOCUMENTS_COLLECTION].items() 
                      if d.get("vendor_id") == vendor_id]
    for doc_id in docs_to_delete:
        del store[DOCUMENTS_COLLECTION][doc_id]
    
    # Cascade delete approvals
    approvals_to_delete = [a_id for a_id, a in store[APPROVALS_COLLECTION].items() 
                           if a.get("vendor_id") == vendor_id]
    for approval_id in approvals_to_delete:
        del store[APPROVALS_COLLECTION][approval_id]
    
    del store[VENDORS_COLLECTION][vendor_id]
    create_audit_log(store, "VENDOR", vendor_id, "DELETE")
    
    return {"success": True}


def submit_vendor_for_review(store: dict[str, Any], vendor_id: str) -> Optional[dict]:
    """Submit vendor for review."""
    vendor = store[VENDORS_COLLECTION].get(vendor_id)
    if not vendor:
        return None
    
    if vendor.get("status") != "DRAFT":
        return {"error": "Can only submit vendors in DRAFT status"}
    
    # Validate required documents
    risk_tier = vendor.get("risk_tier", "MEDIUM")
    required_docs = REQUIRED_DOCS.get(risk_tier, REQUIRED_DOCS["MEDIUM"])
    vendor_docs = [d for d in store[DOCUMENTS_COLLECTION].values() if d.get("vendor_id") == vendor_id]
    uploaded_types = {d.get("document_type") for d in vendor_docs}
    
    missing_docs = [doc for doc in required_docs if doc not in uploaded_types]
    if missing_docs:
        return {"error": f"Missing required documents: {', '.join(missing_docs)}"}
    
    vendor["status"] = "PENDING_REVIEW"
    vendor["updated_at"] = datetime.utcnow()
    
    # Create approval tasks
    today = date.today()
    due_date = _add_business_days(today, 2)
    
    # VP_PROCUREMENT approval required for all
    vp_approval_id = str(uuid.uuid4())
    now = datetime.utcnow()
    store[APPROVALS_COLLECTION][vp_approval_id] = {
        "id": vp_approval_id,
        "vendor_id": vendor_id,
        "approval_stage": "VP_PROCUREMENT",
        "status": "PENDING",
        "approver_name": None,
        "comments": None,
        "electronic_signature": None,
        "decided_at": None,
        "due_date": due_date.strftime("%Y-%m-%d"),
        "created_at": now,
        "updated_at": now,
    }
    
    # COMPLIANCE_OFFICER required for HIGH risk
    if risk_tier == "HIGH":
        co_approval_id = str(uuid.uuid4())
        store[APPROVALS_COLLECTION][co_approval_id] = {
            "id": co_approval_id,
            "vendor_id": vendor_id,
            "approval_stage": "COMPLIANCE_OFFICER",
            "status": "PENDING",
            "approver_name": None,
            "comments": None,
            "electronic_signature": None,
            "decided_at": None,
            "due_date": due_date.strftime("%Y-%m-%d"),
            "created_at": now,
            "updated_at": now,
        }
    
    create_audit_log(store, "VENDOR", vendor_id, "SUBMIT")
    
    return _prepare_vendor_response(store, vendor)


# Document Functions
def upload_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    """Upload a new document."""
    vendor = store[VENDORS_COLLECTION].get(data.vendor_id)
    if not vendor:
        return {"error": "Vendor not found"}
    
    if vendor.get("status") not in ("DRAFT", "PENDING_REVIEW"):
        return {"error": "Cannot upload documents for vendor in current status"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    storage_path = f"/documents/{data.vendor_id}/{record_id}/{data.file_name}"
    
    record = {
        "id": record_id,
        "vendor_id": data.vendor_id,
        "document_type": data.document_type,
        "file_name": data.file_name,
        "file_size": data.file_size,
        "mime_type": data.mime_type,
        "storage_path": storage_path,
        "status": "PENDING",
        "notes": data.notes,
        "rejection_reason": None,
        "virus_scan_status": "CLEAN",
        "uploaded_by": "System",
        "created_at": now,
        "updated_at": now,
    }
    
    store[DOCUMENTS_COLLECTION][record_id] = record
    create_audit_log(store, "DOCUMENT", record_id, "CREATE", 
                     changes={"vendor_id": data.vendor_id, "document_type": data.document_type})
    
    return record


def list_documents(store: dict[str, Any], vendor_id: str = None, document_type: str = None,
                   status: str = None, page: int = 1, page_size: int = 20) -> dict:
    """List documents with filtering."""
    items = list(store[DOCUMENTS_COLLECTION].values())
    
    if vendor_id:
        items = [i for i in items if i.get("vendor_id") == vendor_id]
    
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
        "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0,
    }


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    """Get document by ID."""
    return store[DOCUMENTS_COLLECTION].get(document_id)


def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    """Update document status or metadata."""
    document = store[DOCUMENTS_COLLECTION].get(document_id)
    if not document:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if update_data.get("status") == "REJECTED" and not update_data.get("rejection_reason"):
        return {"error": "rejection_reason is required when rejecting a document"}
    
    changes = {}
    for field, value in update_data.items():
        old_value = document.get(field)
        if old_value != value:
            changes[field] = {"old": old_value, "new": value}
        document[field] = value
    
    document["updated_at"] = datetime.utcnow()
    
    if changes:
        create_audit_log(store, "DOCUMENT", document_id, "UPDATE", changes=changes)
    
    return document


def delete_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    """Delete a document."""
    document = store[DOCUMENTS_COLLECTION].get(document_id)
    if not document:
        return None
    
    vendor = store[VENDORS_COLLECTION].get(document.get("vendor_id"))
    if vendor and vendor.get("status") not in ("DRAFT", "PENDING_REVIEW"):
        return {"error": "Cannot delete document for vendor in current status"}
    
    del store[DOCUMENTS_COLLECTION][document_id]
    create_audit_log(store, "DOCUMENT", document_id, "DELETE")
    
    return {"success": True}


# Approval Functions
def list_approvals(store: dict[str, Any], vendor_id: str = None, status: str = None,
                   approval_stage: str = None, page: int = 1, page_size: int = 20) -> dict:
    """List approvals with filtering."""
    items = list(store[APPROVALS_COLLECTION].values())
    
    if vendor_id:
        items = [i for i in items if i.get("vendor_id") == vendor_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if approval_stage:
        items = [i for i in items if i.get("approval_stage") == approval_stage]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    response_items = []
    for approval in paginated:
        vendor = store[VENDORS_COLLECTION].get(approval.get("vendor_id"), {})
        response_items.append({
            **approval,
            "vendor_name": vendor.get("legal_name", "Unknown"),
            "is_overdue": _is_overdue(approval.get("due_date", ""), approval.get("status", "")),
        })
    
    return {
        "items": response_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0,
    }


def get_approval(store: dict[str, Any], approval_id: str) -> Optional[dict]:
    """Get approval by ID."""
    approval = store[APPROVALS_COLLECTION].get(approval_id)
    if not approval:
        return None
    
    vendor = store[VENDORS_COLLECTION].get(approval.get("vendor_id"), {})
    return {
        **approval,
        "vendor_name": vendor.get("legal_name", "Unknown"),
        "is_overdue": _is_overdue(approval.get("due_date", ""), approval.get("status", "")),
    }


def decide_approval(store: dict[str, Any], approval_id: str, data: ApprovalDecision) -> Optional[dict]:
    """Approve or reject a vendor application."""
    approval = store[APPROVALS_COLLECTION].get(approval_id)
    if not approval:
        return None
    
    if approval.get("status") != "PENDING":
        return {"error": "Approval has already been decided"}
    
    vendor = store[VENDORS_COLLECTION].get(approval.get("vendor_id"))
    if not vendor:
        return {"error": "Associated vendor not found"}
    
    # Segregation of duties check
    if vendor.get("created_by") == data.approver_name:
        return {"error": "Segregation of duties: Approver cannot be the vendor creator"}
    
    now = datetime.utcnow()
    approval["status"] = data.decision
    approval["approver_name"] = data.approver_name
    approval["comments"] = data.comments
    approval["electronic_signature"] = data.electronic_signature
    approval["decided_at"] = now
    approval["updated_at"] = now
    
    action = "APPROVE" if data.decision == "APPROVED" else "REJECT"
    create_audit_log(store, "APPROVAL", approval_id, action, 
                     actor_name=data.approver_name, actor_role="Approver",
                     changes={"decision": data.decision})
    
    # Update vendor status based on approval decision
    vendor_approvals = [a for a in store[APPROVALS_COLLECTION].values() 
                        if a.get("vendor_id") == approval.get("vendor_id")]
    
    if data.decision == "REJECTED":
        vendor["status"] = "REJECTED"
        vendor["updated_at"] = now
    else:
        all_approved = all(a.get("status") == "APPROVED" for a in vendor_approvals)
        if all_approved:
            vendor["status"] = "APPROVED"
            vendor["updated_at"] = now
        elif any(a.get("status") == "PENDING" for a in vendor_approvals):
            vendor["status"] = "PENDING_APPROVAL"
            vendor["updated_at"] = now
    
    return {
        **approval,
        "vendor_name": vendor.get("legal_name", "Unknown"),
        "is_overdue": _is_overdue(approval.get("due_date", ""), approval.get("status", "")),
    }


# Audit Log Functions
def list_audit_logs(store: dict[str, Any], entity_type: str = None, entity_id: str = None,
                    action: str = None, start_date: str = None, end_date: str = None,
                    page: int = 1, page_size: int = 50) -> dict:
    """List audit logs with filtering."""
    items = list(store[AUDIT_LOGS_COLLECTION].values())
    
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    
    if action:
        items = [i for i in items if i.get("action") == action]
    
    if start_date:
        try:
            start = datetime.strptime(start_date, "%Y-%m-%d")
            items = [i for i in items if i.get("created_at") and i["created_at"] >= start]
        except Exception:
            pass
    
    if end_date:
        try:
            end = datetime.strptime(end_date, "%Y-%m-%d") + timedelta(days=1)
            items = [i for i in items if i.get("created_at") and i["created_at"] < end]
        except Exception:
            pass
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start_idx = (page - 1) * page_size
    paginated = items[start_idx:start_idx + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0,
    }


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    vendors = list(store[VENDORS_COLLECTION].values())
    documents = list(store[DOCUMENTS_COLLECTION].values())
    approvals = list(store[APPROVALS_COLLECTION].values())
    audit_logs = list(store[AUDIT_LOGS_COLLECTION].values())
    
    total_vendors = len(vendors)
    vendors_pending_review = sum(1 for v in vendors if v.get("status") == "PENDING_REVIEW")
    vendors_pending_approval = sum(1 for v in vendors if v.get("status") == "PENDING_APPROVAL")
    vendors_approved = sum(1 for v in vendors if v.get("status") == "APPROVED")
    vendors_rejected = sum(1 for v in vendors if v.get("status") == "REJECTED")
    high_risk_vendors = sum(1 for v in vendors if v.get("risk_tier") == "HIGH")
    
    approvals_overdue = sum(1 for a in approvals 
                           if _is_overdue(a.get("due_date", ""), a.get("status", "")))
    
    documents_pending = sum(1 for d in documents if d.get("status") == "PENDING")
    
    # Get recent activity (last 5 audit logs)
    sorted_logs = sorted(audit_logs, key=lambda x: x.get("created_at") or "", reverse=True)[:5]
    recent_activity = []
    for log in sorted_logs:
        entity_name = "Unknown"
        if log.get("entity_type") == "VENDOR":
            vendor = store[VENDORS_COLLECTION].get(log.get("entity_id"))
            if vendor:
                entity_name = vendor.get("legal_name", "Unknown Vendor")
        elif log.get("entity_type") == "DOCUMENT":
            doc = store[DOCUMENTS_COLLECTION].get(log.get("entity_id"))
            if doc:
                entity_name = doc.get("file_name", "Unknown Document")
        elif log.get("entity_type") == "APPROVAL":
            approval = store[APPROVALS_COLLECTION].get(log.get("entity_id"))
            if approval:
                vendor = store[VENDORS_COLLECTION].get(approval.get("vendor_id"))
                entity_name = f"Approval for {vendor.get('legal_name', 'Unknown')}" if vendor else "Unknown Approval"
        
        recent_activity.append({
            "action": log.get("action", ""),
            "entity_name": entity_name,
            "actor_name": log.get("actor_name", "System"),
            "timestamp": log.get("created_at"),
        })
    
    return {
        "total_vendors": total_vendors,
        "vendors_pending_review": vendors_pending_review,
        "vendors_pending_approval": vendors_pending_approval,
        "vendors_approved": vendors_approved,
        "vendors_rejected": vendors_rejected,
        "approvals_overdue": approvals_overdue,
        "documents_pending_verification": documents_pending,
        "high_risk_vendors": high_risk_vendors,
        "recent_activity": recent_activity,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[VENDORS_COLLECTION]:
        return
    
    # Create sample vendors
    vendor1_data = VendorCreate(
        legal_name="Acme Corporation",
        dba_name="Acme Corp",
        tax_id="12-3456789",
        business_type="CORPORATION",
        business_registration_number="BRN-001234",
        country="US",
        state="California",
        city="San Francisco",
        address_line_1="123 Market Street",
        address_line_2="Suite 400",
        postal_code="94105",
        primary_contact_name="John Smith",
        primary_contact_email="john.smith@acme.com",
        primary_contact_phone="+1-555-123-4567",
        bank_name="First National Bank",
        bank_account_number="1234567890",
        bank_routing_number="021000021",
        risk_tier="LOW",
        payment_terms="NET_30",
    )
    vendor1 = create_vendor(store, vendor1_data)
    
    vendor2_data = VendorCreate(
        legal_name="Global Tech Solutions LLC",
        dba_name="GTS",
        tax_id="98-7654321",
        business_type="LLC",
        business_registration_number="LLC-987654",
        country="US",
        state="New York",
        city="New York",
        address_line_1="456 Broadway",
        postal_code="10013",
        primary_contact_name="Jane Doe",
        primary_contact_email="jane.doe@gts.com",
        primary_contact_phone="+1-555-987-6543",
        bank_name="City Bank",
        bank_account_number="9876543210",
        bank_routing_number="021001088",
        risk_tier="MEDIUM",
        payment_terms="NET_45",
    )
    vendor2 = create_vendor(store, vendor2_data)
    
    vendor3_data = VendorCreate(
        legal_name="International Trading Partners",
        tax_id="55-1234567",
        business_type="PARTNERSHIP",
        country="US",
        state="Texas",
        city="Houston",
        address_line_1="789 Energy Plaza",
        postal_code="77002",
        primary_contact_name="Robert Johnson",
        primary_contact_email="r.johnson@itp.com",
        primary_contact_phone="+1-555-456-7890",
        risk_tier="HIGH",
        payment_terms="NET_60",
    )
    vendor3 = create_vendor(store, vendor3_data)
    
    vendor4_data = VendorCreate(
        legal_name="Green Earth Supplies",
        dba_name="GES",
        tax_id="33-9876543",
        business_type="CORPORATION",
        country="US",
        state="Oregon",
        city="Portland",
        address_line_1="321 Eco Drive",
        postal_code="97201",
        primary_contact_name="Sarah Green",
        primary_contact_email="sarah@greenearth.com",
        primary_contact_phone="+1-555-321-9876",
        bank_name="Pacific Credit Union",
        bank_account_number="5555666677",
        bank_routing_number="323270436",
        risk_tier="LOW",
        payment_terms="NET_30",
    )
    vendor4 = create_vendor(store, vendor4_data)
    
    # Upload documents for vendors
    if "id" in vendor1:
        doc1 = DocumentCreate(
            vendor_id=vendor1["id"],
            document_type="W9_TAX_FORM",
            file_name="acme_w9_2024.pdf",
            file_size=125000,
            mime_type="application/pdf",
            notes="Annual W9 form",
        )
        upload_document(store, doc1)
        
        doc2 = DocumentCreate(
            vendor_id=vendor1["id"],
            document_type="BUSINESS_LICENSE",
            file_name="acme_license_ca.pdf",
            file_size=89000,
            mime_type="application/pdf",
        )
        upload_document(store, doc2)
    
    if "id" in vendor2:
        doc3 = DocumentCreate(
            vendor_id=vendor2["id"],
            document_type="W9_TAX_FORM",
            file_name="gts_w9.pdf",
            file_size=115000,
            mime_type="application/pdf",
        )
        upload_document(store, doc3)
        
        doc4 = DocumentCreate(
            vendor_id=vendor2["id"],
            document_type="INSURANCE_CERTIFICATE",
            file_name="gts_insurance_cert.pdf",
            file_size=200000,
            mime_type="application/pdf",
            notes="Coverage through 2025",
        )
        upload_document(store, doc4)
    
    if "id" in vendor3:
        doc5 = DocumentCreate(
            vendor_id=vendor3["id"],
            document_type="W9_TAX_FORM",
            file_name="itp_w9_form.pdf",
            file_size=130000,
            mime_type="application/pdf",
        )
        upload_document(store, doc5)
    
    if "id" in vendor4:
        doc6 = DocumentCreate(
            vendor_id=vendor4["id"],
            document_type="W9_TAX_FORM",
            file_name="ges_w9.pdf",
            file_size=118000,
            mime_type="application/pdf",
        )
        upload_document(store, doc6)
        
        doc7 = DocumentCreate(
            vendor_id=vendor4["id"],
            document_type="BUSINESS_LICENSE",
            file_name="ges_oregon_license.pdf",
            file_size=95000,
            mime_type="application/pdf",
        )
        upload_document(store, doc7)