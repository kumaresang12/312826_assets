import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    InvoiceCreate, InvoiceUpdate, VendorCreate, VendorUpdate,
    PurchaseOrderCreate, PurchaseOrderUpdate, ComplaintCreate, ComplaintUpdate,
    CustomerCreate, CustomerUpdate, SupplyChainEventCreate, SupplyChainEventUpdate,
    ShipmentCreate, ShipmentUpdate, InventoryItemCreate, InventoryItemUpdate,
    ReorderRequestCreate, ReorderRequestUpdate, SupplierCreate, SupplierUpdate,
    PromptTemplateCreate, PromptTemplateUpdate, EscalationRuleCreate, EscalationRuleUpdate,
    IntegrationCreate, IntegrationUpdate,
    ApprovalAction, RejectionAction, EscalationAction, ResolutionAction,
)


# --- Helper Functions ---
def _now() -> datetime:
    return datetime.utcnow()


def _paginate(items: list, page: int, page_size: int) -> dict:
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def _next_invoice_number(store: dict[str, Any]) -> str:
    count = len(store["invoices"])
    return f"INV-{count + 1:06d}"


def _next_po_number(store: dict[str, Any]) -> str:
    count = len(store["purchase_orders"])
    return f"PO-{count + 1:06d}"


def _next_ticket_number(store: dict[str, Any]) -> str:
    count = len(store["complaints"])
    return f"TKT-{count + 1:06d}"


def _next_request_number(store: dict[str, Any]) -> str:
    count = len(store["reorder_requests"])
    return f"ROR-{count + 1:06d}"


def _get_invoice_approval_tier(amount: float) -> str:
    if amount <= 5000:
        return "autonomous"
    elif amount <= 25000:
        return "manager"
    elif amount <= 100000:
        return "director"
    else:
        return "executive"


def _get_invoice_sla_deadline(tier: str) -> datetime:
    now = _now()
    hours_map = {"autonomous": 1, "manager": 4, "director": 8, "executive": 24}
    return now + timedelta(hours=hours_map.get(tier, 4))


def _get_complaint_approval_tier(impact: float, has_legal: bool, has_safety: bool) -> str:
    if has_legal or has_safety:
        return "executive"
    if impact is None:
        return "autonomous"
    if impact < 500:
        return "autonomous"
    elif impact < 5000:
        return "manager"
    elif impact < 25000:
        return "director"
    else:
        return "executive"


def _get_complaint_sla_deadline(tier: str) -> datetime:
    now = _now()
    hours_map = {"autonomous": 1, "manager": 4, "director": 2, "executive": 1}
    return now + timedelta(hours=hours_map.get(tier, 4))


def _get_reorder_approval_tier(total_cost: float) -> str:
    if total_cost <= 10000:
        return "autonomous"
    elif total_cost <= 50000:
        return "manager"
    else:
        return "director"


def _get_reorder_sla_deadline(tier: str) -> datetime:
    now = _now()
    hours_map = {"autonomous": 1, "manager": 2, "director": 4}
    return now + timedelta(hours=hours_map.get(tier, 2))


def _compute_inventory_status(quantity: int, reorder_point: int, has_pending_reorder: bool) -> str:
    if has_pending_reorder:
        return "reorder_pending"
    if quantity == 0:
        return "out_of_stock"
    if quantity <= reorder_point:
        return "low_stock"
    return "in_stock"


def _compute_sla_status(sla_deadline: datetime) -> tuple:
    now = _now()
    if sla_deadline < now:
        return "breached", int((now - sla_deadline).total_seconds() / 60) * -1
    remaining = (sla_deadline - now).total_seconds() / 60
    if remaining < 60:
        return "at_risk", int(remaining)
    return "on_track", int(remaining)


def _create_audit_log(store: dict[str, Any], entity_type: str, entity_id: str, action_type: str, actor_type: str, description: str, actor_name: str = None, changes: dict = None) -> dict:
    log_id = str(uuid.uuid4())
    now = _now()
    log = {
        "id": log_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "action_type": action_type,
        "actor_type": actor_type,
        "actor_id": None,
        "actor_name": actor_name,
        "description": description,
        "changes": changes,
        "metadata": None,
        "ip_address": None,
        "created_at": now,
    }
    store["audit_logs"][log_id] = log
    return log


# --- Invoice Services ---
def create_invoice(store: dict[str, Any], data: InvoiceCreate) -> Optional[dict]:
    vendor = store["vendors"].get(data.vendor_id)
    if not vendor:
        return None
    if data.purchase_order_id and data.purchase_order_id not in store["purchase_orders"]:
        return None

    record_id = str(uuid.uuid4())
    now = _now()
    tier = _get_invoice_approval_tier(data.amount)
    sla = _get_invoice_sla_deadline(tier)

    record = {
        "id": record_id,
        "invoice_number": _next_invoice_number(store),
        "vendor_id": data.vendor_id,
        "vendor_name": vendor["name"],
        "purchase_order_id": data.purchase_order_id,
        "po_number": store["purchase_orders"].get(data.purchase_order_id, {}).get("po_number") if data.purchase_order_id else None,
        "amount": data.amount,
        "currency": data.currency,
        "invoice_date": data.invoice_date,
        "due_date": data.due_date,
        "description": data.description,
        "status": "pending_extraction",
        "approval_tier": tier,
        "sla_deadline": sla,
        "risk_score": None,
        "extraction_confidence": None,
        "three_way_match_status": None,
        "is_duplicate": False,
        "gl_code": None,
        "line_items": [item.model_dump() for item in data.line_items] if data.line_items else [],
        "document_url": data.document_url,
        "external_invoice_number": data.external_invoice_number,
        "approved_by": None,
        "approved_at": None,
        "rejection_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store["invoices"][record_id] = record
    _create_audit_log(store, "invoice", record_id, "create", "system", f"Invoice {record['invoice_number']} created")
    return record


def get_invoice(store: dict[str, Any], invoice_id: str) -> Optional[dict]:
    record = store["invoices"].get(invoice_id)
    if record:
        vendor = store["vendors"].get(record["vendor_id"])
        if vendor:
            record["vendor_name"] = vendor["name"]
        if record.get("purchase_order_id"):
            po = store["purchase_orders"].get(record["purchase_order_id"])
            if po:
                record["po_number"] = po["po_number"]
    return record


def get_invoices(store: dict[str, Any], search: str = None, status: str = None, approval_tier: str = None,
                 vendor_id: str = None, min_amount: float = None, max_amount: float = None,
                 date_from: date = None, date_to: date = None, sort_by: str = "created_at",
                 order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["invoices"].values())

    for item in items:
        vendor = store["vendors"].get(item["vendor_id"])
        if vendor:
            item["vendor_name"] = vendor["name"]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("invoice_number", "")).lower() or search_lower in str(i.get("vendor_name", "")).lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if approval_tier:
        items = [i for i in items if i.get("approval_tier") == approval_tier]
    if vendor_id:
        items = [i for i in items if i.get("vendor_id") == vendor_id]
    if min_amount is not None:
        items = [i for i in items if i.get("amount", 0) >= min_amount]
    if max_amount is not None:
        items = [i for i in items if i.get("amount", 0) <= max_amount]
    if date_from:
        items = [i for i in items if i.get("invoice_date") and i["invoice_date"] >= date_from]
    if date_to:
        items = [i for i in items if i.get("invoice_date") and i["invoice_date"] <= date_to]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    return _paginate(items, page, page_size)


