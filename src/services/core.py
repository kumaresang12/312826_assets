import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ProcurementRequestCreate, ProcurementRequestUpdate,
    ApprovalDecision,
    PurchaseOrderCreate, PurchaseOrderUpdate, DeliveryReceipt,
    VendorCreate, VendorUpdate
)

# Collection keys
PROCUREMENT_REQUESTS = "procurement_requests"
APPROVALS = "approvals"
PURCHASE_ORDERS = "purchase_orders"
LINE_ITEMS = "purchase_order_line_items"
VENDORS = "vendors"


def _compute_approval_level(amount: float) -> str:
    if amount < 5000:
        return "manager"
    elif amount < 25000:
        return "dept_head"
    elif amount < 100000:
        return "director"
    else:
        return "executive"


def _get_sla_hours(level: str) -> int:
    sla_map = {
        "manager": 24,
        "dept_head": 48,
        "director": 72,
        "executive": 72
    }
    return sla_map.get(level, 48)


def _next_request_number(store: dict[str, Any]) -> str:
    today = date.today().strftime("%Y%m%d")
    prefix = f"PR-{today}-"
    existing = [
        r["request_number"] for r in store[PROCUREMENT_REQUESTS].values()
        if r["request_number"].startswith(prefix)
    ]
    count = len(existing) + 1
    return f"{prefix}{count:03d}"


def _next_po_number(store: dict[str, Any]) -> str:
    today = date.today().strftime("%Y%m%d")
    prefix = f"PO-{today}-"
    existing = [
        po["po_number"] for po in store[PURCHASE_ORDERS].values()
        if po["po_number"].startswith(prefix)
    ]
    count = len(existing) + 1
    return f"{prefix}{count:03d}"


def _get_vendor_name(store: dict[str, Any], vendor_id: Optional[str]) -> Optional[str]:
    if not vendor_id:
        return None
    vendor = store[VENDORS].get(vendor_id)
    return vendor["name"] if vendor else None


def _count_vendor_orders(store: dict[str, Any], vendor_id: str) -> int:
    return sum(1 for po in store[PURCHASE_ORDERS].values() if po["vendor_id"] == vendor_id)


def _enrich_procurement_request(store: dict[str, Any], record: dict) -> dict:
    enriched = dict(record)
    enriched["vendor_name"] = _get_vendor_name(store, record.get("vendor_id"))
    return enriched


def _enrich_approval(store: dict[str, Any], approval: dict) -> dict:
    enriched = dict(approval)
    request = store[PROCUREMENT_REQUESTS].get(approval["procurement_request_id"])
    if request:
        enriched["request_number"] = request["request_number"]
        enriched["request_title"] = request["title"]
        enriched["estimated_amount"] = request["estimated_amount"]
    else:
        enriched["request_number"] = ""
        enriched["request_title"] = ""
        enriched["estimated_amount"] = 0.0
    due_date = approval["due_date"]
    if isinstance(due_date, str):
        due_date = datetime.fromisoformat(due_date.replace("Z", "+00:00"))
    enriched["is_overdue"] = due_date < datetime.utcnow() and approval["status"] == "pending"
    return enriched


def _enrich_purchase_order(store: dict[str, Any], po: dict) -> dict:
    enriched = dict(po)
    request = store[PROCUREMENT_REQUESTS].get(po["procurement_request_id"])
    enriched["request_number"] = request["request_number"] if request else ""
    enriched["vendor_name"] = _get_vendor_name(store, po["vendor_id"]) or ""
    line_items = [
        li for li in store[LINE_ITEMS].values()
        if li["purchase_order_id"] == po["id"]
    ]
    enriched["line_items"] = line_items
    return enriched


def _enrich_vendor(store: dict[str, Any], vendor: dict) -> dict:
    enriched = dict(vendor)
    enriched["total_orders"] = _count_vendor_orders(store, vendor["id"])
    return enriched


