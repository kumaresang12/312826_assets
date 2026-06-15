"""Core business logic services using in-memory store."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    InvoiceCreate, InvoiceUpdate,
    VendorCreate, VendorUpdate,
    PurchaseOrderCreate, PurchaseOrderUpdate,
    ComplaintCreate, ComplaintUpdate,
    CustomerCreate, CustomerUpdate,
    SupplyChainEventCreate,
    ShipmentCreate, ShipmentUpdate,
    InventoryItemCreate, InventoryItemUpdate,
    ReorderRequest,
    SupplierCreate, SupplierUpdate,
    ApprovalAction, RejectionAction, EscalationAction, ResolutionAction,
    PromptTemplateCreate, PromptTemplateUpdate,
    EscalationRuleCreate, EscalationRuleUpdate,
    IntegrationCreate, IntegrationUpdate,
    UserCreate, UserUpdate,
)


# ============== Helper Functions ==============
def _now() -> datetime:
    return datetime.utcnow()


def _compute_invoice_approval_tier(amount: float) -> str:
    if amount <= 5000:
        return "autonomous"
    elif amount <= 25000:
        return "manager"
    elif amount <= 100000:
        return "director"
    return "executive"


def _compute_complaint_approval_tier(impact_amount: float, has_legal_risk: bool, has_safety_risk: bool) -> str:
    if has_legal_risk or has_safety_risk:
        return "executive"
    if impact_amount > 10000:
        return "director"
    if impact_amount > 1000:
        return "manager"
    return "autonomous"


def _compute_reorder_approval_tier(total_cost: float) -> str:
    if total_cost <= 10000:
        return "autonomous"
    elif total_cost <= 50000:
        return "manager"
    return "director"


def _compute_inventory_status(quantity_on_hand: int, reorder_point: int) -> str:
    if quantity_on_hand == 0:
        return "out_of_stock"
    elif quantity_on_hand <= reorder_point:
        return "low_stock"
    return "in_stock"


def _compute_sla_status(sla_deadline: datetime) -> str:
    now = _now()
    if sla_deadline < now:
        return "breached"
    remaining_minutes = (sla_deadline - now).total_seconds() / 60
    if remaining_minutes <= 60:
        return "at_risk"
    return "on_track"


def _paginate(items: list, page: int, page_size: int) -> dict:
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if page_size > 0 else 0
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


# ============== Invoice Services ==============
def _next_invoice_number(store: dict[str, Any]) -> str:
    count = len(store["invoices"])
    return f"INV-{count + 1:06d}"


def create_invoice(store: dict[str, Any], data: InvoiceCreate) -> dict:
    vendor = store["vendors"].get(data.vendor_id)
    if not vendor:
        return {"error": "Vendor not found"}
    
    if data.purchase_order_id:
        po = store["purchase_orders"].get(data.purchase_order_id)
        if not po:
            return {"error": "Purchase order not found"}
        if po["vendor_id"] != data.vendor_id:
            return {"error": "Purchase order belongs to different vendor"}
    
    record_id = str(uuid.uuid4())
    now = _now()
    approval_tier = _compute_invoice_approval_tier(data.amount)
    
    record = {
        "id": record_id,
        "invoice_number": _next_invoice_number(store),
        **data.model_dump(),
        "status": "pending_ocr",
        "approval_tier": approval_tier,
        "approval_status": None,
        "vendor_name": vendor["name"],
        "po_number": store["purchase_orders"].get(data.purchase_order_id, {}).get("po_number") if data.purchase_order_id else None,
        "ocr_confidence": None,
        "validation_score": None,
        "po_match_score": None,
        "duplicate_flag": False,
        "risk_score": None,
        "notes": None,
        "processed_at": None,
        "approved_at": None,
        "approved_by": None,
        "created_at": now,
        "updated_at": now,
    }
    store["invoices"][record_id] = record
    _create_audit_log(store, "invoice", record_id, "create", "system")
    return record


def get_invoice(store: dict[str, Any], invoice_id: str) -> Optional[dict]:
    record = store["invoices"].get(invoice_id)
    if record:
        vendor = store["vendors"].get(record["vendor_id"])
        record["vendor_name"] = vendor["name"] if vendor else None
        if record.get("purchase_order_id"):
            po = store["purchase_orders"].get(record["purchase_order_id"])
            record["po_number"] = po["po_number"] if po else None
    return record


def get_invoices(store: dict[str, Any], search: str = None, status: str = None,
                 approval_tier: str = None, vendor_id: str = None, min_amount: float = None,
                 max_amount: float = None, date_from: date = None, date_to: date = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["invoices"].values())
    
    for item in items:
        vendor = store["vendors"].get(item["vendor_id"])
        item["vendor_name"] = vendor["name"] if vendor else None
        if item.get("purchase_order_id"):
            po = store["purchase_orders"].get(item["purchase_order_id"])
            item["po_number"] = po["po_number"] if po else None
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("invoice_number", "")).lower()
                 or search_lower in str(i.get("vendor_name", "")).lower()]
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
    
    updates = data.model_dump(exclude_unset=True)
    for field, value in updates.items():
        record[field] = value
    
    if "amount" in updates:
        record["approval_tier"] = _compute_invoice_approval_tier(record["amount"])
    
    record["updated_at"] = _now()
    _create_audit_log(store, "invoice", invoice_id, "update", "system", changes=updates)
    return get_invoice(store, invoice_id)


def delete_invoice(store: dict[str, Any], invoice_id: str) -> bool:
    if invoice_id not in store["invoices"]:
        return False
    del store["invoices"][invoice_id]
    _create_audit_log(store, "invoice", invoice_id, "delete", "system")
    return True


def process_invoice(store: dict[str, Any], invoice_id: str) -> dict:
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return {"error": "Invoice not found"}
    
    execution = _create_pipeline_execution(store, "invoice", "invoice", invoice_id)
    
    invoice["status"] = "pending_validation"
    invoice["ocr_confidence"] = 0.95
    invoice["processed_at"] = _now()
    invoice["updated_at"] = _now()
    
    execution["status"] = "completed"
    execution["completed_at"] = _now()
    execution["duration_ms"] = 1500
    execution["tokens_used"] = 500
    execution["llm_model_used"] = "gpt-4"
    
    _create_audit_log(store, "invoice", invoice_id, "process", "agent")
    return execution


def approve_invoice(store: dict[str, Any], invoice_id: str, data: ApprovalAction) -> dict:
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return {"error": "Invoice not found"}
    if invoice["status"] != "pending_approval":
        return {"error": "Invoice is not pending approval"}
    
    invoice["status"] = "approved"
    invoice["approval_status"] = "approved"
    invoice["approved_at"] = _now()
    invoice["approved_by"] = data.approver_id
    if data.notes:
        invoice["notes"] = data.notes
    invoice["updated_at"] = _now()
    
    _create_audit_log(store, "invoice", invoice_id, "approve", "user", actor_id=data.approver_id)
    return get_invoice(store, invoice_id)


def reject_invoice(store: dict[str, Any], invoice_id: str, data: RejectionAction) -> dict:
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return {"error": "Invoice not found"}
    
    invoice["status"] = "rejected"
    invoice["approval_status"] = "rejected"
    invoice["notes"] = data.reason
    invoice["updated_at"] = _now()
    
    _create_audit_log(store, "invoice", invoice_id, "reject", "user", actor_id=data.rejector_id)
    return get_invoice(store, invoice_id)


# ============== Vendor Services ==============
def create_vendor(store: dict[str, Any], data: VendorCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "total_invoices": 0,
        "total_amount": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    store["vendors"][record_id] = record
    return record


def get_vendor(store: dict[str, Any], vendor_id: str) -> Optional[dict]:
    record = store["vendors"].get(vendor_id)
    if record:
        invoices = [i for i in store["invoices"].values() if i["vendor_id"] == vendor_id]
        record["total_invoices"] = len(invoices)
        record["total_amount"] = sum(i["amount"] for i in invoices)
    return record


def get_vendors(store: dict[str, Any], search: str = None, status: str = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store["vendors"].values())
    
    for item in items:
        invoices = [i for i in store["invoices"].values() if i["vendor_id"] == item["id"]]
        item["total_invoices"] = len(invoices)
        item["total_amount"] = sum(i["amount"] for i in invoices)
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()
                 or search_lower in str(i.get("email", "")).lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    return _paginate(items, page, page_size)


def update_vendor(store: dict[str, Any], vendor_id: str, data: VendorUpdate) -> Optional[dict]:
    record = store["vendors"].get(vendor_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return get_vendor(store, vendor_id)


def delete_vendor(store: dict[str, Any], vendor_id: str) -> bool:
    if vendor_id not in store["vendors"]:
        return False
    del store["vendors"][vendor_id]
    return True


# ============== Purchase Order Services ==============
def _next_po_number(store: dict[str, Any]) -> str:
    count = len(store["purchase_orders"])
    return f"PO-{count + 1:06d}"


def create_purchase_order(store: dict[str, Any], data: PurchaseOrderCreate) -> dict:
    vendor = store["vendors"].get(data.vendor_id)
    if not vendor:
        return {"error": "Vendor not found"}
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "po_number": _next_po_number(store),
        **data.model_dump(),
        "order_date": data.order_date or now.date(),
        "received_amount": 0.0,
        "status": "open",
        "vendor_name": vendor["name"],
        "created_at": now,
        "updated_at": now,
    }
    store["purchase_orders"][record_id] = record
    return record


def get_purchase_order(store: dict[str, Any], po_id: str) -> Optional[dict]:
    record = store["purchase_orders"].get(po_id)
    if record:
        vendor = store["vendors"].get(record["vendor_id"])
        record["vendor_name"] = vendor["name"] if vendor else None
    return record


def get_purchase_orders(store: dict[str, Any], search: str = None, status: str = None,
                        vendor_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["purchase_orders"].values())
    
    for item in items:
        vendor = store["vendors"].get(item["vendor_id"])
        item["vendor_name"] = vendor["name"] if vendor else None
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("po_number", "")).lower()
                 or search_lower in str(i.get("vendor_name", "")).lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if vendor_id:
        items = [i for i in items if i.get("vendor_id") == vendor_id]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    return _paginate(items, page, page_size)


def update_purchase_order(store: dict[str, Any], po_id: str, data: PurchaseOrderUpdate) -> Optional[dict]:
    record = store["purchase_orders"].get(po_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    if record["received_amount"] >= record["total_amount"]:
        record["status"] = "fully_received"
    elif record["received_amount"] > 0:
        record["status"] = "partially_received"
    
    record["updated_at"] = _now()
    return get_purchase_order(store, po_id)


def delete_purchase_order(store: dict[str, Any], po_id: str) -> bool:
    if po_id not in store["purchase_orders"]:
        return False
    del store["purchase_orders"][po_id]
    return True


# ============== Complaint Services ==============
def _next_ticket_number(store: dict[str, Any]) -> str:
    count = len(store["complaints"])
    return f"TKT-{count + 1:06d}"


def _get_sla_hours(tier: str) -> float:
    sla_map = {"autonomous": 1, "manager": 4, "director": 8, "executive": 24}
    return sla_map.get(tier, 4)


def create_complaint(store: dict[str, Any], data: ComplaintCreate) -> dict:
    customer = store["customers"].get(data.customer_id)
    if not customer:
        return {"error": "Customer not found"}
    
    record_id = str(uuid.uuid4())
    now = _now()
    approval_tier = _compute_complaint_approval_tier(
        data.impact_amount, data.has_legal_risk, data.has_safety_risk
    )
    sla_hours = _get_sla_hours(approval_tier)
    
    record = {
        "id": record_id,
        "ticket_number": _next_ticket_number(store),
        **data.model_dump(),
        "customer_name": customer["name"],
        "customer_email": customer["email"],
        "status": "new",
        "priority": "medium",
        "approval_tier": approval_tier,
        "sentiment_score": None,
        "sentiment_label": None,
        "intent_category": None,
        "root_cause": None,
        "resolution": None,
        "resolution_type": None,
        "compensation_amount": None,
        "assigned_to": None,
        "assigned_to_name": None,
        "sla_deadline": now + timedelta(hours=sla_hours),
        "first_response_at": None,
        "resolved_at": None,
        "csat_score": None,
        "notes": None,
        "salesforce_case_id": None,
        "created_at": now,
        "updated_at": now,
    }
    store["complaints"][record_id] = record
    _create_audit_log(store, "complaint", record_id, "create", "system")
    return record


def get_complaint(store: dict[str, Any], complaint_id: str) -> Optional[dict]:
    record = store["complaints"].get(complaint_id)
    if record:
        customer = store["customers"].get(record["customer_id"])
        record["customer_name"] = customer["name"] if customer else None
        record["customer_email"] = customer["email"] if customer else None
        if record.get("assigned_to"):
            user = store["users"].get(record["assigned_to"])
            record["assigned_to_name"] = user["name"] if user else None
    return record


def get_complaints(store: dict[str, Any], search: str = None, status: str = None,
                   priority: str = None, channel: str = None, approval_tier: str = None,
                   customer_id: str = None, date_from: date = None, date_to: date = None,
                   sort_by: str = "created_at", order: str = "desc",
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store["complaints"].values())
    
    for item in items:
        customer = store["customers"].get(item["customer_id"])
        item["customer_name"] = customer["name"] if customer else None
        item["customer_email"] = customer["email"] if customer else None
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("ticket_number", "")).lower()
                 or search_lower in str(i.get("subject", "")).lower()
                 or search_lower in str(i.get("customer_name", "")).lower()]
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
    
    updates = data.model_dump(exclude_unset=True)
    for field, value in updates.items():
        record[field] = value
    
    if "impact_amount" in updates or "has_legal_risk" in updates or "has_safety_risk" in updates:
        record["approval_tier"] = _compute_complaint_approval_tier(
            record["impact_amount"], record["has_legal_risk"], record["has_safety_risk"]
        )
    
    record["updated_at"] = _now()
    _create_audit_log(store, "complaint", complaint_id, "update", "system", changes=updates)
    return get_complaint(store, complaint_id)


def delete_complaint(store: dict[str, Any], complaint_id: str) -> bool:
    if complaint_id not in store["complaints"]:
        return False
    del store["complaints"][complaint_id]
    return True


def analyze_complaint(store: dict[str, Any], complaint_id: str) -> dict:
    complaint = store["complaints"].get(complaint_id)
    if not complaint:
        return {"error": "Complaint not found"}
    
    execution = _create_pipeline_execution(store, "complaint", "complaint", complaint_id)
    
    complaint["sentiment_score"] = -0.3
    complaint["sentiment_label"] = "negative"
    complaint["intent_category"] = "refund_request"
    complaint["status"] = "in_progress"
    complaint["first_response_at"] = _now()
    complaint["updated_at"] = _now()
    
    execution["status"] = "completed"
    execution["completed_at"] = _now()
    execution["duration_ms"] = 2000
    execution["tokens_used"] = 750
    execution["llm_model_used"] = "gpt-4"
    
    _create_audit_log(store, "complaint", complaint_id, "analyze", "agent")
    return execution


def resolve_complaint(store: dict[str, Any], complaint_id: str, data: ResolutionAction) -> dict:
    complaint = store["complaints"].get(complaint_id)
    if not complaint:
        return {"error": "Complaint not found"}
    
    complaint["status"] = "resolved"
    complaint["resolution"] = data.resolution_summary
    complaint["resolution_type"] = data.resolution_type
    complaint["compensation_amount"] = data.compensation_amount
    complaint["resolved_at"] = _now()
    complaint["updated_at"] = _now()
    
    _create_audit_log(store, "complaint", complaint_id, "update", "user", actor_id=data.resolver_id)
    return get_complaint(store, complaint_id)


def escalate_complaint(store: dict[str, Any], complaint_id: str, data: EscalationAction) -> dict:
    complaint = store["complaints"].get(complaint_id)
    if not complaint:
        return {"error": "Complaint not found"}
    
    tier_order = ["autonomous", "manager", "director", "executive"]
    current_idx = tier_order.index(complaint["approval_tier"])
    
    if data.target_tier:
        new_tier = data.target_tier
    else:
        new_tier = tier_order[min(current_idx + 1, len(tier_order) - 1)]
    
    complaint["approval_tier"] = new_tier
    complaint["status"] = "escalated"
    complaint["updated_at"] = _now()
    
    _create_approval_request(store, "complaint", complaint_id, complaint["ticket_number"],
                             new_tier, complaint["impact_amount"], "USD", data.reason)
    
    _create_audit_log(store, "complaint", complaint_id, "escalate", "system")
    return get_complaint(store, complaint_id)


# ============== Customer Services ==============
def create_customer(store: dict[str, Any], data: CustomerCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "total_complaints": 0,
        "avg_csat": None,
        "created_at": now,
        "updated_at": now,
    }
    store["customers"][record_id] = record
    return record


def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    record = store["customers"].get(customer_id)
    if record:
        complaints = [c for c in store["complaints"].values() if c["customer_id"] == customer_id]
        record["total_complaints"] = len(complaints)
        csat_scores = [c["csat_score"] for c in complaints if c.get("csat_score")]
        record["avg_csat"] = sum(csat_scores) / len(csat_scores) if csat_scores else None
    return record


def get_customers(store: dict[str, Any], search: str = None, tier: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["customers"].values())
    
    for item in items:
        complaints = [c for c in store["complaints"].values() if c["customer_id"] == item["id"]]
        item["total_complaints"] = len(complaints)
        csat_scores = [c["csat_score"] for c in complaints if c.get("csat_score")]
        item["avg_csat"] = sum(csat_scores) / len(csat_scores) if csat_scores else None
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()
                 or search_lower in str(i.get("email", "")).lower()
                 or search_lower in str(i.get("company", "")).lower()]
    if tier:
        items = [i for i in items if i.get("tier") == tier]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    return _paginate(items, page, page_size)


def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdate) -> Optional[dict]:
    record = store["customers"].get(customer_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return get_customer(store, customer_id)


def delete_customer(store: dict[str, Any], customer_id: str) -> bool:
    if customer_id not in store["customers"]:
        return False
    del store["customers"][customer_id]
    return True


# ============== Supply Chain Event Services ==============
def create_supply_chain_event(store: dict[str, Any], data: SupplyChainEventCreate) -> dict:
    if data.shipment_id and data.shipment_id not in store["shipments"]:
        return {"error": "Shipment not found"}
    if data.inventory_item_id and data.inventory_item_id not in store["inventory_items"]:
        return {"error": "Inventory item not found"}
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "event_data": data.event_data or {},
        "status": "pending",
        "anomaly_score": None,
        "predicted_impact": None,
        "recommended_action": None,
        "processed_at": None,
        "created_at": now,
    }
    store["supply_chain_events"][record_id] = record
    _create_audit_log(store, "supply_chain_event", record_id, "create", "system")
    return record


def get_supply_chain_event(store: dict[str, Any], event_id: str) -> Optional[dict]:
    return store["supply_chain_events"].get(event_id)


def get_supply_chain_events(store: dict[str, Any], search: str = None, event_type: str = None,
                            status: str = None, shipment_id: str = None, date_from: date = None,
                            date_to: date = None, sort_by: str = "created_at", order: str = "desc",
                            page: int = 1, page_size: int = 20) -> dict:
    items = list(store["supply_chain_events"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("source_system", "")).lower()
                 or search_lower in str(i.get("location", "")).lower()]
    if event_type:
        items = [i for i in items if i.get("event_type") == event_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    if shipment_id:
        items = [i for i in items if i.get("shipment_id") == shipment_id]
    if date_from:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= date_to]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    return _paginate(items, page, page_size)


def delete_supply_chain_event(store: dict[str, Any], event_id: str) -> bool:
    if event_id not in store["supply_chain_events"]:
        return False
    del store["supply_chain_events"][event_id]
    return True


# ============== Shipment Services ==============
def _next_shipment_number(store: dict[str, Any]) -> str:
    count = len(store["shipments"])
    return f"SHP-{count + 1:06d}"


def create_shipment(store: dict[str, Any], data: ShipmentCreate) -> dict:
    supplier = store["suppliers"].get(data.supplier_id)
    if not supplier:
        return {"error": "Supplier not found"}
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "shipment_number": _next_shipment_number(store),
        **data.model_dump(),
        "supplier_name": supplier["name"],
        "current_location": None,
        "status": "pending",
        "actual_arrival": None,
        "delay_days": None,
        "delay_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store["shipments"][record_id] = record
    return record


def get_shipment(store: dict[str, Any], shipment_id: str) -> Optional[dict]:
    record = store["shipments"].get(shipment_id)
    if record:
        supplier = store["suppliers"].get(record["supplier_id"])
        record["supplier_name"] = supplier["name"] if supplier else None
        
        now = _now()
        if record["status"] == "delayed" and record["estimated_arrival"]:
            delay = (now - record["estimated_arrival"]).days
            record["delay_days"] = max(0, delay)
        elif record.get("actual_arrival") and record["estimated_arrival"]:
            delay = (record["actual_arrival"] - record["estimated_arrival"]).days
            record["delay_days"] = max(0, delay)
    return record


def get_shipments(store: dict[str, Any], search: str = None, status: str = None,
                  supplier_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["shipments"].values())
    
    for item in items:
        supplier = store["suppliers"].get(item["supplier_id"])
        item["supplier_name"] = supplier["name"] if supplier else None
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("shipment_number", "")).lower()
                 or search_lower in str(i.get("tracking_number", "")).lower()
                 or search_lower in str(i.get("supplier_name", "")).lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if supplier_id:
        items = [i for i in items if i.get("supplier_id") == supplier_id]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    return _paginate(items, page, page_size)


def update_shipment(store: dict[str, Any], shipment_id: str, data: ShipmentUpdate) -> Optional[dict]:
    record = store["shipments"].get(shipment_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return get_shipment(store, shipment_id)


def delete_shipment(store: dict[str, Any], shipment_id: str) -> bool:
    if shipment_id not in store["shipments"]:
        return False
    del store["shipments"][shipment_id]
    return True


# ============== Inventory Item Services ==============
def create_inventory_item(store: dict[str, Any], data: InventoryItemCreate) -> dict:
    supplier = store["suppliers"].get(data.supplier_id)
    if not supplier:
        return {"error": "Supplier not found"}
    
    for item in store["inventory_items"].values():
        if item["sku"] == data.sku:
            return {"error": "SKU already exists"}
    
    record_id = str(uuid.uuid4())
    now = _now()
    status = _compute_inventory_status(data.quantity_on_hand, data.reorder_point)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "supplier_name": supplier["name"],
        "quantity_available": data.quantity_on_hand - data.quantity_reserved,
        "total_value": data.quantity_on_hand * data.unit_cost,
        "status": status,
        "last_reorder_date": None,
        "created_at": now,
        "updated_at": now,
    }
    store["inventory_items"][record_id] = record
    return record


def get_inventory_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    record = store["inventory_items"].get(item_id)
    if record:
        supplier = store["suppliers"].get(record["supplier_id"])
        record["supplier_name"] = supplier["name"] if supplier else None
        record["quantity_available"] = record["quantity_on_hand"] - record["quantity_reserved"]
        record["total_value"] = record["quantity_on_hand"] * record["unit_cost"]
    return record


def get_inventory_items(store: dict[str, Any], search: str = None, status: str = None,
                        supplier_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["inventory_items"].values())
    
    for item in items:
        supplier = store["suppliers"].get(item["supplier_id"])
        item["supplier_name"] = supplier["name"] if supplier else None
        item["quantity_available"] = item["quantity_on_hand"] - item["quantity_reserved"]
        item["total_value"] = item["quantity_on_hand"] * item["unit_cost"]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("sku", "")).lower()
                 or search_lower in str(i.get("name", "")).lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if supplier_id:
        items = [i for i in items if i.get("supplier_id") == supplier_id]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    return _paginate(items, page, page_size)


def update_inventory_item(store: dict[str, Any], item_id: str, data: InventoryItemUpdate) -> Optional[dict]:
    record = store["inventory_items"].get(item_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    if "status" not in data.model_dump(exclude_unset=True):
        record["status"] = _compute_inventory_status(record["quantity_on_hand"], record["reorder_point"])
    
    record["quantity_available"] = record["quantity_on_hand"] - record["quantity_reserved"]
    record["total_value"] = record["quantity_on_hand"] * record["unit_cost"]
    record["updated_at"] = _now()
    return get_inventory_item(store, item_id)


def delete_inventory_item(store: dict[str, Any], item_id: str) -> bool:
    if item_id not in store["inventory_items"]:
        return False
    del store["inventory_items"][item_id]
    return True


def trigger_reorder(store: dict[str, Any], item_id: str, data: ReorderRequest) -> dict:
    item = store["inventory_items"].get(item_id)
    if not item:
        return {"error": "Inventory item not found"}
    
    supplier_id = data.supplier_id or item["supplier_id"]
    supplier = store["suppliers"].get(supplier_id)
    if not supplier:
        return {"error": "Supplier not found"}
    
    total_cost = data.quantity * item["unit_cost"]
    approval_tier = _compute_reorder_approval_tier(total_cost)
    
    record_id = str(uuid.uuid4())
    now = _now()
    lead_time = supplier["lead_time_days"] if data.urgency == "normal" else max(1, supplier["lead_time_days"] // 2)
    
    record = {
        "id": record_id,
        "inventory_item_id": item_id,
        "quantity": data.quantity,
        "total_cost": total_cost,
        "supplier_id": supplier_id,
        "supplier_name": supplier["name"],
        "approval_tier": approval_tier,
        "status": "pending_approval" if approval_tier != "autonomous" else "approved",
        "expected_delivery": (now + timedelta(days=lead_time)).date(),
        "created_at": now,
    }
    store["reorders"][record_id] = record
    
    item["status"] = "reorder_pending"
    item["last_reorder_date"] = now.date()
    item["updated_at"] = now
    
    if approval_tier != "autonomous":
        _create_approval_request(store, "reorder", record_id, item["sku"],
                                 approval_tier, total_cost, "USD", f"Reorder for {item['name']}")
    
    return record


# ============== Supplier Services ==============
def create_supplier(store: dict[str, Any], data: SupplierCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "total_shipments": 0,
        "on_time_delivery_rate": None,
        "created_at": now,
        "updated_at": now,
    }
    store["suppliers"][record_id] = record
    return record


def get_supplier(store: dict[str, Any], supplier_id: str) -> Optional[dict]:
    record = store["suppliers"].get(supplier_id)
    if record:
        shipments = [s for s in store["shipments"].values() if s["supplier_id"] == supplier_id]
        record["total_shipments"] = len(shipments)
        delivered = [s for s in shipments if s["status"] == "delivered"]
        on_time = [s for s in delivered if s.get("actual_arrival") and s.get("estimated_arrival")
                   and s["actual_arrival"] <= s["estimated_arrival"]]
        record["on_time_delivery_rate"] = (len(on_time) / len(delivered) * 100) if delivered else None
    return record


def get_suppliers(store: dict[str, Any], search: str = None, status: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["suppliers"].values())
    
    for item in items:
        shipments = [s for s in store["shipments"].values() if s["supplier_id"] == item["id"]]
        item["total_shipments"] = len(shipments)
        delivered = [s for s in shipments if s["status"] == "delivered"]
        on_time = [s for s in delivered if s.get("actual_arrival") and s.get("estimated_arrival")
                   and s["actual_arrival"] <= s["estimated_arrival"]]
        item["on_time_delivery_rate"] = (len(on_time) / len(delivered) * 100) if delivered else None
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()
                 or search_lower in str(i.get("email", "")).lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    return _paginate(items, page, page_size)


def update_supplier(store: dict[str, Any], supplier_id: str, data: SupplierUpdate) -> Optional[dict]:
    record = store["suppliers"].get(supplier_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return get_supplier(store, supplier_id)


def delete_supplier(store: dict[str, Any], supplier_id: str) -> bool:
    if supplier_id not in store["suppliers"]:
        return False
    del store["suppliers"][supplier_id]
    return True


# ============== Pipeline Execution Services ==============
def _create_pipeline_execution(store: dict[str, Any], pipeline_type: str,
                               entity_type: str, entity_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "pipeline_type": pipeline_type,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "status": "running",
        "current_step": "initialization",
        "steps_completed": [],
        "error_message": None,
        "llm_model_used": None,
        "tokens_used": None,
        "duration_ms": None,
        "started_at": now,
        "completed_at": None,
        "created_at": now,
    }
    store["pipeline_executions"][record_id] = record
    return record


def get_pipeline_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    return store["pipeline_executions"].get(execution_id)


def get_pipeline_executions(store: dict[str, Any], pipeline_type: str = None, status: str = None,
                            entity_id: str = None, date_from: date = None, date_to: date = None,
                            sort_by: str = "created_at", order: str = "desc",
                            page: int = 1, page_size: int = 20) -> dict:
    items = list(store["pipeline_executions"].values())
    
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


def cancel_pipeline_execution(store: dict[str, Any], execution_id: str) -> dict:
    record = store["pipeline_executions"].get(execution_id)
    if not record:
        return {"error": "Pipeline execution not found"}
    if record["status"] not in ["pending", "running"]:
        return {"error": "Can only cancel pending or running executions"}
    
    record["status"] = "cancelled"
    record["completed_at"] = _now()
    return record


# ============== Approval Request Services ==============
def _next_approval_number(store: dict[str, Any]) -> str:
    count = len(store["approval_requests"])
    return f"APR-{count + 1:06d}"


def _create_approval_request(store: dict[str, Any], entity_type: str, entity_id: str,
                             entity_reference: str, tier: str, amount: float,
                             currency: str, reason: str) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    sla_hours = _get_sla_hours(tier)
    
    record = {
        "id": record_id,
        "request_number": _next_approval_number(store),
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_reference": entity_reference,
        "tier": tier,
        "status": "pending",
        "amount": amount,
        "currency": currency,
        "reason": reason,
        "risk_score": None,
        "assignee_id": None,
        "assignee_name": None,
        "sla_deadline": now + timedelta(hours=sla_hours),
        "sla_status": "on_track",
        "decision_notes": None,
        "decided_by": None,
        "decided_at": None,
        "escalated_from": None,
        "created_at": now,
        "updated_at": now,
    }
    store["approval_requests"][record_id] = record
    return record


def get_approval_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    record = store["approval_requests"].get(request_id)
    if record:
        record["sla_status"] = _compute_sla_status(record["sla_deadline"])
        if record.get("assignee_id"):
            user = store["users"].get(record["assignee_id"])
            record["assignee_name"] = user["name"] if user else None
    return record


def get_approval_requests(store: dict[str, Any], entity_type: str = None, status: str = None,
                          tier: str = None, assignee_id: str = None, sla_status: str = None,
                          sort_by: str = "sla_deadline", order: str = "asc",
                          page: int = 1, page_size: int = 20) -> dict:
    items = list(store["approval_requests"].values())
    
    for item in items:
        item["sla_status"] = _compute_sla_status(item["sla_deadline"])
        if item.get("assignee_id"):
            user = store["users"].get(item["assignee_id"])
            item["assignee_name"] = user["name"] if user else None
    
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    if tier:
        items = [i for i in items if i.get("tier") == tier]
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    if sla_status:
        items = [i for i in items if i.get("sla_status") == sla_status]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    return _paginate(items, page, page_size)


def approve_request(store: dict[str, Any], request_id: str, data: ApprovalAction) -> dict:
    record = store["approval_requests"].get(request_id)
    if not record:
        return {"error": "Approval request not found"}
    if record["status"] != "pending":
        return {"error": "Request is not pending"}
    
    record["status"] = "approved"
    record["decided_by"] = data.approver_id
    record["decided_at"] = _now()
    record["decision_notes"] = data.notes
    record["updated_at"] = _now()
    
    _create_audit_log(store, "approval_request", request_id, "approve", "user", actor_id=data.approver_id)
    return get_approval_request(store, request_id)


def reject_request(store: dict[str, Any], request_id: str, data: RejectionAction) -> dict:
    record = store["approval_requests"].get(request_id)
    if not record:
        return {"error": "Approval request not found"}
    if record["status"] != "pending":
        return {"error": "Request is not pending"}
    
    record["status"] = "rejected"
    record["decided_by"] = data.rejector_id
    record["decided_at"] = _now()
    record["decision_notes"] = data.reason
    record["updated_at"] = _now()
    
    _create_audit_log(store, "approval_request", request_id, "reject", "user", actor_id=data.rejector_id)
    return get_approval_request(store, request_id)


def escalate_request(store: dict[str, Any], request_id: str, data: EscalationAction) -> dict:
    record = store["approval_requests"].get(request_id)
    if not record:
        return {"error": "Approval request not found"}
    
    tier_order = ["manager", "director", "executive"]
    current_idx = tier_order.index(record["tier"]) if record["tier"] in tier_order else 0
    new_tier = data.target_tier or tier_order[min(current_idx + 1, len(tier_order) - 1)]
    
    record["status"] = "escalated"
    record["updated_at"] = _now()
    
    new_request = _create_approval_request(
        store, record["entity_type"], record["entity_id"],
        record["entity_reference"], new_tier, record["amount"],
        record["currency"], data.reason
    )
    new_request["escalated_from"] = request_id
    
    _create_audit_log(store, "approval_request", request_id, "escalate", "system")
    return get_approval_request(store, new_request["id"])


# ============== Audit Log Services ==============
def _create_audit_log(store: dict[str, Any], entity_type: str, entity_id: str,
                      action: str, actor_type: str, actor_id: str = None,
                      changes: dict = None, metadata: dict = None) -> dict:
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "action": action,
        "actor_type": actor_type,
        "actor_id": actor_id,
        "actor_name": None,
        "changes": changes,
        "metadata": metadata,
        "ip_address": None,
        "created_at": _now(),
    }
    if actor_id and actor_type == "user":
        user = store["users"].get(actor_id)
        record["actor_name"] = user["name"] if user else None
    store["audit_logs"][record_id] = record
    return record


def get_audit_log(store: dict[str, Any], log_id: str) -> Optional[dict]:
    return store["audit_logs"].get(log_id)


def get_audit_logs(store: dict[str, Any], entity_type: str = None, entity_id: str = None,
                   action: str = None, actor_type: str = None, date_from: date = None,
                   date_to: date = None, page: int = 1, page_size: int = 50) -> dict:
    items = list(store["audit_logs"].values())
    
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    if action:
        items = [i for i in items if i.get("action") == action]
    if actor_type:
        items = [i for i in items if i.get("actor_type") == actor_type]
    if date_from:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= date_to]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    return _paginate(items, page, page_size)


# ============== Prompt Template Services ==============
def create_prompt_template(store: dict[str, Any], data: PromptTemplateCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "input_variables": data.input_variables or [],
        "version": 1,
        "created_at": now,
        "updated_at": now,
    }
    store["prompt_templates"][record_id] = record
    return record


def get_prompt_template(store: dict[str, Any], template_id: str) -> Optional[dict]:
    return store["prompt_templates"].get(template_id)


def get_prompt_templates(store: dict[str, Any], pipeline_type: str = None, task_type: str = None,
                         is_active: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["prompt_templates"].values())
    
    if pipeline_type:
        items = [i for i in items if i.get("pipeline_type") == pipeline_type]
    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    return _paginate(items, page, page_size)


def update_prompt_template(store: dict[str, Any], template_id: str, data: PromptTemplateUpdate) -> Optional[dict]:
    record = store["prompt_templates"].get(template_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["version"] += 1
    record["updated_at"] = _now()
    return record


def delete_prompt_template(store: dict[str, Any], template_id: str) -> bool:
    if template_id not in store["prompt_templates"]:
        return False
    del store["prompt_templates"][template_id]
    return True


# ============== Escalation Rule Services ==============
def create_escalation_rule(store: dict[str, Any], data: EscalationRuleCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "times_triggered": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["escalation_rules"][record_id] = record
    return record


def get_escalation_rule(store: dict[str, Any], rule_id: str) -> Optional[dict]:
    return store["escalation_rules"].get(rule_id)


def get_escalation_rules(store: dict[str, Any], pipeline_type: str = None, is_active: bool = None,
                         page: int = 1, page_size: int = 20) -> dict:
    items = list(store["escalation_rules"].values())
    
    if pipeline_type:
        items = [i for i in items if i.get("pipeline_type") == pipeline_type]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("priority", 100))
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


# ============== Integration Services ==============
def create_integration(store: dict[str, Any], data: IntegrationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "system_type": data.system_type,
        "description": data.description,
        "connection_config": data.connection_config.model_dump() if data.connection_config else None,
        "sync_config": data.sync_config.model_dump() if data.sync_config else None,
        "status": "inactive",
        "last_sync_at": None,
        "last_sync_status": None,
        "last_error": None,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now,
    }
    store["integrations"][record_id] = record
    return record


def get_integration(store: dict[str, Any], integration_id: str) -> Optional[dict]:
    return store["integrations"].get(integration_id)


def get_integrations(store: dict[str, Any], system_type: str = None, status: str = None,
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store["integrations"].values())
    
    if system_type:
        items = [i for i in items if i.get("system_type") == system_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    return _paginate(items, page, page_size)


def update_integration(store: dict[str, Any], integration_id: str, data: IntegrationUpdate) -> Optional[dict]:
    record = store["integrations"].get(integration_id)
    if not record:
        return None
    
    updates = data.model_dump(exclude_unset=True)
    if "connection_config" in updates and updates["connection_config"]:
        updates["connection_config"] = updates["connection_config"].model_dump() if hasattr(updates["connection_config"], 'model_dump') else updates["connection_config"]
    if "sync_config" in updates and updates["sync_config"]:
        updates["sync_config"] = updates["sync_config"].model_dump() if hasattr(updates["sync_config"], 'model_dump') else updates["sync_config"]
    
    for field, value in updates.items():
        record[field] = value
    record["updated_at"] = _now()
    return record


def delete_integration(store: dict[str, Any], integration_id: str) -> bool:
    if integration_id not in store["integrations"]:
        return False
    del store["integrations"][integration_id]
    return True


def test_integration(store: dict[str, Any], integration_id: str) -> dict:
    record = store["integrations"].get(integration_id)
    if not record:
        return {"error": "Integration not found"}
    
    return {
        "success": True,
        "response_time_ms": 150,
        "message": "Connection successful",
        "details": {"api_version": "1.0", "server_status": "healthy"}
    }


def trigger_integration_sync(store: dict[str, Any], integration_id: str) -> dict:
    record = store["integrations"].get(integration_id)
    if not record:
        return {"error": "Integration not found"}
    
    sync_id = str(uuid.uuid4())
    now = _now()
    record["last_sync_at"] = now
    record["last_sync_status"] = "success"
    record["status"] = "active"
    record["updated_at"] = now
    
    return {
        "sync_id": sync_id,
        "status": "started",
        "message": "Sync initiated successfully",
        "started_at": now
    }


# ============== User Services ==============
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_active": True,
        "pending_approvals": 0,
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return record


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    record = store["users"].get(user_id)
    if record:
        pending = [a for a in store["approval_requests"].values()
                   if a.get("assignee_id") == user_id and a["status"] == "pending"]
        record["pending_approvals"] = len(pending)
    return record


def get_users(store: dict[str, Any], search: str = None, role: str = None,
              is_active: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["users"].values())
    
    for item in items:
        pending = [a for a in store["approval_requests"].values()
                   if a.get("assignee_id") == item["id"] and a["status"] == "pending"]
        item["pending_approvals"] = len(pending)
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()
                 or search_lower in str(i.get("email", "")).lower()]
    if role:
        items = [i for i in items if i.get("role") == role]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    return _paginate(items, page, page_size)


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return get_user(store, user_id)


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    record = store["users"].get(user_id)
    if not record:
        return False
    record["is_active"] = False
    record["updated_at"] = _now()
    return True


# ============== Dashboard Services ==============
def get_dashboard_metrics(store: dict[str, Any], pipeline_type: str = None, period: str = "today") -> dict:
    invoices = list(store["invoices"].values())
    complaints = list(store["complaints"].values())
    events = list(store["supply_chain_events"].values())
    executions = list(store["pipeline_executions"].values())
    items = list(store["inventory_items"].values())
    
    invoice_metrics = None
    complaint_metrics = None
    supply_chain_metrics = None
    
    if not pipeline_type or pipeline_type in ["invoice", "all"]:
        processed = [i for i in invoices if i["status"] not in ["pending_ocr"]]
        autonomous = [i for i in processed if i["approval_tier"] == "autonomous"]
        pending = [i for i in invoices if i["status"] == "pending_approval"]
        invoice_execs = [e for e in executions if e["pipeline_type"] == "invoice" and e["status"] == "completed"]
        avg_time = sum(e.get("duration_ms", 0) for e in invoice_execs) / len(invoice_execs) / 60000 if invoice_execs else 0
        invoice_tokens = sum(e.get("tokens_used", 0) for e in invoice_execs)
        
        invoice_metrics = {
            "total_processed": len(processed),
            "autonomous_rate": len(autonomous) / len(processed) * 100 if processed else 0,
            "avg_processing_time_minutes": avg_time,
            "accuracy_rate": 95.0,
            "pending_approval": len(pending),
            "total_amount_processed": sum(i["amount"] for i in processed)
        }
    
    if not pipeline_type or pipeline_type in ["complaint", "all"]:
        resolved = [c for c in complaints if c["status"] in ["resolved", "closed"]]
        tier1_resolved = [c for c in resolved if c["approval_tier"] == "autonomous"]
        escalated = [c for c in complaints if c["status"] == "escalated"]
        open_complaints = [c for c in complaints if c["status"] not in ["resolved", "closed"]]
        csat_scores = [c["csat_score"] for c in complaints if c.get("csat_score")]
        complaint_execs = [e for e in executions if e["pipeline_type"] == "complaint" and e["status"] == "completed"]
        complaint_tokens = sum(e.get("tokens_used", 0) for e in complaint_execs)
        
        first_response_times = []
        for c in complaints:
            if c.get("first_response_at") and c.get("created_at"):
                delta = (c["first_response_at"] - c["created_at"]).total_seconds() / 60
                first_response_times.append(delta)
        
        complaint_metrics = {
            "total_received": len(complaints),
            "tier1_resolution_rate": len(tier1_resolved) / len(resolved) * 100 if resolved else 0,
            "avg_first_response_minutes": sum(first_response_times) / len(first_response_times) if first_response_times else 0,
            "avg_csat": sum(csat_scores) / len(csat_scores) if csat_scores else 0,
            "escalation_rate": len(escalated) / len(complaints) * 100 if complaints else 0,
            "open_complaints": len(open_complaints)
        }
    
    if not pipeline_type or pipeline_type in ["supply_chain", "all"]:
        anomalies = [e for e in events if e["event_type"] == "anomaly_detected"]
        supply_execs = [e for e in executions if e["pipeline_type"] == "supply_chain" and e["status"] == "completed"]
        supply_tokens = sum(e.get("tokens_used", 0) for e in supply_execs)
        reorders = list(store["reorders"].values())
        auto_reorders = [r for r in reorders if r["approval_tier"] == "autonomous"]
        below_reorder = [i for i in items if i["quantity_on_hand"] <= i["reorder_point"]]
        
        supply_chain_metrics = {
            "events_processed": len(events),
            "anomalies_detected": len(anomalies),
            "predictive_accuracy": 88.5,
            "autonomous_reorder_rate": len(auto_reorders) / len(reorders) * 100 if reorders else 0,
            "avg_detection_time_minutes": 5.0,
            "items_below_reorder": len(below_reorder)
        }
    
    invoice_execs = [e for e in executions if e["pipeline_type"] == "invoice"]
    complaint_execs = [e for e in executions if e["pipeline_type"] == "complaint"]
    supply_execs = [e for e in executions if e["pipeline_type"] == "supply_chain"]
    
    token_usage = {
        "total_tokens": sum(e.get("tokens_used", 0) for e in executions),
        "invoice_tokens": sum(e.get("tokens_used", 0) for e in invoice_execs),
        "complaint_tokens": sum(e.get("tokens_used", 0) for e in complaint_execs),
        "supply_chain_tokens": sum(e.get("tokens_used", 0) for e in supply_execs)
    }
    
    return {
        "period": period,
        "invoice_metrics": invoice_metrics,
        "complaint_metrics": complaint_metrics,
        "supply_chain_metrics": supply_chain_metrics,
        "token_usage": token_usage
    }


def get_sla_status(store: dict[str, Any], pipeline_type: str = None) -> dict:
    requests = list(store["approval_requests"].values())
    requests = [r for r in requests if r["status"] == "pending"]
    
    if pipeline_type and pipeline_type != "all":
        entity_type_map = {"invoice": "invoice", "complaint": "complaint", "supply_chain": "reorder"}
        et = entity_type_map.get(pipeline_type)
        if et:
            requests = [r for r in requests if r["entity_type"] == et]
    
    now = _now()
    on_track = 0
    at_risk = 0
    breached = 0
    sla_items = []
    
    for r in requests:
        status = _compute_sla_status(r["sla_deadline"])
        if status == "on_track":
            on_track += 1
        elif status == "at_risk":
            at_risk += 1
        else:
            breached += 1
        
        remaining = int((r["sla_deadline"] - now).total_seconds() / 60)
        sla_items.append({
            "id": r["id"],
            "entity_type": r["entity_type"],
            "reference": r["entity_reference"],
            "tier": r["tier"],
            "sla_deadline": r["sla_deadline"],
            "time_remaining_minutes": remaining,
            "status": status
        })
    
    sla_items.sort(key=lambda x: x["time_remaining_minutes"])
    
    return {
        "on_track": on_track,
        "at_risk": at_risk,
        "breached": breached,
        "items": sla_items[:20]
    }


# ============== Seed Data ==============
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["vendors"]:
        return
    
    now = _now()
    
    # Create Users
    users_data = [
        {"email": "john.manager@company.com", "name": "John Smith", "role": "manager", "department": "Finance", "approval_limit": 25000},
        {"email": "sarah.director@company.com", "name": "Sarah Johnson", "role": "director", "department": "Operations", "approval_limit": 100000},
        {"email": "mike.executive@company.com", "name": "Mike Williams", "role": "executive", "department": "Executive", "approval_limit": 500000},
        {"email": "emily.analyst@company.com", "name": "Emily Davis", "role": "analyst", "department": "Analytics"},
    ]
    user_ids = []
    for u in users_data:
        user = create_user(store, UserCreate(**u))
        user_ids.append(user["id"])
    
    # Create Vendors
    vendors_data = [
        {"name": "TechSupply Corp", "email": "billing@techsupply.com", "phone": "+1-555-0101", "address": "123 Tech Way, San Jose, CA", "tax_id": "12-3456789", "payment_terms": 30},
        {"name": "Office Solutions Inc", "email": "accounts@officesolutions.com", "phone": "+1-555-0102", "address": "456 Business Park, Austin, TX", "tax_id": "98-7654321", "payment_terms": 45},
        {"name": "Global Parts Ltd", "email": "finance@globalparts.com", "phone": "+1-555-0103", "address": "789 Industrial Ave, Detroit, MI", "tax_id": "45-6789012", "payment_terms": 30},
    ]
    vendor_ids = []
    for v in vendors_data:
        vendor = create_vendor(store, VendorCreate(**v))
        vendor_ids.append(vendor["id"])
    
    # Create Suppliers
    suppliers_data = [
        {"name": "Pacific Logistics", "email": "orders@pacificlogistics.com", "phone": "+1-555-0201", "address": "100 Port Way, Long Beach, CA", "country": "USA", "lead_time_days": 7, "reliability_score": 92.5},
        {"name": "European Components GmbH", "email": "sales@eurocomponents.de", "phone": "+49-555-0202", "address": "200 Industrial Strasse, Munich", "country": "Germany", "lead_time_days": 14, "reliability_score": 88.0},
        {"name": "Asian Manufacturing Co", "email": "export@asianmfg.cn", "phone": "+86-555-0203", "address": "300 Factory Road, Shenzhen", "country": "China", "lead_time_days": 21, "reliability_score": 85.5},
    ]
    supplier_ids = []
    for s in suppliers_data:
        supplier = create_supplier(store, SupplierCreate(**s))
        supplier_ids.append(supplier["id"])
    
    # Create Customers
    customers_data = [
        {"name": "Acme Corporation", "email": "support@acme.com", "phone": "+1-555-0301", "company": "Acme Corp", "tier": "enterprise"},
        {"name": "StartupXYZ", "email": "hello@startupxyz.io", "phone": "+1-555-0302", "company": "StartupXYZ Inc", "tier": "premium"},
        {"name": "Local Business LLC", "email": "info@localbiz.com", "phone": "+1-555-0303", "company": "Local Business", "tier": "standard"},
    ]
    customer_ids = []
    for c in customers_data:
        customer = create_customer(store, CustomerCreate(**c))
        customer_ids.append(customer["id"])
    
    # Create Purchase Orders
    po_data = [
        {"vendor_id": vendor_ids[0], "total_amount": 15000.00, "currency": "USD", "order_date": (now - timedelta(days=30)).date(), "expected_delivery_date": (now - timedelta(days=10)).date(), "description": "Q4 Tech Equipment Order"},
        {"vendor_id": vendor_ids[1], "total_amount": 8500.00, "currency": "USD", "order_date": (now - timedelta(days=20)).date(), "expected_delivery_date": (now + timedelta(days=5)).date(), "description": "Office Supplies Bulk Order"},
    ]
    po_ids = []
    for po in po_data:
        order = create_purchase_order(store, PurchaseOrderCreate(**po))
        po_ids.append(order["id"])
    
    # Create Invoices
    invoices_data = [
        {"vendor_id": vendor_ids[0], "purchase_order_id": po_ids[0], "amount": 15000.00, "currency": "USD", "invoice_date": (now - timedelta(days=5)).date(), "due_date": (now + timedelta(days=25)).date(), "description": "Tech Equipment - Invoice 1"},
        {"vendor_id": vendor_ids[1], "amount": 3500.00, "currency": "USD", "invoice_date": (now - timedelta(days=3)).date(), "due_date": (now + timedelta(days=27)).date(), "description": "Office Supplies Order"},
        {"vendor_id": vendor_ids[2], "amount": 75000.00, "currency": "USD", "invoice_date": now.date(), "due_date": (now + timedelta(days=30)).date(), "description": "Large Parts Order - Q1"},
        {"vendor_id": vendor_ids[0], "amount": 2500.00, "currency": "USD", "invoice_date": (now - timedelta(days=1)).date(), "due_date": (now + timedelta(days=29)).date(), "description": "Maintenance Services"},
    ]
    for inv in invoices_data:
        create_invoice(store, InvoiceCreate(**inv))
    
    # Create Inventory Items
    inventory_data = [
        {"sku": "WIDGET-001", "name": "Standard Widget", "description": "High-quality standard widget", "supplier_id": supplier_ids[0], "quantity_on_hand": 500, "quantity_reserved": 50, "reorder_point": 100, "reorder_quantity": 200, "unit_cost": 25.00, "lead_time_days": 7, "location": "Warehouse A"},
        {"sku": "GADGET-002", "name": "Premium Gadget", "description": "Premium gadget with advanced features", "supplier_id": supplier_ids[1], "quantity_on_hand": 75, "quantity_reserved": 25, "reorder_point": 50, "reorder_quantity": 100, "unit_cost": 150.00, "lead_time_days": 14, "location": "Warehouse B"},
        {"sku": "COMP-003", "name": "Electronic Component", "description": "Essential electronic component", "supplier_id": supplier_ids[2], "quantity_on_hand": 25, "quantity_reserved": 10, "reorder_point": 50, "reorder_quantity": 150, "unit_cost": 45.00, "lead_time_days": 21, "location": "Warehouse C"},
    ]
    inventory_ids = []
    for item in inventory_data:
        inv_item = create_inventory_item(store, InventoryItemCreate(**item))
        inventory_ids.append(inv_item["id"])
    
    # Create Shipments
    shipments_data = [
        {"supplier_id": supplier_ids[0], "tracking_number": "TRK123456789", "carrier": "FedEx", "origin": "Long Beach, CA", "destination": "Chicago, IL", "estimated_arrival": now + timedelta(days=3), "contents_description": "Standard Widgets - 200 units", "total_value": 5000.00},
        {"supplier_id": supplier_ids[1], "tracking_number": "TRK987654321", "carrier": "DHL", "origin": "Munich, Germany", "destination": "New York, NY", "estimated_arrival": now + timedelta(days=10), "contents_description": "Premium Gadgets - 50 units", "total_value": 7500.00},
    ]
    shipment_ids = []
    for ship in shipments_data:
        shipment = create_shipment(store, ShipmentCreate(**ship))
        shipment_ids.append(shipment["id"])
    
    # Create Complaints
    complaints_data = [
        {"customer_id": customer_ids[0], "channel": "email", "subject": "Product Quality Issue", "description": "The widgets we received in our last order have manufacturing defects. Several units have visible scratches and two are non-functional.", "impact_amount": 2500.00, "order_reference": "ORD-2024-001"},
        {"customer_id": customer_ids[1], "channel": "phone", "subject": "Delayed Shipment", "description": "Our order was supposed to arrive 5 days ago but we still haven't received it. This is causing significant delays in our production schedule.", "impact_amount": 8000.00, "order_reference": "ORD-2024-002"},
        {"customer_id": customer_ids[2], "channel": "chat", "subject": "Billing Discrepancy", "description": "We were charged twice for our last order. Please investigate and issue a refund for the duplicate charge.", "impact_amount": 1200.00},
    ]
    for comp in complaints_data:
        create_complaint(store, ComplaintCreate(**comp))
    
    # Create Supply Chain Events
    events_data = [
        {"event_type": "shipment_departed", "shipment_id": shipment_ids[0], "source_system": "logistics_api", "event_data": {"checkpoint": "Origin Facility"}, "location": "Long Beach, CA", "severity": "info"},
        {"event_type": "delay_detected", "shipment_id": shipment_ids[1], "source_system": "tracking_system", "event_data": {"delay_hours": 24, "reason": "Customs clearance"}, "location": "Frankfurt, Germany", "severity": "warning"},
        {"event_type": "inventory_low", "inventory_item_id": inventory_ids[2], "source_system": "wms", "event_data": {"current_level": 25, "threshold": 50}, "location": "Warehouse C", "severity": "critical"},
    ]
    for event in events_data:
        create_supply_chain_event(store, SupplyChainEventCreate(**event))
    
    # Create Prompt Templates
    templates_data = [
        {"name": "Invoice OCR Extraction", "description": "Extract data from invoice images", "pipeline_type": "invoice", "task_type": "ocr_extraction", "template_text": "Extract the following fields from this invoice image: vendor name, invoice number, date, line items, totals...", "model": "gpt-4", "temperature": 0.1, "max_tokens": 2000},
        {"name": "Complaint Sentiment Analysis", "description": "Analyze customer complaint sentiment", "pipeline_type": "complaint", "task_type": "sentiment_analysis", "template_text": "Analyze the sentiment of the following customer complaint and classify it as positive, neutral, negative, or very_negative...", "model": "gpt-4", "temperature": 0.2, "max_tokens": 500},
        {"name": "Supply Chain Anomaly Detection", "description": "Detect anomalies in supply chain events", "pipeline_type": "supply_chain", "task_type": "anomaly_detection", "template_text": "Analyze the following supply chain event data and identify any anomalies or potential issues...", "model": "gpt-4", "temperature": 0.3, "max_tokens": 1000},
    ]
    for template in templates_data:
        create_prompt_template(store, PromptTemplateCreate(**template))
    
    # Create Escalation Rules
    rules_data = [
        {"name": "High Value Invoice", "description": "Escalate invoices over $50,000", "pipeline_type": "invoice", "condition_type": "amount_threshold", "threshold_value": 50000, "threshold_operator": "gt", "target_tier": "director", "sla_hours": 4, "priority": 10},
        {"name": "Critical Complaint", "description": "Escalate very negative complaints", "pipeline_type": "complaint", "condition_type": "sentiment_threshold", "threshold_value": -0.7, "threshold_operator": "lt", "target_tier": "manager", "sla_hours": 2, "priority": 5},
        {"name": "Supply Chain Risk", "description": "Escalate high risk scores", "pipeline_type": "supply_chain", "condition_type": "risk_score", "threshold_value": 0.8, "threshold_operator": "gt", "target_tier": "director", "sla_hours": 1, "priority": 1},
    ]
    for rule in rules_data:
        create_escalation_rule(store, EscalationRuleCreate(**rule))
    
    # Create Integrations
    integrations_data = [
        {"name": "SAP ERP Connection", "system_type": "sap_erp", "description": "Main ERP integration for invoices and POs", "connection_config": {"base_url": "https://sap.company.com/api", "auth_type": "oauth2", "credentials_key": "sap_credentials"}},
        {"name": "Salesforce CRM", "system_type": "salesforce", "description": "Customer data sync", "connection_config": {"base_url": "https://company.salesforce.com/api", "auth_type": "oauth2", "credentials_key": "sf_credentials"}},
    ]
    for integ in integrations_data:
        create_integration(store, IntegrationCreate(**integ))