def update_invoice(store: dict[str, Any], invoice_id: str, data: InvoiceUpdate) -> Optional[dict]:
    record = store["invoices"].get(invoice_id)
    if not record:
        return None

    changes = {}
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "line_items" and value is not None:
            record[field] = [item.model_dump() if hasattr(item, 'model_dump') else item for item in value]
        else:
            changes[field] = {"old": record.get(field), "new": value}
            record[field] = value

    if "amount" in changes:
        record["approval_tier"] = _get_invoice_approval_tier(record["amount"])
        record["sla_deadline"] = _get_invoice_sla_deadline(record["approval_tier"])

    record["updated_at"] = _now()
    _create_audit_log(store, "invoice", invoice_id, "update", "user", f"Invoice updated", changes=changes)
    return record


def delete_invoice(store: dict[str, Any], invoice_id: str) -> bool:
    if invoice_id not in store["invoices"]:
        return False
    del store["invoices"][invoice_id]
    _create_audit_log(store, "invoice", invoice_id, "delete", "user", "Invoice deleted")
    return True


def process_invoice(store: dict[str, Any], invoice_id: str) -> Optional[dict]:
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return None

    exec_id = str(uuid.uuid4())
    now = _now()
    execution = {
        "id": exec_id,
        "pipeline_type": "invoice",
        "entity_id": invoice_id,
        "entity_type": "invoice",
        "status": "completed",
        "current_step": "validation",
        "steps_completed": ["extraction", "duplicate_check", "po_matching", "validation"],
        "steps_total": 4,
        "progress_percent": 100.0,
        "error_message": None,
        "tokens_used": 1250,
        "model_used": "gpt-4",
        "duration_ms": 3500,
        "started_at": now,
        "completed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["pipeline_executions"][exec_id] = execution

    invoice["status"] = "pending_approval"
    invoice["extraction_confidence"] = 0.95
    invoice["three_way_match_status"] = "matched" if invoice.get("purchase_order_id") else "pending"
    invoice["is_duplicate"] = False
    invoice["risk_score"] = 0.15
    invoice["updated_at"] = now

    _create_audit_log(store, "invoice", invoice_id, "process", "autonomous", "Invoice processed through pipeline")
    return execution


def approve_invoice(store: dict[str, Any], invoice_id: str, data: ApprovalAction) -> Optional[dict]:
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return None

    now = _now()
    invoice["status"] = "approved"
    invoice["approved_by"] = data.approver_name or ("Autonomous Agent" if data.is_autonomous else "Manual Approver")
    invoice["approved_at"] = now
    invoice["updated_at"] = now

    actor = "autonomous" if data.is_autonomous else "user"
    _create_audit_log(store, "invoice", invoice_id, "approve", actor, f"Invoice approved by {invoice['approved_by']}")
    return invoice


def reject_invoice(store: dict[str, Any], invoice_id: str, data: RejectionAction) -> Optional[dict]:
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return None

    invoice["status"] = "rejected"
    invoice["rejection_reason"] = data.reason
    invoice["updated_at"] = _now()

    _create_audit_log(store, "invoice", invoice_id, "reject", "user", f"Invoice rejected: {data.reason}")
    return invoice


def escalate_invoice(store: dict[str, Any], invoice_id: str, data: EscalationAction) -> Optional[dict]:
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return None

    tier_order = ["autonomous", "manager", "director", "executive"]
    current_tier = invoice.get("approval_tier", "autonomous")
    current_idx = tier_order.index(current_tier) if current_tier in tier_order else 0

    if data.target_tier and data.target_tier in tier_order:
        new_tier = data.target_tier
    else:
        new_idx = min(current_idx + 1, len(tier_order) - 1)
        new_tier = tier_order[new_idx]

    invoice["approval_tier"] = new_tier
    invoice["status"] = "escalated"
    invoice["sla_deadline"] = _get_invoice_sla_deadline(new_tier)
    invoice["updated_at"] = _now()

    _create_audit_log(store, "invoice", invoice_id, "escalate", "user", f"Invoice escalated to {new_tier}: {data.reason}")
    return invoice


# --- Vendor Services ---
def create_vendor(store: dict[str, Any], data: VendorCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "phone": data.phone,
        "address": data.address,
        "tax_id": data.tax_id,
        "payment_terms": data.payment_terms,
        "status": "active",
        "sap_vendor_code": data.sap_vendor_code,
        "netsuite_vendor_id": data.netsuite_vendor_id,
        "total_invoices": 0,
        "total_amount": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    store["vendors"][record_id] = record
    return record


def get_vendor(store: dict[str, Any], vendor_id: str) -> Optional[dict]:
    vendor = store["vendors"].get(vendor_id)
    if vendor:
        invoices = [i for i in store["invoices"].values() if i.get("vendor_id") == vendor_id]
        vendor["total_invoices"] = len(invoices)
        vendor["total_amount"] = sum(i.get("amount", 0) for i in invoices)
    return vendor


def get_vendors(store: dict[str, Any], search: str = None, status: str = None,
                sort_by: str = "name", order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["vendors"].values())

    for item in items:
        invoices = [i for i in store["invoices"].values() if i.get("vendor_id") == item["id"]]
        item["total_invoices"] = len(invoices)
        item["total_amount"] = sum(i.get("amount", 0) for i in invoices)

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("email", "")).lower()]
    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    return _paginate(items, page, page_size)


def update_vendor(store: dict[str, Any], vendor_id: str, data: VendorUpdate) -> Optional[dict]:
    record = store["vendors"].get(vendor_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return record


def delete_vendor(store: dict[str, Any], vendor_id: str) -> bool:
    if vendor_id not in store["vendors"]:
        return False
    del store["vendors"][vendor_id]
    return True


# --- Purchase Order Services ---
def create_purchase_order(store: dict[str, Any], data: PurchaseOrderCreate) -> Optional[dict]:
    vendor = store["vendors"].get(data.vendor_id)
    if not vendor:
        return None

    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "po_number": _next_po_number(store),
        "vendor_id": data.vendor_id,
        "vendor_name": vendor["name"],
        "total_amount": data.total_amount,
        "matched_amount": 0.0,
        "currency": data.currency,
        "description": data.description,
        "status": "open",
        "line_items": [item.model_dump() for item in data.line_items] if data.line_items else [],
        "sap_po_number": data.sap_po_number,
        "created_at": now,
        "updated_at": now,
    }
    store["purchase_orders"][record_id] = record
    return record


def get_purchase_order(store: dict[str, Any], po_id: str) -> Optional[dict]:
    po = store["purchase_orders"].get(po_id)
    if po:
        vendor = store["vendors"].get(po["vendor_id"])
        if vendor:
            po["vendor_name"] = vendor["name"]
    return po


def get_purchase_orders(store: dict[str, Any], search: str = None, status: str = None, vendor_id: str = None,
                        sort_by: str = "created_at", order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["purchase_orders"].values())

    for item in items:
        vendor = store["vendors"].get(item["vendor_id"])
        if vendor:
            item["vendor_name"] = vendor["name"]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("po_number", "")).lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if vendor_id:
        items = [i for i in items if i.get("vendor_id") == vendor_id]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    return _paginate(items, page, page_size)