# Procurement Request CRUD
def create_procurement_request(store: dict[str, Any], data: ProcurementRequestCreate) -> dict:
    if data.vendor_id and data.vendor_id not in store[VENDORS]:
        return {"error": "Vendor not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    approval_level = _compute_approval_level(data.estimated_amount)
    
    record = {
        "id": record_id,
        "request_number": _next_request_number(store),
        "title": data.title,
        "description": data.description,
        "category": data.category,
        "priority": data.priority,
        "status": "draft",
        "estimated_amount": data.estimated_amount,
        "budget_code": data.budget_code,
        "business_justification": data.business_justification,
        "requestor_name": data.requestor_name,
        "requestor_email": data.requestor_email,
        "department": data.department,
        "vendor_id": data.vendor_id,
        "needed_by_date": data.needed_by_date,
        "approval_level": approval_level,
        "created_at": now,
        "updated_at": now,
    }
    store[PROCUREMENT_REQUESTS][record_id] = record
    return _enrich_procurement_request(store, record)


def get_procurement_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    record = store[PROCUREMENT_REQUESTS].get(request_id)
    if not record:
        return None
    return _enrich_procurement_request(store, record)


def list_procurement_requests(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    category: str = None,
    priority: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[PROCUREMENT_REQUESTS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_procurement_request(store, r) for r in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_procurement_request(
    store: dict[str, Any],
    request_id: str,
    data: ProcurementRequestUpdate
) -> Optional[dict]:
    record = store[PROCUREMENT_REQUESTS].get(request_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": "Can only update draft requests", "status_code": 422}
    
    if data.vendor_id is not None and data.vendor_id and data.vendor_id not in store[VENDORS]:
        return {"error": "Vendor not found", "status_code": 404}
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    
    if "estimated_amount" in update_data:
        record["approval_level"] = _compute_approval_level(record["estimated_amount"])
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_procurement_request(store, record)


def delete_procurement_request(store: dict[str, Any], request_id: str) -> Optional[bool]:
    record = store[PROCUREMENT_REQUESTS].get(request_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": "Can only delete draft requests", "status_code": 422}
    
    approvals_to_delete = [
        a_id for a_id, a in store[APPROVALS].items()
        if a["procurement_request_id"] == request_id
    ]
    for a_id in approvals_to_delete:
        del store[APPROVALS][a_id]
    
    del store[PROCUREMENT_REQUESTS][request_id]
    return True


def submit_procurement_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    record = store[PROCUREMENT_REQUESTS].get(request_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": "Can only submit draft requests", "status_code": 422}
    
    record["status"] = "submitted"
    record["updated_at"] = datetime.utcnow()
    
    approval_level = record["approval_level"]
    sla_hours = _get_sla_hours(approval_level)
    due_date = datetime.utcnow() + timedelta(hours=sla_hours)
    
    approver_map = {
        "manager": ("John Manager", "manager@company.com"),
        "dept_head": ("Sarah DeptHead", "depthead@company.com"),
        "director": ("Michael Director", "director@company.com"),
        "executive": ("Jennifer Executive", "executive@company.com")
    }
    approver_name, approver_email = approver_map.get(approval_level, ("Approver", "approver@company.com"))
    
    approval_id = str(uuid.uuid4())
    now = datetime.utcnow()
    approval = {
        "id": approval_id,
        "procurement_request_id": request_id,
        "approver_name": approver_name,
        "approver_email": approver_email,
        "approval_level": approval_level,
        "sequence_order": 1,
        "status": "pending",
        "comments": None,
        "due_date": due_date,
        "decided_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[APPROVALS][approval_id] = approval
    
    record["status"] = "pending_approval"
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_procurement_request(store, record)


# Approval CRUD
def list_approvals(
    store: dict[str, Any],
    status: str = None,
    approver_email: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[APPROVALS].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if approver_email:
        items = [i for i in items if i.get("approver_email") == approver_email]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_approval(store, a) for a in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_approval(store: dict[str, Any], approval_id: str) -> Optional[dict]:
    approval = store[APPROVALS].get(approval_id)
    if not approval:
        return None
    return _enrich_approval(store, approval)


def approve_request(store: dict[str, Any], approval_id: str, data: ApprovalDecision) -> Optional[dict]:
    approval = store[APPROVALS].get(approval_id)
    if not approval:
        return None
    
    if approval["status"] != "pending":
        return {"error": "Approval already decided", "status_code": 422}
    
    now = datetime.utcnow()
    approval["status"] = "approved"
    approval["comments"] = data.comments
    approval["decided_at"] = now
    approval["updated_at"] = now
    
    request_id = approval["procurement_request_id"]
    all_approvals = [
        a for a in store[APPROVALS].values()
        if a["procurement_request_id"] == request_id
    ]
    all_approved = all(a["status"] == "approved" for a in all_approvals)
    
    if all_approved:
        request = store[PROCUREMENT_REQUESTS].get(request_id)
        if request:
            request["status"] = "approved"
            request["updated_at"] = now
    
    return _enrich_approval(store, approval)


def reject_request(store: dict[str, Any], approval_id: str, data: ApprovalDecision) -> Optional[dict]:
    approval = store[APPROVALS].get(approval_id)
    if not approval:
        return None
    
    if approval["status"] != "pending":
        return {"error": "Approval already decided", "status_code": 422}
    
    now = datetime.utcnow()
    approval["status"] = "rejected"
    approval["comments"] = data.comments
    approval["decided_at"] = now
    approval["updated_at"] = now
    
    request_id = approval["procurement_request_id"]
    request = store[PROCUREMENT_REQUESTS].get(request_id)
    if request:
        request["status"] = "rejected"
        request["updated_at"] = now
    
    return _enrich_approval(store, approval)


# Purchase Order CRUD
def create_purchase_order(store: dict[str, Any], data: PurchaseOrderCreate) -> dict:
    request = store[PROCUREMENT_REQUESTS].get(data.procurement_request_id)
    if not request:
        return {"error": "Procurement request not found", "status_code": 404}
    
    if request["status"] != "approved":
        return {"error": "Can only create PO from approved requests", "status_code": 422}
    
    if data.vendor_id not in store[VENDORS]:
        return {"error": "Vendor not found", "status_code": 404}
    
    po_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    total_amount = 0.0
    for li in data.line_items:
        li_id = str(uuid.uuid4())
        total_price = li.quantity * li.unit_price
        total_amount += total_price
        
        line_item = {
            "id": li_id,
            "purchase_order_id": po_id,
            "description": li.description,
            "quantity": li.quantity,
            "unit_price": li.unit_price,
            "total_price": total_price,
            "quantity_received": 0,
            "created_at": now,
            "updated_at": now,
        }
        store[LINE_ITEMS][li_id] = line_item
    
    po = {
        "id": po_id,
        "po_number": _next_po_number(store),
        "procurement_request_id": data.procurement_request_id,
        "vendor_id": data.vendor_id,
        "status": "draft",
        "total_amount": total_amount,
        "shipping_address": data.shipping_address,
        "notes": data.notes,
        "expected_delivery_date": data.expected_delivery_date,
        "actual_delivery_date": None,
        "sent_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[PURCHASE_ORDERS][po_id] = po
    
    return _enrich_purchase_order(store, po)


def get_purchase_order(store: dict[str, Any], po_id: str) -> Optional[dict]:
    po = store[PURCHASE_ORDERS].get(po_id)
    if not po:
        return None
    return _enrich_purchase_order(store, po)


def list_purchase_orders(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    vendor_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[PURCHASE_ORDERS].values())
    
    if search:
        search_lower = search.lower()
        items_filtered = []
        for po in items:
            vendor_name = _get_vendor_name(store, po.get("vendor_id")) or ""
            if (search_lower in po.get("po_number", "").lower() or
                search_lower in vendor_name.lower()):
                items_filtered.append(po)
        items = items_filtered
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if vendor_id:
        items = [i for i in items if i.get("vendor_id") == vendor_id]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_purchase_order(store, po) for po in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_purchase_order(
    store: dict[str, Any],
    po_id: str,
    data: PurchaseOrderUpdate
) -> Optional[dict]:
    po = store[PURCHASE_ORDERS].get(po_id)
    if not po:
        return None
    
    if po["status"] != "draft":
        return {"error": "Can only update draft purchase orders", "status_code": 422}
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        po[field] = value
    
    po["updated_at"] = datetime.utcnow()
    return _enrich_purchase_order(store, po)


def send_purchase_order(store: dict[str, Any], po_id: str) -> Optional[dict]:
    po = store[PURCHASE_ORDERS].get(po_id)
    if not po:
        return None
    
    if po["status"] != "draft":
        return {"error": "Can only send draft purchase orders", "status_code": 422}
    
    now = datetime.utcnow()
    po["status"] = "sent"
    po["sent_at"] = now
    po["updated_at"] = now
    
    return _enrich_purchase_order(store, po)


def receive_purchase_order(store: dict[str, Any], po_id: str, data: DeliveryReceipt) -> Optional[dict]:
    po = store[PURCHASE_ORDERS].get(po_id)
    if not po:
        return None
    
    if po["status"] not in ["sent", "acknowledged", "partially_received"]:
        return {"error": "Cannot receive items for this purchase order status", "status_code": 422}
    
    now = datetime.utcnow()
    
    for received_item in data.received_items:
        line_item = store[LINE_ITEMS].get(received_item.line_item_id)
        if line_item and line_item["purchase_order_id"] == po_id:
            line_item["quantity_received"] += received_item.quantity_received
            line_item["updated_at"] = now
    
    if po["actual_delivery_date"] is None:
        po["actual_delivery_date"] = date.today()
    
    line_items = [
        li for li in store[LINE_ITEMS].values()
        if li["purchase_order_id"] == po_id
    ]
    
    all_received = all(li["quantity_received"] >= li["quantity"] for li in line_items)
    any_received = any(li["quantity_received"] > 0 for li in line_items)
    
    if all_received:
        po["status"] = "received"
    elif any_received:
        po["status"] = "partially_received"
    
    po["updated_at"] = now
    
    return _enrich_purchase_order(store, po)


# Vendor CRUD
def create_vendor(store: dict[str, Any], data: VendorCreate) -> dict:
    existing_names = [v["name"].lower() for v in store[VENDORS].values()]
    if data.name.lower() in existing_names:
        return {"error": "Vendor name already exists", "status_code": 400}
    
    vendor_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    vendor = {
        "id": vendor_id,
        "name": data.name,
        "contact_email": data.contact_email,
        "contact_phone": data.contact_phone,
        "address": data.address,
        "website": data.website,
        "payment_terms": data.payment_terms,
        "notes": data.notes,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[VENDORS][vendor_id] = vendor
    
    return _enrich_vendor(store, vendor)


def get_vendor(store: dict[str, Any], vendor_id: str) -> Optional[dict]:
    vendor = store[VENDORS].get(vendor_id)
    if not vendor:
        return None
    return _enrich_vendor(store, vendor)


def list_vendors(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[VENDORS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_vendor(store, v) for v in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_vendor(
    store: dict[str, Any],
    vendor_id: str,
    data: VendorUpdate
) -> Optional[dict]:
    vendor = store[VENDORS].get(vendor_id)
    if not vendor:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data:
        existing_names = [
            (v_id, v["name"].lower()) for v_id, v in store[VENDORS].items()
            if v_id != vendor_id
        ]
        if update_data["name"].lower() in [n for _, n in existing_names]:
            return {"error": "Vendor name already exists", "status_code": 400}
    
    for field, value in update_data.items():
        vendor[field] = value
    
    vendor["updated_at"] = datetime.utcnow()
    return _enrich_vendor(store, vendor)


def delete_vendor(store: dict[str, Any], vendor_id: str) -> Optional[bool]:
    vendor = store[VENDORS].get(vendor_id)
    if not vendor:
        return None
    
    has_orders = any(
        po["vendor_id"] == vendor_id
        for po in store[PURCHASE_ORDERS].values()
    )
    if has_orders:
        return {"error": "Cannot delete vendor with existing purchase orders", "status_code": 422}
    
    del store[VENDORS][vendor_id]
    return True


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    requests = list(store[PROCUREMENT_REQUESTS].values())
    approvals = list(store[APPROVALS].values())
    purchase_orders = list(store[PURCHASE_ORDERS].values())
    
    total_requests = len(requests)
    
    pending_approvals = sum(1 for a in approvals if a["status"] == "pending")
    
    active_statuses = ["sent", "acknowledged", "partially_received"]
    active_purchase_orders = sum(1 for po in purchase_orders if po["status"] in active_statuses)
    
    today = date.today()
    first_day_of_month = today.replace(day=1)
    total_spend_mtd = 0.0
    for r in requests:
        if r["status"] == "approved":
            created = r["created_at"]
            if isinstance(created, datetime):
                created_date = created.date()
            else:
                created_date = created
            if created_date >= first_day_of_month:
                total_spend_mtd += r["estimated_amount"]
    
    status_counts = {}
    for r in requests:
        s = r["status"]
        status_counts[s] = status_counts.get(s, 0) + 1
    requests_by_status = [{"status": s, "count": c} for s, c in status_counts.items()]
    
    sorted_requests = sorted(requests, key=lambda r: r["created_at"], reverse=True)
    recent_requests = [_enrich_procurement_request(store, r) for r in sorted_requests[:5]]
    
    now = datetime.utcnow()
    overdue_approvals = []
    for a in approvals:
        if a["status"] == "pending":
            due_date = a["due_date"]
            if isinstance(due_date, str):
                due_date = datetime.fromisoformat(due_date.replace("Z", "+00:00"))
            if due_date < now:
                overdue_approvals.append(_enrich_approval(store, a))
    
    return {
        "total_requests": total_requests,
        "pending_approvals": pending_approvals,
        "active_purchase_orders": active_purchase_orders,
        "total_spend_mtd": total_spend_mtd,
        "requests_by_status": requests_by_status,
        "recent_requests": recent_requests,
        "overdue_approvals": overdue_approvals,
    }


# Seed Data
def seed_data() -> None:
    from src.database import get_store
    
    store = get_store()
    
    if store[VENDORS]:
        return
    
    # Create vendors
    vendor1_id = str(uuid.uuid4())
    vendor2_id = str(uuid.uuid4())
    vendor3_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store[VENDORS][vendor1_id] = {
        "id": vendor1_id,
        "name": "Dell Technologies",
        "contact_email": "sales@dell.com",
        "contact_phone": "+1-800-624-9897",
        "address": "One Dell Way, Round Rock, TX 78682",
        "website": "https://www.dell.com",
        "payment_terms": "Net 30",
        "notes": "Preferred hardware vendor",
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    store[VENDORS][vendor2_id] = {
        "id": vendor2_id,
        "name": "Microsoft Corporation",
        "contact_email": "enterprise@microsoft.com",
        "contact_phone": "+1-800-642-7676",
        "address": "One Microsoft Way, Redmond, WA 98052",
        "website": "https://www.microsoft.com",
        "payment_terms": "Net 45",
        "notes": "Software licensing partner",
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    store[VENDORS][vendor3_id] = {
        "id": vendor3_id,
        "name": "Accenture",
        "contact_email": "contact@accenture.com",
        "contact_phone": "+1-877-889-9009",
        "address": "161 N Clark St, Chicago, IL 60601",
        "website": "https://www.accenture.com",
        "payment_terms": "Net 60",
        "notes": "IT consulting services",
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create procurement requests
    req1_id = str(uuid.uuid4())
    req2_id = str(uuid.uuid4())
    req3_id = str(uuid.uuid4())
    req4_id = str(uuid.uuid4())
    
    store[PROCUREMENT_REQUESTS][req1_id] = {
        "id": req1_id,
        "request_number": "PR-20240115-001",
        "title": "Developer Workstations Upgrade",
        "description": "New high-performance workstations for the development team to support containerization and ML workloads",
        "category": "hardware",
        "priority": "high",
        "status": "approved",
        "estimated_amount": 45000.00,
        "budget_code": "IT-2024-HW-001",
        "business_justification": "Current workstations are 5 years old and cannot handle modern development requirements including Docker, Kubernetes, and machine learning model training. This upgrade will improve developer productivity by an estimated 30% and reduce build times significantly.",
        "requestor_name": "Emily Chen",
        "requestor_email": "emily.chen@company.com",
        "department": "Engineering",
        "vendor_id": vendor1_id,
        "needed_by_date": date.today() + timedelta(days=30),
        "approval_level": "director",
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=5),
    }
    
    store[PROCUREMENT_REQUESTS][req2_id] = {
        "id": req2_id,
        "request_number": "PR-20240115-002",
        "title": "Microsoft 365 E5 Licenses",
        "description": "Enterprise licenses for enhanced security and compliance features",
        "category": "software",
        "priority": "medium",
        "status": "pending_approval",
        "estimated_amount": 85000.00,
        "budget_code": "IT-2024-SW-002",
        "business_justification": "Upgrading to Microsoft 365 E5 will provide advanced security features including Microsoft Defender for Endpoint, Cloud App Security, and Azure AD Premium P2. This is essential for our SOC 2 compliance requirements and will reduce security incident response time by 50%.",
        "requestor_name": "Robert Martinez",
        "requestor_email": "robert.martinez@company.com",
        "department": "IT Security",
        "vendor_id": vendor2_id,
        "needed_by_date": date.today() + timedelta(days=45),
        "approval_level": "director",
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=2),
    }
    
    store[PROCUREMENT_REQUESTS][req3_id] = {
        "id": req3_id,
        "request_number": "PR-20240115-003",
        "title": "Cloud Migration Consulting Services",
        "description": "Professional services for AWS to Azure migration project",
        "category": "services",
        "priority": "urgent",
        "status": "draft",
        "estimated_amount": 150000.00,
        "budget_code": "IT-2024-SVC-001",
        "business_justification": "We need expert consulting services to migrate our critical workloads from AWS to Azure. This migration is part of our strategic initiative to consolidate cloud providers and reduce operational costs. The consulting engagement will ensure minimal downtime and proper architecture design for the new environment.",
        "requestor_name": "Lisa Thompson",
        "requestor_email": "lisa.thompson@company.com",
        "department": "Infrastructure",
        "vendor_id": vendor3_id,
        "needed_by_date": date.today() + timedelta(days=14),
        "approval_level": "executive",
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=1),
    }
    
    store[PROCUREMENT_REQUESTS][req4_id] = {
        "id": req4_id,
        "request_number": "PR-20240115-004",
        "title": "Office Supplies - Q1 2024",
        "description": "Quarterly office supplies including printer paper, toner, and stationery",
        "category": "hardware",
        "priority": "low",
        "status": "draft",
        "estimated_amount": 2500.00,
        "budget_code": "ADMIN-2024-SUP-001",
        "business_justification": "Routine quarterly procurement of office supplies to maintain operations. This includes printer paper, toner cartridges, pens, notebooks, and other essential stationery items for the office. The quantities are based on historical consumption data.",
        "requestor_name": "Karen Wilson",
        "requestor_email": "karen.wilson@company.com",
        "department": "Administration",
        "vendor_id": None,
        "needed_by_date": date.today() + timedelta(days=7),
        "approval_level": "manager",
        "created_at": now - timedelta(days=1),
        "updated_at": now,
    }
    
    # Create approval for req2
    approval1_id = str(uuid.uuid4())
    store[APPROVALS][approval1_id] = {
        "id": approval1_id,
        "procurement_request_id": req2_id,
        "approver_name": "Michael Director",
        "approver_email": "director@company.com",
        "approval_level": "director",
        "sequence_order": 1,
        "status": "pending",
        "comments": None,
        "due_date": now + timedelta(hours=72),
        "decided_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    
    # Create completed approval for req1
    approval2_id = str(uuid.uuid4())
    store[APPROVALS][approval2_id] = {
        "id": approval2_id,
        "procurement_request_id": req1_id,
        "approver_name": "Michael Director",
        "approver_email": "director@company.com",
        "approval_level": "director",
        "sequence_order": 1,
        "status": "approved",
        "comments": "Approved - critical for development team productivity",
        "due_date": now - timedelta(days=2),
        "decided_at": now - timedelta(days=5),
        "created_at": now - timedelta(days=8),
        "updated_at": now - timedelta(days=5),
    }
    
    # Create purchase order for req1
    po1_id = str(uuid.uuid4())
    store[PURCHASE_ORDERS][po1_id] = {
        "id": po1_id,
        "po_number": "PO-20240115-001",
        "procurement_request_id": req1_id,
        "vendor_id": vendor1_id,
        "status": "sent",
        "total_amount": 45000.00,
        "shipping_address": "123 Tech Park Drive, Building A, San Francisco, CA 94105",
        "notes": "Please coordinate delivery with facilities team",
        "expected_delivery_date": date.today() + timedelta(days=14),
        "actual_delivery_date": None,
        "sent_at": now - timedelta(days=3),
        "created_at": now - timedelta(days=4),
        "updated_at": now - timedelta(days=3),
    }
    
    # Create line items for PO1
    li1_id = str(uuid.uuid4())
    li2_id = str(uuid.uuid4())
    
    store[LINE_ITEMS][li1_id] = {
        "id": li1_id,
        "purchase_order_id": po1_id,
        "description": "Dell Precision 7875 Workstation - AMD Ryzen Threadripper PRO, 64GB RAM, 2TB SSD",
        "quantity": 10,
        "unit_price": 4000.00,
        "total_price": 40000.00,
        "quantity_received": 0,
        "created_at": now - timedelta(days=4),
        "updated_at": now - timedelta(days=4),
    }
    
    store[LINE_ITEMS][li2_id] = {
        "id": li2_id,
        "purchase_order_id": po1_id,
        "description": "Dell UltraSharp 32 4K Monitor U3223QE",
        "quantity": 10,
        "unit_price": 500.00,
        "total_price": 5000.00,
        "quantity_received": 0,
        "created_at": now - timedelta(days=4),
        "updated_at": now - timedelta(days=4),
    }