def update_purchase_order(store: dict[str, Any], po_id: str, data: PurchaseOrderUpdate) -> Optional[dict]:
    record = store["purchase_orders"].get(po_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "line_items" and value is not None:
            record[field] = [item.model_dump() if hasattr(item, 'model_dump') else item for item in value]
        else:
            record[field] = value
    record["updated_at"] = _now()
    return record


def delete_purchase_order(store: dict[str, Any], po_id: str) -> bool:
    if po_id not in store["purchase_orders"]:
        return False
    del store["purchase_orders"][po_id]
    return True


# --- Complaint Services ---
def create_complaint(store: dict[str, Any], data: ComplaintCreate) -> Optional[dict]:
    customer = store["customers"].get(data.customer_id)
    if not customer:
        return None

    record_id = str(uuid.uuid4())
    now = _now()
    tier = _get_complaint_approval_tier(data.impact_amount, data.has_legal_risk, data.has_safety_risk)
    sla = _get_complaint_sla_deadline(tier)

    priority = "medium"
    if data.impact_amount:
        if data.impact_amount >= 5000:
            priority = "high"
        elif data.impact_amount >= 25000:
            priority = "critical"
    if data.has_legal_risk or data.has_safety_risk:
        priority = "critical"

    record = {
        "id": record_id,
        "ticket_number": _next_ticket_number(store),
        "customer_id": data.customer_id,
        "customer_name": customer["name"],
        "channel": data.channel,
        "subject": data.subject,
        "description": data.description,
        "status": "new",
        "priority": priority,
        "approval_tier": tier,
        "sla_deadline": sla,
        "impact_amount": data.impact_amount,
        "sentiment_score": None,
        "intent_classification": None,
        "root_cause": None,
        "has_legal_risk": data.has_legal_risk,
        "has_safety_risk": data.has_safety_risk,
        "assigned_to": None,
        "assigned_to_name": None,
        "resolution_summary": None,
        "resolution_type": None,
        "csat_score": None,
        "external_ticket_id": data.external_ticket_id,
        "first_response_at": None,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["complaints"][record_id] = record
    _create_audit_log(store, "complaint", record_id, "create", "system", f"Complaint {record['ticket_number']} created")
    return record


def get_complaint(store: dict[str, Any], complaint_id: str) -> Optional[dict]:
    complaint = store["complaints"].get(complaint_id)
    if complaint:
        customer = store["customers"].get(complaint["customer_id"])
        if customer:
            complaint["customer_name"] = customer["name"]
    return complaint


def get_complaints(store: dict[str, Any], search: str = None, status: str = None, priority: str = None,
                   channel: str = None, approval_tier: str = None, customer_id: str = None,
                   assigned_to: str = None, date_from: date = None, date_to: date = None,
                   sort_by: str = "created_at", order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["complaints"].values())

    for item in items:
        customer = store["customers"].get(item["customer_id"])
        if customer:
            item["customer_name"] = customer["name"]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("ticket_number", "")).lower() or search_lower in str(i.get("subject", "")).lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if channel:
        items = [i for i in items if i.get("channel") == channel]
    if approval_tier:
        items = [i for i in items if i.get("approval_tier") == approval_tier]
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    if date_from:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= date_to]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    return _paginate(items, page, page_size)


def update_complaint(store: dict[str, Any], complaint_id: str, data: ComplaintUpdate) -> Optional[dict]:
    record = store["complaints"].get(complaint_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return record


def delete_complaint(store: dict[str, Any], complaint_id: str) -> bool:
    if complaint_id not in store["complaints"]:
        return False
    del store["complaints"][complaint_id]
    return True


def analyze_complaint(store: dict[str, Any], complaint_id: str) -> Optional[dict]:
    complaint = store["complaints"].get(complaint_id)
    if not complaint:
        return None

    exec_id = str(uuid.uuid4())
    now = _now()
    execution = {
        "id": exec_id,
        "pipeline_type": "complaint",
        "entity_id": complaint_id,
        "entity_type": "complaint",
        "status": "completed",
        "current_step": "classification",
        "steps_completed": ["sentiment_analysis", "intent_classification", "root_cause_analysis"],
        "steps_total": 3,
        "progress_percent": 100.0,
        "error_message": None,
        "tokens_used": 850,
        "model_used": "gpt-4",
        "duration_ms": 2200,
        "started_at": now,
        "completed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["pipeline_executions"][exec_id] = execution

    complaint["sentiment_score"] = -0.65
    complaint["intent_classification"] = "refund_request"
    complaint["root_cause"] = "Product quality issue"
    complaint["status"] = "in_progress"
    complaint["first_response_at"] = now
    complaint["updated_at"] = now

    _create_audit_log(store, "complaint", complaint_id, "analyze", "autonomous", "Complaint analyzed")
    return execution


def resolve_complaint(store: dict[str, Any], complaint_id: str, data: ResolutionAction) -> Optional[dict]:
    complaint = store["complaints"].get(complaint_id)
    if not complaint:
        return None

    now = _now()
    complaint["status"] = "resolved"
    complaint["resolution_type"] = data.resolution_type
    complaint["resolution_summary"] = data.resolution_summary
    complaint["resolved_at"] = now
    complaint["updated_at"] = now

    actor = "autonomous" if data.is_autonomous else "user"
    _create_audit_log(store, "complaint", complaint_id, "approve", actor, f"Complaint resolved: {data.resolution_type}")
    return complaint


def escalate_complaint(store: dict[str, Any], complaint_id: str, data: EscalationAction) -> Optional[dict]:
    complaint = store["complaints"].get(complaint_id)
    if not complaint:
        return None

    tier_order = ["autonomous", "manager", "director", "executive"]
    current_tier = complaint.get("approval_tier", "autonomous")
    current_idx = tier_order.index(current_tier) if current_tier in tier_order else 0

    if data.target_tier and data.target_tier in tier_order:
        new_tier = data.target_tier
    else:
        new_idx = min(current_idx + 1, len(tier_order) - 1)
        new_tier = tier_order[new_idx]

    complaint["approval_tier"] = new_tier
    complaint["status"] = "escalated"
    complaint["sla_deadline"] = _get_complaint_sla_deadline(new_tier)
    complaint["updated_at"] = _now()

    _create_audit_log(store, "complaint", complaint_id, "escalate", "user", f"Complaint escalated to {new_tier}: {data.reason}")
    return complaint


# --- Customer Services ---
def create_customer(store: dict[str, Any], data: CustomerCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "phone": data.phone,
        "tier": data.tier,
        "total_complaints": 0,
        "open_complaints": 0,
        "average_csat": None,
        "salesforce_account_id": data.salesforce_account_id,
        "created_at": now,
        "updated_at": now,
    }
    store["customers"][record_id] = record
    return record


def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    customer = store["customers"].get(customer_id)
    if customer:
        complaints = [c for c in store["complaints"].values() if c.get("customer_id") == customer_id]
        customer["total_complaints"] = len(complaints)
        customer["open_complaints"] = len([c for c in complaints if c.get("status") not in ["resolved", "closed"]])
        csat_scores = [c["csat_score"] for c in complaints if c.get("csat_score")]
        customer["average_csat"] = sum(csat_scores) / len(csat_scores) if csat_scores else None
    return customer


def get_customers(store: dict[str, Any], search: str = None, tier: str = None,
                  sort_by: str = "name", order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["customers"].values())

    for item in items:
        complaints = [c for c in store["complaints"].values() if c.get("customer_id") == item["id"]]
        item["total_complaints"] = len(complaints)
        item["open_complaints"] = len([c for c in complaints if c.get("status") not in ["resolved", "closed"]])
        csat_scores = [c["csat_score"] for c in complaints if c.get("csat_score")]
        item["average_csat"] = sum(csat_scores) / len(csat_scores) if csat_scores else None

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("email", "")).lower()]
    if tier:
        items = [i for i in items if i.get("tier") == tier]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    return _paginate(items, page, page_size)


def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdate) -> Optional[dict]:
    record = store["customers"].get(customer_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return record


def delete_customer(store: dict[str, Any], customer_id: str) -> bool:
    if customer_id not in store["customers"]:
        return False
    del store["customers"][customer_id]
    return True


# --- Supply Chain Event Services ---
def create_supply_chain_event(store: dict[str, Any], data: SupplyChainEventCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()

    shipment_tracking = None
    if data.shipment_id:
        shipment = store["shipments"].get(data.shipment_id)
        if shipment:
            shipment_tracking = shipment.get("tracking_number")

    inventory_item_name = None
    if data.inventory_item_id:
        item = store["inventory_items"].get(data.inventory_item_id)
        if item:
            inventory_item_name = item.get("name")

    supplier_name = None
    if data.supplier_id:
        supplier = store["suppliers"].get(data.supplier_id)
        if supplier:
            supplier_name = supplier.get("name")

    record = {
        "id": record_id,
        "event_type": data.event_type,
        "title": data.title,
        "description": data.description,
        "severity": data.severity,
        "shipment_id": data.shipment_id,
        "shipment_tracking": shipment_tracking,
        "inventory_item_id": data.inventory_item_id,
        "inventory_item_name": inventory_item_name,
        "supplier_id": data.supplier_id,
        "supplier_name": supplier_name,
        "is_acknowledged": False,
        "acknowledged_by": None,
        "acknowledged_at": None,
        "metadata": data.metadata,
        "created_at": now,
        "updated_at": now,
    }
    store["supply_chain_events"][record_id] = record
    return record


def get_supply_chain_event(store: dict[str, Any], event_id: str) -> Optional[dict]:
    return store["supply_chain_events"].get(event_id)


def get_supply_chain_events(store: dict[str, Any], search: str = None, event_type: str = None,
                            severity: str = None, shipment_id: str = None, supplier_id: str = None,
                            date_from: date = None, date_to: date = None, sort_by: str = "created_at",
                            order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["supply_chain_events"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    if event_type:
        items = [i for i in items if i.get("event_type") == event_type]
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    if shipment_id:
        items = [i for i in items if i.get("shipment_id") == shipment_id]
    if supplier_id:
        items = [i for i in items if i.get("supplier_id") == supplier_id]
    if date_from:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= date_to]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    return _paginate(items, page, page_size)


def update_supply_chain_event(store: dict[str, Any], event_id: str, data: SupplyChainEventUpdate) -> Optional[dict]:
    record = store["supply_chain_events"].get(event_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "is_acknowledged" and value and not record.get("is_acknowledged"):
            record["acknowledged_at"] = _now()
        record[field] = value
    record["updated_at"] = _now()
    return record


def delete_supply_chain_event(store: dict[str, Any], event_id: str) -> bool:
    if event_id not in store["supply_chain_events"]:
        return False
    del store["supply_chain_events"][event_id]
    return True


# --- Shipment Services ---
def create_shipment(store: dict[str, Any], data: ShipmentCreate) -> Optional[dict]:
    supplier = store["suppliers"].get(data.supplier_id)
    if not supplier:
        return None

    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "supplier_id": data.supplier_id,
        "supplier_name": supplier["name"],
        "tracking_number": data.tracking_number,
        "carrier": data.carrier,
        "origin": data.origin,
        "destination": data.destination,
        "status": "pending",
        "expected_delivery": data.expected_delivery,
        "actual_delivery": None,
        "current_location": None,
        "delay_reason": None,
        "delay_days": None,
        "has_anomaly": False,
        "anomaly_description": None,
        "total_value": data.total_value,
        "kinaxis_shipment_id": data.kinaxis_shipment_id,
        "created_at": now,
        "updated_at": now,
    }
    store["shipments"][record_id] = record
    return record


def get_shipment(store: dict[str, Any], shipment_id: str) -> Optional[dict]:
    shipment = store["shipments"].get(shipment_id)
    if shipment:
        supplier = store["suppliers"].get(shipment["supplier_id"])
        if supplier:
            shipment["supplier_name"] = supplier["name"]
        if shipment.get("actual_delivery") and shipment.get("expected_delivery"):
            delta = shipment["actual_delivery"] - shipment["expected_delivery"]
            shipment["delay_days"] = delta.days if delta.days > 0 else None
    return shipment


def get_shipments(store: dict[str, Any], search: str = None, status: str = None, supplier_id: str = None,
                  has_anomaly: bool = None, sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["shipments"].values())

    for item in items:
        supplier = store["suppliers"].get(item["supplier_id"])
        if supplier:
            item["supplier_name"] = supplier["name"]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("tracking_number", "")).lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if supplier_id:
        items = [i for i in items if i.get("supplier_id") == supplier_id]
    if has_anomaly is not None:
        items = [i for i in items if i.get("has_anomaly") == has_anomaly]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    return _paginate(items, page, page_size)


def update_shipment(store: dict[str, Any], shipment_id: str, data: ShipmentUpdate) -> Optional[dict]:
    record = store["shipments"].get(shipment_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return record


def delete_shipment(store: dict[str, Any], shipment_id: str) -> bool:
    if shipment_id not in store["shipments"]:
        return False
    del store["shipments"][shipment_id]
    return True


# --- Inventory Item Services ---
def create_inventory_item(store: dict[str, Any], data: InventoryItemCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()

    supplier_name = None
    if data.supplier_id:
        supplier = store["suppliers"].get(data.supplier_id)
        if supplier:
            supplier_name = supplier["name"]

    status = _compute_inventory_status(data.quantity, data.reorder_point, False)

    record = {
        "id": record_id,
        "name": data.name,
        "sku": data.sku,
        "description": data.description,
        "quantity": data.quantity,
        "reorder_point": data.reorder_point,
        "reorder_quantity": data.reorder_quantity,
        "unit_cost": data.unit_cost,
        "status": status,
        "supplier_id": data.supplier_id,
        "supplier_name": supplier_name,
        "days_of_stock": 30 if data.quantity > 0 else 0,
        "kinaxis_item_id": data.kinaxis_item_id,
        "created_at": now,
        "updated_at": now,
    }
    store["inventory_items"][record_id] = record
    return record


def get_inventory_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    item = store["inventory_items"].get(item_id)
    if item:
        supplier = store["suppliers"].get(item.get("supplier_id"))
        if supplier:
            item["supplier_name"] = supplier["name"]
        pending_reorders = [r for r in store["reorder_requests"].values() if r.get("inventory_item_id") == item_id and r.get("status") in ["pending", "pending_approval", "approved", "ordered"]]
        item["status"] = _compute_inventory_status(item["quantity"], item["reorder_point"], len(pending_reorders) > 0)
    return item


def get_inventory_items(store: dict[str, Any], search: str = None, status: str = None, supplier_id: str = None,
                        below_reorder_point: bool = None, sort_by: str = "name", order: str = "asc",
                        page: int = 1, page_size: int = 20) -> dict:
    items = list(store["inventory_items"].values())

    for item in items:
        supplier = store["suppliers"].get(item.get("supplier_id"))
        if supplier:
            item["supplier_name"] = supplier["name"]
        pending_reorders = [r for r in store["reorder_requests"].values() if r.get("inventory_item_id") == item["id"] and r.get("status") in ["pending", "pending_approval", "approved", "ordered"]]
        item["status"] = _compute_inventory_status(item["quantity"], item["reorder_point"], len(pending_reorders) > 0)

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("sku", "")).lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if supplier_id:
        items = [i for i in items if i.get("supplier_id") == supplier_id]
    if below_reorder_point is not None:
        if below_reorder_point:
            items = [i for i in items if i.get("quantity", 0) <= i.get("reorder_point", 0)]
        else:
            items = [i for i in items if i.get("quantity", 0) > i.get("reorder_point", 0)]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    return _paginate(items, page, page_size)


def update_inventory_item(store: dict[str, Any], item_id: str, data: InventoryItemUpdate) -> Optional[dict]:
    record = store["inventory_items"].get(item_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    pending_reorders = [r for r in store["reorder_requests"].values() if r.get("inventory_item_id") == item_id and r.get("status") in ["pending", "pending_approval", "approved", "ordered"]]
    record["status"] = _compute_inventory_status(record["quantity"], record["reorder_point"], len(pending_reorders) > 0)
    record["updated_at"] = _now()
    return record


def delete_inventory_item(store: dict[str, Any], item_id: str) -> bool:
    if item_id not in store["inventory_items"]:
        return False
    del store["inventory_items"][item_id]
    return True


# --- Reorder Request Services ---
def create_reorder_request(store: dict[str, Any], data: ReorderRequestCreate) -> Optional[dict]:
    item = store["inventory_items"].get(data.inventory_item_id)
    if not item:
        return None

    record_id = str(uuid.uuid4())
    now = _now()

    unit_cost = item["unit_cost"]
    total_cost = data.quantity * unit_cost
    tier = _get_reorder_approval_tier(total_cost)
    sla = _get_reorder_sla_deadline(tier)

    supplier_name = None
    supplier_id = data.supplier_id or item.get("supplier_id")
    if supplier_id:
        supplier = store["suppliers"].get(supplier_id)
        if supplier:
            supplier_name = supplier["name"]

    record = {
        "id": record_id,
        "request_number": _next_request_number(store),
        "inventory_item_id": data.inventory_item_id,
        "inventory_item_name": item["name"],
        "inventory_item_sku": item["sku"],
        "supplier_id": supplier_id,
        "supplier_name": supplier_name,
        "quantity": data.quantity,
        "unit_cost": unit_cost,
        "total_cost": total_cost,
        "urgency": data.urgency,
        "status": "pending_approval" if tier != "autonomous" else "approved",
        "approval_tier": tier,
        "sla_deadline": sla,
        "approved_by": "Autonomous Agent" if tier == "autonomous" else None,
        "approved_at": now if tier == "autonomous" else None,
        "rejection_reason": None,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store["reorder_requests"][record_id] = record
    _create_audit_log(store, "reorder_request", record_id, "create", "system", f"Reorder request {record['request_number']} created")
    return record


def get_reorder_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    request = store["reorder_requests"].get(request_id)
    if request:
        item = store["inventory_items"].get(request["inventory_item_id"])
        if item:
            request["inventory_item_name"] = item["name"]
            request["inventory_item_sku"] = item["sku"]
        if request.get("supplier_id"):
            supplier = store["suppliers"].get(request["supplier_id"])
            if supplier:
                request["supplier_name"] = supplier["name"]
    return request


def get_reorder_requests(store: dict[str, Any], search: str = None, status: str = None, approval_tier: str = None,
                         supplier_id: str = None, inventory_item_id: str = None, sort_by: str = "created_at",
                         order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["reorder_requests"].values())

    for item in items:
        inv_item = store["inventory_items"].get(item["inventory_item_id"])
        if inv_item:
            item["inventory_item_name"] = inv_item["name"]
            item["inventory_item_sku"] = inv_item["sku"]
        if item.get("supplier_id"):
            supplier = store["suppliers"].get(item["supplier_id"])
            if supplier:
                item["supplier_name"] = supplier["name"]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("request_number", "")).lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if approval_tier:
        items = [i for i in items if i.get("approval_tier") == approval_tier]
    if supplier_id:
        items = [i for i in items if i.get("supplier_id") == supplier_id]
    if inventory_item_id:
        items = [i for i in items if i.get("inventory_item_id") == inventory_item_id]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    return _paginate(items, page, page_size)


def update_reorder_request(store: dict[str, Any], request_id: str, data: ReorderRequestUpdate) -> Optional[dict]:
    record = store["reorder_requests"].get(request_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    if "quantity" in data.model_dump(exclude_unset=True):
        record["total_cost"] = record["quantity"] * record["unit_cost"]
    record["updated_at"] = _now()
    return record


def delete_reorder_request(store: dict[str, Any], request_id: str) -> bool:
    if request_id not in store["reorder_requests"]:
        return False
    del store["reorder_requests"][request_id]
    return True


def approve_reorder_request(store: dict[str, Any], request_id: str, data: ApprovalAction) -> Optional[dict]:
    request = store["reorder_requests"].get(request_id)
    if not request:
        return None

    now = _now()
    request["status"] = "approved"
    request["approved_by"] = data.approver_name or ("Autonomous Agent" if data.is_autonomous else "Manual Approver")
    request["approved_at"] = now
    request["updated_at"] = now

    actor = "autonomous" if data.is_autonomous else "user"
    _create_audit_log(store, "reorder_request", request_id, "approve", actor, f"Reorder request approved by {request['approved_by']}")
    return request


def reject_reorder_request(store: dict[str, Any], request_id: str, data: RejectionAction) -> Optional[dict]:
    request = store["reorder_requests"].get(request_id)
    if not request:
        return None

    request["status"] = "rejected"
    request["rejection_reason"] = data.reason
    request["updated_at"] = _now()

    _create_audit_log(store, "reorder_request", request_id, "reject", "user", f"Reorder request rejected: {data.reason}")
    return request


# --- Supplier Services ---
def create_supplier(store: dict[str, Any], data: SupplierCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "phone": data.phone,
        "address": data.address,
        "status": "active",
        "lead_time_days": data.lead_time_days,
        "rating": data.rating,
        "total_shipments": 0,
        "on_time_delivery_rate": None,
        "kinaxis_supplier_id": data.kinaxis_supplier_id,
        "created_at": now,
        "updated_at": now,
    }
    store["suppliers"][record_id] = record
    return record


def get_supplier(store: dict[str, Any], supplier_id: str) -> Optional[dict]:
    supplier = store["suppliers"].get(supplier_id)
    if supplier:
        shipments = [s for s in store["shipments"].values() if s.get("supplier_id") == supplier_id]
        supplier["total_shipments"] = len(shipments)
        delivered = [s for s in shipments if s.get("status") == "delivered"]
        on_time = [s for s in delivered if s.get("actual_delivery") and s.get("expected_delivery") and s["actual_delivery"] <= s["expected_delivery"]]
        supplier["on_time_delivery_rate"] = len(on_time) / len(delivered) if delivered else None
    return supplier


def get_suppliers(store: dict[str, Any], search: str = None, status: str = None,
                  sort_by: str = "name", order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["suppliers"].values())

    for item in items:
        shipments = [s for s in store["shipments"].values() if s.get("supplier_id") == item["id"]]
        item["total_shipments"] = len(shipments)
        delivered = [s for s in shipments if s.get("status") == "delivered"]
        on_time = [s for s in delivered if s.get("actual_delivery") and s.get("expected_delivery") and s["actual_delivery"] <= s["expected_delivery"]]
        item["on_time_delivery_rate"] = len(on_time) / len(delivered) if delivered else None

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("email", "")).lower()]
    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    return _paginate(items, page, page_size)


def update_supplier(store: dict[str, Any], supplier_id: str, data: SupplierUpdate) -> Optional[dict]:
    record = store["suppliers"].get(supplier_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return record


def delete_supplier(store: dict[str, Any], supplier_id: str) -> bool:
    if supplier_id not in store["suppliers"]:
        return False
    del store["suppliers"][supplier_id]
    return True


# --- Pipeline Execution Services ---
def get_pipeline_executions(store: dict[str, Any], pipeline_type: str = None, status: str = None,
                            entity_id: str = None, date_from: date = None, date_to: date = None,
                            sort_by: str = "created_at", order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["pipeline_executions"].values())

    for item in items:
        if item.get("steps_total") and item["steps_total"] > 0:
            item["progress_percent"] = len(item.get("steps_completed", [])) / item["steps_total"] * 100

    if pipeline_type:
        items = [i for i in items if i.get("pipeline_type") == pipeline_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    if date_from:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= date_to]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    return _paginate(items, page, page_size)


def get_pipeline_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    execution = store["pipeline_executions"].get(execution_id)
    if execution and execution.get("steps_total") and execution["steps_total"] > 0:
        execution["progress_percent"] = len(execution.get("steps_completed", [])) / execution["steps_total"] * 100
    return execution


def cancel_pipeline_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    execution = store["pipeline_executions"].get(execution_id)
    if not execution:
        return None
    if execution.get("status") not in ["pending", "running"]:
        return execution
    execution["status"] = "cancelled"
    execution["updated_at"] = _now()
    return execution


# --- Approval Queue Services ---
def get_approval_queue(store: dict[str, Any], entity_type: str = None, approval_tier: str = None,
                       sla_status: str = None, sort_by: str = "sla_deadline", order: str = "asc",
                       page: int = 1, page_size: int = 20) -> dict:
    items = []

    # Collect invoices pending approval
    for inv in store["invoices"].values():
        if inv.get("status") in ["pending_approval", "escalated"] and inv.get("approval_tier") and inv["approval_tier"] != "autonomous":
            sla_stat, remaining = _compute_sla_status(inv["sla_deadline"]) if inv.get("sla_deadline") else ("on_track", 999)
            items.append({
                "id": str(uuid.uuid4()),
                "entity_type": "invoice",
                "entity_id": inv["id"],
                "reference_number": inv["invoice_number"],
                "title": f"Invoice from {inv.get('vendor_name', 'Unknown')}",
                "amount": inv["amount"],
                "approval_tier": inv["approval_tier"],
                "sla_deadline": inv["sla_deadline"],
                "sla_status": sla_stat,
                "time_remaining_minutes": remaining,
                "risk_score": inv.get("risk_score"),
                "requester": inv.get("vendor_name"),
                "created_at": inv["created_at"],
            })

    # Collect complaints pending approval
    for comp in store["complaints"].values():
        if comp.get("status") in ["pending_approval", "escalated"] and comp.get("approval_tier") and comp["approval_tier"] != "autonomous":
            sla_stat, remaining = _compute_sla_status(comp["sla_deadline"]) if comp.get("sla_deadline") else ("on_track", 999)
            items.append({
                "id": str(uuid.uuid4()),
                "entity_type": "complaint",
                "entity_id": comp["id"],
                "reference_number": comp["ticket_number"],
                "title": comp["subject"],
                "amount": comp.get("impact_amount"),
                "approval_tier": comp["approval_tier"],
                "sla_deadline": comp["sla_deadline"],
                "sla_status": sla_stat,
                "time_remaining_minutes": remaining,
                "risk_score": None,
                "requester": comp.get("customer_name"),
                "created_at": comp["created_at"],
            })

    # Collect reorder requests pending approval
    for req in store["reorder_requests"].values():
        if req.get("status") == "pending_approval" and req.get("approval_tier") and req["approval_tier"] != "autonomous":
            sla_stat, remaining = _compute_sla_status(req["sla_deadline"]) if req.get("sla_deadline") else ("on_track", 999)
            items.append({
                "id": str(uuid.uuid4()),
                "entity_type": "reorder_request",
                "entity_id": req["id"],
                "reference_number": req["request_number"],
                "title": f"Reorder {req.get('inventory_item_name', 'Unknown')}",
                "amount": req["total_cost"],
                "approval_tier": req["approval_tier"],
                "sla_deadline": req["sla_deadline"],
                "sla_status": sla_stat,
                "time_remaining_minutes": remaining,
                "risk_score": None,
                "requester": None,
                "created_at": req["created_at"],
            })

    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    if approval_tier:
        items = [i for i in items if i.get("approval_tier") == approval_tier]
    if sla_status:
        items = [i for i in items if i.get("sla_status") == sla_status]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    return _paginate(items, page, page_size)


# --- Audit Log Services ---
def get_audit_logs(store: dict[str, Any], entity_type: str = None, entity_id: str = None,
                   action_type: str = None, actor_type: str = None, date_from: date = None,
                   date_to: date = None, sort_by: str = "created_at", order: str = "desc",
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store["audit_logs"].values())

    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    if action_type:
        items = [i for i in items if i.get("action_type") == action_type]
    if actor_type:
        items = [i for i in items if i.get("actor_type") == actor_type]
    if date_from:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= date_to]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    return _paginate(items, page, page_size)


def get_audit_log(store: dict[str, Any], log_id: str) -> Optional[dict]:
    return store["audit_logs"].get(log_id)


# --- Prompt Template Services ---
def create_prompt_template(store: dict[str, Any], data: PromptTemplateCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "pipeline_type": data.pipeline_type,
        "task_type": data.task_type,
        "template_content": data.template_content,
        "model": data.model,
        "temperature": data.temperature,
        "max_tokens": data.max_tokens,
        "is_active": data.is_active,
        "usage_count": 0,
        "avg_tokens_used": None,
        "created_at": now,
        "updated_at": now,
    }
    store["prompt_templates"][record_id] = record
    return record


def get_prompt_template(store: dict[str, Any], template_id: str) -> Optional[dict]:
    return store["prompt_templates"].get(template_id)


def get_prompt_templates(store: dict[str, Any], pipeline_type: str = None, task_type: str = None,
                         is_active: bool = None, sort_by: str = "name", order: str = "asc",
                         page: int = 1, page_size: int = 20) -> dict:
    items = list(store["prompt_templates"].values())

    if pipeline_type:
        items = [i for i in items if i.get("pipeline_type") == pipeline_type]
    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    return _paginate(items, page, page_size)


def update_prompt_template(store: dict[str, Any], template_id: str, data: PromptTemplateUpdate) -> Optional[dict]:
    record = store["prompt_templates"].get(template_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return record


def delete_prompt_template(store: dict[str, Any], template_id: str) -> bool:
    if template_id not in store["prompt_templates"]:
        return False
    store["prompt_templates"][template_id]["is_active"] = False
    store["prompt_templates"][template_id]["updated_at"] = _now()
    return True


# --- Escalation Rule Services ---
def create_escalation_rule(store: dict[str, Any], data: EscalationRuleCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "pipeline_type": data.pipeline_type,
        "condition_type": data.condition_type,
        "condition_operator": data.condition_operator,
        "condition_value": data.condition_value,
        "target_tier": data.target_tier,
        "sla_hours": data.sla_hours,
        "priority": data.priority,
        "is_active": data.is_active,
        "trigger_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["escalation_rules"][record_id] = record
    return record


def get_escalation_rule(store: dict[str, Any], rule_id: str) -> Optional[dict]:
    return store["escalation_rules"].get(rule_id)


def get_escalation_rules(store: dict[str, Any], pipeline_type: str = None, is_active: bool = None,
                         sort_by: str = "priority", order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["escalation_rules"].values())

    if pipeline_type:
        items = [i for i in items if i.get("pipeline_type") == pipeline_type]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)

    return _paginate(items, page, page_size)


def update_escalation_rule(store: dict[str, Any], rule_id: str, data: EscalationRuleUpdate) -> Optional[dict]:
    record = store["escalation_rules"].get(rule_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return record


def delete_escalation_rule(store: dict[str, Any], rule_id: str) -> bool:
    if rule_id not in store["escalation_rules"]:
        return False
    del store["escalation_rules"][rule_id]
    return True


# --- Integration Services ---
def create_integration(store: dict[str, Any], data: IntegrationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "system_type": data.system_type,
        "system_name": data.system_name,
        "base_url": data.base_url,
        "auth_type": data.auth_type,
        "credentials": data.credentials,
        "status": "inactive",
        "sync_direction": data.sync_direction,
        "sync_interval_minutes": data.sync_interval_minutes,
        "last_sync_at": None,
        "last_error": None,
        "records_synced": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["integrations"][record_id] = record
    return record


def get_integration(store: dict[str, Any], integration_id: str) -> Optional[dict]:
    integration = store["integrations"].get(integration_id)
    if integration:
        integration = dict(integration)
        integration["credentials"] = None
    return integration


def get_integrations(store: dict[str, Any], system_type: str = None, status: str = None,
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store["integrations"].values())

    for item in items:
        item["credentials"] = None

    if system_type:
        items = [i for i in items if i.get("system_type") == system_type]
    if status:
        items = [i for i in items if i.get("status") == status]

    items.sort(key=lambda i: i.get("name") or "", reverse=False)

    return _paginate(items, page, page_size)


def update_integration(store: dict[str, Any], integration_id: str, data: IntegrationUpdate) -> Optional[dict]:
    record = store["integrations"].get(integration_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return record


def delete_integration(store: dict[str, Any], integration_id: str) -> bool:
    if integration_id not in store["integrations"]:
        return False
    del store["integrations"][integration_id]
    return True


def test_integration(store: dict[str, Any], integration_id: str) -> Optional[dict]:
    integration = store["integrations"].get(integration_id)
    if not integration:
        return None
    return {
        "success": True,
        "latency_ms": 150,
        "message": "Connection successful",
        "details": {"endpoint": integration["base_url"], "auth_type": integration["auth_type"]},
    }


# --- Dashboard Services ---
def get_dashboard_metrics(store: dict[str, Any], pipeline_type: str = None, period: str = "today") -> dict:
    invoices = list(store["invoices"].values())
    complaints = list(store["complaints"].values())
    reorder_requests = list(store["reorder_requests"].values())
    pipeline_executions = list(store["pipeline_executions"].values())
    inventory_items = list(store["inventory_items"].values())
    events = list(store["supply_chain_events"].values())

    invoice_metrics = None
    complaint_metrics = None
    supply_chain_metrics = None

    if not pipeline_type or pipeline_type == "invoice":
        total_processed = len([i for i in invoices if i.get("status") in ["approved", "rejected"]])
        autonomous = len([i for i in invoices if i.get("approval_tier") == "autonomous" and i.get("status") == "approved"])
        pending = len([i for i in invoices if i.get("status") in ["pending_approval", "escalated"]])
        total_amount = sum(i.get("amount", 0) for i in invoices if i.get("status") == "approved")
        invoice_metrics = {
            "total_processed": total_processed,
            "autonomous_rate": autonomous / total_processed if total_processed > 0 else 0,
            "avg_processing_time_minutes": 15.5,
            "accuracy_rate": 0.95,
            "pending_approval": pending,
            "sla_compliance_rate": 0.92,
            "total_amount_processed": total_amount,
        }

    if not pipeline_type or pipeline_type == "complaint":
        total_received = len(complaints)
        tier1_resolved = len([c for c in complaints if c.get("approval_tier") == "autonomous" and c.get("status") == "resolved"])
        pending_resolution = len([c for c in complaints if c.get("status") not in ["resolved", "closed"]])
        escalated = len([c for c in complaints if c.get("status") == "escalated"])
        csat_scores = [c["csat_score"] for c in complaints if c.get("csat_score")]
        complaint_metrics = {
            "total_received": total_received,
            "tier1_resolution_rate": tier1_resolved / total_received if total_received > 0 else 0,
            "avg_first_response_minutes": 12.3,
            "csat_score": sum(csat_scores) / len(csat_scores) if csat_scores else 0,
            "escalation_rate": escalated / total_received if total_received > 0 else 0,
            "pending_resolution": pending_resolution,
            "sla_compliance_rate": 0.88,
        }

    if not pipeline_type or pipeline_type == "supply_chain":
        events_count = len(events)
        anomalies = len([e for e in events if e.get("event_type") == "anomaly_detected"])
        autonomous_reorders = len([r for r in reorder_requests if r.get("approval_tier") == "autonomous"])
        pending_reorders = len([r for r in reorder_requests if r.get("status") in ["pending", "pending_approval"]])
        low_stock = len([i for i in inventory_items if i.get("quantity", 0) <= i.get("reorder_point", 0)])
        supply_chain_metrics = {
            "events_processed": events_count,
            "anomalies_detected": anomalies,
            "prediction_accuracy": 0.89,
            "autonomous_reorder_rate": autonomous_reorders / len(reorder_requests) if reorder_requests else 0,
            "avg_detection_time_minutes": 5.2,
            "pending_reorders": pending_reorders,
            "low_stock_items": low_stock,
        }

    # Approval queue summary
    queue_items = []
    for inv in invoices:
        if inv.get("status") in ["pending_approval", "escalated"] and inv.get("approval_tier") != "autonomous":
            queue_items.append(inv)
    for comp in complaints:
        if comp.get("status") in ["pending_approval", "escalated"] and comp.get("approval_tier") != "autonomous":
            queue_items.append(comp)
    for req in reorder_requests:
        if req.get("status") == "pending_approval" and req.get("approval_tier") != "autonomous":
            queue_items.append(req)

    at_risk = 0
    breached = 0
    by_tier = {"manager": 0, "director": 0, "executive": 0}

    for item in queue_items:
        if item.get("sla_deadline"):
            sla_stat, _ = _compute_sla_status(item["sla_deadline"])
            if sla_stat == "at_risk":
                at_risk += 1
            elif sla_stat == "breached":
                breached += 1
        tier = item.get("approval_tier")
        if tier in by_tier:
            by_tier[tier] += 1

    approval_queue_summary = {
        "total_pending": len(queue_items),
        "at_risk": at_risk,
        "breached": breached,
        "by_tier": by_tier,
    }

    # Token usage
    invoice_executions = [e for e in pipeline_executions if e.get("pipeline_type") == "invoice"]
    complaint_executions = [e for e in pipeline_executions if e.get("pipeline_type") == "complaint"]
    supply_chain_executions = [e for e in pipeline_executions if e.get("pipeline_type") == "supply_chain"]

    token_usage = {
        "total_tokens": sum(e.get("tokens_used", 0) for e in pipeline_executions),
        "invoice_tokens": sum(e.get("tokens_used", 0) for e in invoice_executions),
        "complaint_tokens": sum(e.get("tokens_used", 0) for e in complaint_executions),
        "supply_chain_tokens": sum(e.get("tokens_used", 0) for e in supply_chain_executions),
        "budget_remaining_percent": 85.5,
    }

    return {
        "period": period,
        "invoice_metrics": invoice_metrics,
        "complaint_metrics": complaint_metrics,
        "supply_chain_metrics": supply_chain_metrics,
        "approval_queue_summary": approval_queue_summary,
        "token_usage": token_usage,
    }


# --- Seed Data ---
def seed_data() -> None:
    store = get_store()

    if store["vendors"]:
        return

    # Create vendors
    v1 = create_vendor(store, VendorCreate(name="Acme Corporation", email="billing@acme.com", phone="+1-555-100-1000", address="123 Industrial Way, Chicago, IL 60601", tax_id="12-3456789", payment_terms=30))
    v2 = create_vendor(store, VendorCreate(name="Global Supplies Inc", email="invoices@globalsupplies.com", phone="+1-555-200-2000", address="456 Commerce Blvd, Los Angeles, CA 90001", tax_id="98-7654321", payment_terms=45))
    v3 = create_vendor(store, VendorCreate(name="TechParts Ltd", email="accounts@techparts.co.uk", phone="+44-20-7946-0958", address="10 Innovation Drive, London, UK", payment_terms=60))

    # Create purchase orders
    po1 = create_purchase_order(store, PurchaseOrderCreate(vendor_id=v1["id"], total_amount=15000.00, currency="USD", description="Q1 Office Supplies"))
    po2 = create_purchase_order(store, PurchaseOrderCreate(vendor_id=v2["id"], total_amount=75000.00, currency="USD", description="Manufacturing Components"))

    # Create invoices
    create_invoice(store, InvoiceCreate(vendor_id=v1["id"], purchase_order_id=po1["id"], amount=4500.00, currency="USD", invoice_date=date.today() - timedelta(days=5), due_date=date.today() + timedelta(days=25), description="Office supplies - January delivery"))
    create_invoice(store, InvoiceCreate(vendor_id=v2["id"], purchase_order_id=po2["id"], amount=32000.00, currency="USD", invoice_date=date.today() - timedelta(days=3), due_date=date.today() + timedelta(days=42), description="Manufacturing components batch 1"))
    create_invoice(store, InvoiceCreate(vendor_id=v3["id"], amount=125000.00, currency="USD", invoice_date=date.today() - timedelta(days=1), due_date=date.today() + timedelta(days=59), description="Enterprise server equipment"))

    # Create customers
    c1 = create_customer(store, CustomerCreate(name="John Smith", email="john.smith@email.com", phone="+1-555-300-3000", tier="premium"))
    c2 = create_customer(store, CustomerCreate(name="Sarah Johnson", email="sarah.j@company.org", phone="+1-555-400-4000", tier="enterprise"))
    c3 = create_customer(store, CustomerCreate(name="Mike Wilson", email="mwilson@startup.io", tier="standard"))

    # Create complaints
    create_complaint(store, ComplaintCreate(customer_id=c1["id"], channel="email", subject="Product arrived damaged", description="My order #12345 arrived with visible damage to the packaging and the product inside was scratched.", impact_amount=450.00))
    create_complaint(store, ComplaintCreate(customer_id=c2["id"], channel="phone", subject="Billing discrepancy", description="I was charged twice for my monthly subscription. Please investigate and issue a refund.", impact_amount=2500.00))
    create_complaint(store, ComplaintCreate(customer_id=c3["id"], channel="chat", subject="Service outage compensation", description="The platform was down for 8 hours during business hours, causing significant revenue loss.", impact_amount=15000.00, has_legal_risk=True))

    # Create suppliers
    s1 = create_supplier(store, SupplierCreate(name="FastShip Logistics", email="ops@fastship.com", phone="+1-555-500-5000", address="789 Warehouse Lane, Dallas, TX 75001", lead_time_days=3, rating=4.5))
    s2 = create_supplier(store, SupplierCreate(name="Pacific Parts Co", email="orders@pacificparts.com", phone="+1-555-600-6000", address="321 Port Road, Seattle, WA 98101", lead_time_days=7, rating=4.2))
    s3 = create_supplier(store, SupplierCreate(name="EuroComponents GmbH", email="verkauf@eurocomp.de", phone="+49-30-12345678", address="Industriestr. 45, Berlin, Germany", lead_time_days=14, rating=4.8))

    # Create shipments
    create_shipment(store, ShipmentCreate(supplier_id=s1["id"], tracking_number="FS-2024-001234", carrier="FedEx", origin="Dallas, TX", destination="Chicago, IL", expected_delivery=date.today() + timedelta(days=2), total_value=8500.00))
    create_shipment(store, ShipmentCreate(supplier_id=s2["id"], tracking_number="PP-2024-005678", carrier="UPS", origin="Seattle, WA", destination="Los Angeles, CA", expected_delivery=date.today() + timedelta(days=5), total_value=22000.00))

    # Create inventory items
    i1 = create_inventory_item(store, InventoryItemCreate(name="Widget Assembly Kit", sku="WAK-001", description="Complete widget assembly kit with all components", quantity=150, reorder_point=50, reorder_quantity=200, unit_cost=45.00, supplier_id=s1["id"]))
    i2 = create_inventory_item(store, InventoryItemCreate(name="Electronic Control Module", sku="ECM-220", description="Main control module for automated systems", quantity=25, reorder_point=30, reorder_quantity=100, unit_cost=320.00, supplier_id=s2["id"]))
    i3 = create_inventory_item(store, InventoryItemCreate(name="Precision Bearings Set", sku="PBS-550", description="High-precision bearing set for industrial machinery", quantity=500, reorder_point=100, reorder_quantity=500, unit_cost=28.50, supplier_id=s3["id"]))

    # Create reorder requests
    create_reorder_request(store, ReorderRequestCreate(inventory_item_id=i2["id"], supplier_id=s2["id"], quantity=75, urgency="urgent", notes="Stock below reorder point, need expedited delivery"))

    # Create supply chain events
    create_supply_chain_event(store, SupplyChainEventCreate(event_type="inventory_alert", title="Low stock warning: ECM-220", description="Electronic Control Module stock below reorder point", severity="warning", inventory_item_id=i2["id"], supplier_id=s2["id"]))
    create_supply_chain_event(store, SupplyChainEventCreate(event_type="shipment_update", title="Shipment in transit", description="Shipment FS-2024-001234 has departed Dallas facility", severity="info", supplier_id=s1["id"]))

    # Create prompt templates
    create_prompt_template(store, PromptTemplateCreate(name="Invoice Data Extraction", description="Extracts key fields from invoice documents", pipeline_type="invoice", task_type="extraction", template_content="Extract the following fields from the invoice: vendor name, invoice number, date, line items, and total amount. Return as JSON.", model="gpt-4", temperature=0.1, max_tokens=2000))
    create_prompt_template(store, PromptTemplateCreate(name="Complaint Sentiment Analysis", description="Analyzes sentiment and urgency of customer complaints", pipeline_type="complaint", task_type="analysis", template_content="Analyze the following customer complaint for sentiment (-1 to 1), urgency level, and suggested category. Return as JSON.", model="gpt-4", temperature=0.2, max_tokens=1000))

    # Create escalation rules
    create_escalation_rule(store, EscalationRuleCreate(name="High Value Invoice", description="Escalate invoices over $100,000 to executive", pipeline_type="invoice", condition_type="amount_threshold", condition_operator="gt", condition_value="100000", target_tier="executive", sla_hours=24, priority=1))
    create_escalation_rule(store, EscalationRuleCreate(name="Legal Risk Complaint", description="Immediately escalate complaints with legal risk", pipeline_type="complaint", condition_type="legal_risk", condition_operator="eq", condition_value="true", target_tier="executive", sla_hours=1, priority=1))

    # Create integrations
    create_integration(store, IntegrationCreate(name="SAP ERP Connection", description="Integration with SAP for vendor and PO data", system_type="erp", system_name="sap", base_url="https://sap.company.com/api", auth_type="oauth2", sync_direction="bidirectional", sync_interval_minutes=15))
    create_integration(store, IntegrationCreate(name="Salesforce CRM", description="Customer data synchronization", system_type="crm", system_name="salesforce", base_url="https://company.salesforce.com/api", auth_type="oauth2", sync_direction="bidirectional", sync_interval_minutes=30))