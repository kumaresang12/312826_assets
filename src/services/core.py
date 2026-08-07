import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    PurchaseRequestCreate, PurchaseRequestUpdate,
    VendorCreate, VendorUpdate,
    PurchaseOrderCreate, PurchaseOrderUpdate,
    CostCenterCreate, CostCenterUpdate,
    ApprovalAction, AcknowledgeInput, GoodsReceiptCreate, LineItemInput
)


# Helper functions
def _next_pr_number(store: dict[str, Any]) -> str:
    count = len(store["purchase_requests"])
    return f"PR-{count + 1:04d}"


def _next_vendor_code(store: dict[str, Any]) -> str:
    count = len(store["vendors"])
    return f"VND-{count + 1:04d}"


def _next_po_number(store: dict[str, Any]) -> str:
    count = len(store["purchase_orders"])
    return f"PO-{count + 1:04d}"


def _calculate_total_amount(line_items: list[dict]) -> float:
    return sum(item["quantity"] * item["unit_cost"] for item in line_items)


def _create_line_items(line_items_input: list[LineItemInput], purchase_request_id: str) -> list[dict]:
    items = []
    for item_input in line_items_input:
        item_data = item_input.model_dump()
        item = {
            "id": str(uuid.uuid4()),
            "purchase_request_id": purchase_request_id,
            "description": item_data["description"],
            "category": item_data["category"],
            "quantity": item_data["quantity"],
            "unit_cost": item_data["unit_cost"],
            "total_cost": item_data["quantity"] * item_data["unit_cost"],
        }
        items.append(item)
    return items


def _get_cost_center_code(store: dict[str, Any], cost_center_id: str) -> Optional[str]:
    cc = store["cost_centers"].get(cost_center_id)
    return cc["code"] if cc else None


def _get_vendor_name(store: dict[str, Any], vendor_id: str) -> Optional[str]:
    vendor = store["vendors"].get(vendor_id)
    return vendor["name"] if vendor else None


def _get_pr_number(store: dict[str, Any], purchase_request_id: str) -> Optional[str]:
    pr = store["purchase_requests"].get(purchase_request_id)
    return pr["pr_number"] if pr else None


def _enrich_purchase_request(store: dict[str, Any], pr: dict) -> dict:
    line_items = [li for li in store["line_items"].values() if li.get("purchase_request_id") == pr["id"]]
    pr_copy = pr.copy()
    pr_copy["line_items"] = line_items
    pr_copy["cost_center_code"] = _get_cost_center_code(store, pr["cost_center_id"])
    return pr_copy


def _enrich_purchase_order(store: dict[str, Any], po: dict) -> dict:
    pr = store["purchase_requests"].get(po["purchase_request_id"])
    line_items = []
    if pr:
        line_items = [li for li in store["line_items"].values() if li.get("purchase_request_id") == pr["id"]]
    po_copy = po.copy()
    po_copy["line_items"] = line_items
    po_copy["vendor_name"] = _get_vendor_name(store, po["vendor_id"])
    po_copy["pr_number"] = _get_pr_number(store, po["purchase_request_id"])
    return po_copy


def _enrich_cost_center(cc: dict) -> dict:
    cc_copy = cc.copy()
    cc_copy["available_amount"] = cc_copy["budget_amount"] - cc_copy["spent_amount"]
    return cc_copy


# Purchase Request CRUD
def create_purchase_request(store: dict[str, Any], data: PurchaseRequestCreate) -> dict:
    # Validate cost_center_id exists
    if data.cost_center_id not in store["cost_centers"]:
        return {"error": "Cost center not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Create line items
    line_items = _create_line_items(data.line_items, record_id)
    for li in line_items:
        store["line_items"][li["id"]] = li
    
    total_amount = _calculate_total_amount(line_items)
    
    record = {
        "id": record_id,
        "pr_number": _next_pr_number(store),
        "title": data.title,
        "requester_name": data.requester_name,
        "requester_email": data.requester_email,
        "department": data.department,
        "request_type": data.request_type,
        "priority": data.priority,
        "status": "DRAFT",
        "cost_center_id": data.cost_center_id,
        "business_justification": data.business_justification,
        "needed_by_date": data.needed_by_date,
        "total_amount": total_amount,
        "approval_comments": None,
        "approved_by": None,
        "approved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["purchase_requests"][record_id] = record
    return _enrich_purchase_request(store, record)


def list_purchase_requests(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    request_type: Optional[str] = None,
    priority: Optional[str] = None,
    cost_center_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["purchase_requests"].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower() or search_lower in i.get("requester_name", "").lower()]
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if request_type:
        items = [i for i in items if i.get("request_type") == request_type]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if cost_center_id:
        items = [i for i in items if i.get("cost_center_id") == cost_center_id]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "priority":
        priority_order = {"CRITICAL": 0, "HIGH": 1, "MEDIUM": 2, "LOW": 3}
        items.sort(key=lambda i: priority_order.get(i.get("priority", "LOW"), 4), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_purchase_request(store, pr) for pr in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_purchase_request(store: dict[str, Any], pr_id: str) -> Optional[dict]:
    pr = store["purchase_requests"].get(pr_id)
    if not pr:
        return None
    return _enrich_purchase_request(store, pr)


def update_purchase_request(store: dict[str, Any], pr_id: str, data: PurchaseRequestUpdate) -> Optional[dict]:
    pr = store["purchase_requests"].get(pr_id)
    if not pr:
        return None
    
    if pr["status"] != "DRAFT":
        return {"error": "Can only update purchase requests in DRAFT status", "status_code": 422}
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate cost_center_id if provided
    if "cost_center_id" in update_data:
        if update_data["cost_center_id"] not in store["cost_centers"]:
            return {"error": "Cost center not found", "status_code": 404}
    
    # Handle line items update
    if "line_items" in update_data and update_data["line_items"]:
        # Remove old line items
        old_li_ids = [li["id"] for li in store["line_items"].values() if li.get("purchase_request_id") == pr_id]
        for li_id in old_li_ids:
            del store["line_items"][li_id]
        
        # Create new line items
        line_items = _create_line_items(data.line_items, pr_id)
        for li in line_items:
            store["line_items"][li["id"]] = li
        
        pr["total_amount"] = _calculate_total_amount(line_items)
        del update_data["line_items"]
    
    for field, value in update_data.items():
        pr[field] = value
    
    pr["updated_at"] = datetime.utcnow()
    return _enrich_purchase_request(store, pr)


def delete_purchase_request(store: dict[str, Any], pr_id: str) -> Optional[dict]:
    pr = store["purchase_requests"].get(pr_id)
    if not pr:
        return None
    
    if pr["status"] != "DRAFT":
        return {"error": "Can only delete purchase requests in DRAFT status", "status_code": 422}
    
    # Delete line items
    li_ids = [li["id"] for li in store["line_items"].values() if li.get("purchase_request_id") == pr_id]
    for li_id in li_ids:
        del store["line_items"][li_id]
    
    del store["purchase_requests"][pr_id]
    return {"success": True}


def submit_purchase_request(store: dict[str, Any], pr_id: str) -> Optional[dict]:
    pr = store["purchase_requests"].get(pr_id)
    if not pr:
        return None
    
    if pr["status"] != "DRAFT":
        return {"error": "Can only submit purchase requests in DRAFT status", "status_code": 422}
    
    line_items = [li for li in store["line_items"].values() if li.get("purchase_request_id") == pr_id]
    if not line_items:
        return {"error": "Purchase request must have at least one line item", "status_code": 422}
    
    pr["status"] = "PENDING_APPROVAL"
    pr["updated_at"] = datetime.utcnow()
    return _enrich_purchase_request(store, pr)


def approve_purchase_request(store: dict[str, Any], pr_id: str, data: ApprovalAction) -> Optional[dict]:
    pr = store["purchase_requests"].get(pr_id)
    if not pr:
        return None
    
    if pr["status"] != "PENDING_APPROVAL":
        return {"error": "Can only approve purchase requests in PENDING_APPROVAL status", "status_code": 422}
    
    now = datetime.utcnow()
    pr["status"] = "APPROVED"
    pr["approved_by"] = data.approver_name
    pr["approval_comments"] = data.comments
    pr["approved_at"] = now
    pr["updated_at"] = now
    
    # Update cost center spent amount
    cc = store["cost_centers"].get(pr["cost_center_id"])
    if cc:
        cc["spent_amount"] = cc.get("spent_amount", 0) + pr["total_amount"]
        cc["updated_at"] = now
    
    return _enrich_purchase_request(store, pr)


def reject_purchase_request(store: dict[str, Any], pr_id: str, data: ApprovalAction) -> Optional[dict]:
    pr = store["purchase_requests"].get(pr_id)
    if not pr:
        return None
    
    if pr["status"] != "PENDING_APPROVAL":
        return {"error": "Can only reject purchase requests in PENDING_APPROVAL status", "status_code": 422}
    
    now = datetime.utcnow()
    pr["status"] = "REJECTED"
    pr["approved_by"] = data.approver_name
    pr["approval_comments"] = data.comments
    pr["updated_at"] = now
    
    return _enrich_purchase_request(store, pr)


# Vendor CRUD
def create_vendor(store: dict[str, Any], data: VendorCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "vendor_code": _next_vendor_code(store),
        "name": data.name,
        "legal_name": data.legal_name,
        "tax_id": data.tax_id,
        "contact_email": data.contact_email,
        "contact_phone": data.contact_phone,
        "address": data.address,
        "status": "PENDING_REVIEW",
        "compliance_tier": data.compliance_tier,
        "payment_terms": data.payment_terms,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store["vendors"][record_id] = record
    return record


def list_vendors(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    compliance_tier: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["vendors"].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if compliance_tier:
        items = [i for i in items if i.get("compliance_tier") == compliance_tier]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_vendor(store: dict[str, Any], vendor_id: str) -> Optional[dict]:
    return store["vendors"].get(vendor_id)


def update_vendor(store: dict[str, Any], vendor_id: str, data: VendorUpdate) -> Optional[dict]:
    vendor = store["vendors"].get(vendor_id)
    if not vendor:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        vendor[field] = value
    
    vendor["updated_at"] = datetime.utcnow()
    return vendor


def delete_vendor(store: dict[str, Any], vendor_id: str) -> Optional[dict]:
    vendor = store["vendors"].get(vendor_id)
    if not vendor:
        return None
    
    # Check for associated POs
    has_pos = any(po.get("vendor_id") == vendor_id for po in store["purchase_orders"].values())
    if has_pos:
        return {"error": "Cannot delete vendor with associated purchase orders", "status_code": 422}
    
    del store["vendors"][vendor_id]
    return {"success": True}


# Purchase Order CRUD
def create_purchase_order(store: dict[str, Any], data: PurchaseOrderCreate) -> dict:
    # Validate purchase_request_id
    pr = store["purchase_requests"].get(data.purchase_request_id)
    if not pr:
        return {"error": "Purchase request not found", "status_code": 404}
    if pr["status"] != "APPROVED":
        return {"error": "Can only create PO from approved purchase request", "status_code": 422}
    
    # Validate vendor_id
    vendor = store["vendors"].get(data.vendor_id)
    if not vendor:
        return {"error": "Vendor not found", "status_code": 404}
    if vendor["status"] != "ACTIVE":
        return {"error": "Vendor must be ACTIVE to receive purchase orders", "status_code": 422}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "po_number": _next_po_number(store),
        "purchase_request_id": data.purchase_request_id,
        "vendor_id": data.vendor_id,
        "status": "DRAFT",
        "total_amount": pr["total_amount"],
        "delivery_address": data.delivery_address,
        "delivery_instructions": data.delivery_instructions,
        "expected_delivery_date": data.expected_delivery_date,
        "issued_at": None,
        "acknowledged_at": None,
        "delivered_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["purchase_orders"][record_id] = record
    return _enrich_purchase_order(store, record)


def list_purchase_orders(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    vendor_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["purchase_orders"].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("po_number", "").lower()]
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if vendor_id:
        items = [i for i in items if i.get("vendor_id") == vendor_id]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_purchase_order(store, po) for po in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_purchase_order(store: dict[str, Any], po_id: str) -> Optional[dict]:
    po = store["purchase_orders"].get(po_id)
    if not po:
        return None
    return _enrich_purchase_order(store, po)


def update_purchase_order(store: dict[str, Any], po_id: str, data: PurchaseOrderUpdate) -> Optional[dict]:
    po = store["purchase_orders"].get(po_id)
    if not po:
        return None
    
    if po["status"] not in ["DRAFT", "APPROVED"]:
        return {"error": "Can only update purchase orders in DRAFT or APPROVED status", "status_code": 422}
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate vendor_id if provided
    if "vendor_id" in update_data:
        vendor = store["vendors"].get(update_data["vendor_id"])
        if not vendor:
            return {"error": "Vendor not found", "status_code": 404}
        if vendor["status"] != "ACTIVE":
            return {"error": "Vendor must be ACTIVE", "status_code": 422}
    
    for field, value in update_data.items():
        po[field] = value
    
    po["updated_at"] = datetime.utcnow()
    return _enrich_purchase_order(store, po)


def delete_purchase_order(store: dict[str, Any], po_id: str) -> Optional[dict]:
    po = store["purchase_orders"].get(po_id)
    if not po:
        return None
    
    if po["status"] != "DRAFT":
        return {"error": "Can only delete purchase orders in DRAFT status", "status_code": 422}
    
    del store["purchase_orders"][po_id]
    return {"success": True}


def issue_purchase_order(store: dict[str, Any], po_id: str) -> Optional[dict]:
    po = store["purchase_orders"].get(po_id)
    if not po:
        return None
    
    vendor = store["vendors"].get(po["vendor_id"])
    if not vendor or vendor["status"] != "ACTIVE":
        return {"error": "Vendor must be ACTIVE to issue purchase order", "status_code": 422}
    
    if po["status"] not in ["DRAFT", "APPROVED"]:
        return {"error": "Can only issue purchase orders in DRAFT or APPROVED status", "status_code": 422}
    
    now = datetime.utcnow()
    po["status"] = "ISSUED"
    po["issued_at"] = now
    po["updated_at"] = now
    
    return _enrich_purchase_order(store, po)


def acknowledge_purchase_order(store: dict[str, Any], po_id: str, data: AcknowledgeInput) -> Optional[dict]:
    po = store["purchase_orders"].get(po_id)
    if not po:
        return None
    
    if po["status"] != "ISSUED":
        return {"error": "Can only acknowledge issued purchase orders", "status_code": 422}
    
    now = datetime.utcnow()
    po["status"] = "ACKNOWLEDGED"
    po["acknowledged_at"] = data.acknowledged_at or now
    po["updated_at"] = now
    
    return _enrich_purchase_order(store, po)


def receive_purchase_order(store: dict[str, Any], po_id: str, data: GoodsReceiptCreate) -> Optional[dict]:
    po = store["purchase_orders"].get(po_id)
    if not po:
        return None
    
    if po["status"] not in ["ISSUED", "ACKNOWLEDGED"]:
        return {"error": "Can only receive goods for issued or acknowledged purchase orders", "status_code": 422}
    
    now = datetime.utcnow()
    po["status"] = "DELIVERED"
    po["delivered_at"] = now
    po["updated_at"] = now
    
    return _enrich_purchase_order(store, po)


# Cost Center CRUD
def create_cost_center(store: dict[str, Any], data: CostCenterCreate) -> dict:
    # Check code uniqueness
    for cc in store["cost_centers"].values():
        if cc["code"] == data.code:
            return {"error": "Cost center code already exists", "status_code": 400}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "code": data.code,
        "name": data.name,
        "description": data.description,
        "budget_amount": data.budget_amount,
        "spent_amount": 0.0,
        "budget_owner": data.budget_owner,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store["cost_centers"][record_id] = record
    return _enrich_cost_center(record)


def list_cost_centers(
    store: dict[str, Any],
    search: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["cost_centers"].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("code", "").lower() or search_lower in i.get("name", "").lower()]
    
    # Filter
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_cost_center(cc) for cc in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_cost_center(store: dict[str, Any], cc_id: str) -> Optional[dict]:
    cc = store["cost_centers"].get(cc_id)
    if not cc:
        return None
    return _enrich_cost_center(cc)


def update_cost_center(store: dict[str, Any], cc_id: str, data: CostCenterUpdate) -> Optional[dict]:
    cc = store["cost_centers"].get(cc_id)
    if not cc:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        cc[field] = value
    
    cc["updated_at"] = datetime.utcnow()
    return _enrich_cost_center(cc)


def delete_cost_center(store: dict[str, Any], cc_id: str) -> Optional[dict]:
    cc = store["cost_centers"].get(cc_id)
    if not cc:
        return None
    
    # Check for associated PRs
    has_prs = any(pr.get("cost_center_id") == cc_id for pr in store["purchase_requests"].values())
    if has_prs:
        return {"error": "Cannot delete cost center with associated purchase requests", "status_code": 422}
    
    del store["cost_centers"][cc_id]
    return {"success": True}


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["cost_centers"]:
        return  # Already seeded
    
    # Create cost centers
    cc1 = create_cost_center(store, CostCenterCreate(
        code="IT-001",
        name="IT Operations",
        description="Information Technology operational expenses",
        budget_amount=500000.00,
        budget_owner="John Smith"
    ))
    cc2 = create_cost_center(store, CostCenterCreate(
        code="MKT-001",
        name="Marketing",
        description="Marketing department budget",
        budget_amount=250000.00,
        budget_owner="Jane Doe"
    ))
    cc3 = create_cost_center(store, CostCenterCreate(
        code="OPS-001",
        name="Operations",
        description="General operations budget",
        budget_amount=750000.00,
        budget_owner="Mike Johnson"
    ))
    cc4 = create_cost_center(store, CostCenterCreate(
        code="HR-001",
        name="Human Resources",
        description="HR department budget",
        budget_amount=150000.00,
        budget_owner="Sarah Wilson"
    ))
    
    # Create vendors
    v1 = create_vendor(store, VendorCreate(
        name="Tech Solutions Inc",
        legal_name="Tech Solutions Incorporated",
        tax_id="12-3456789",
        contact_email="sales@techsolutions.com",
        contact_phone="+1-555-0100",
        address="123 Technology Way, San Jose, CA 95134",
        compliance_tier="TIER_1",
        payment_terms="Net 30",
        notes="Preferred IT hardware supplier"
    ))
    # Activate vendor
    store["vendors"][v1["id"]]["status"] = "ACTIVE"
    
    v2 = create_vendor(store, VendorCreate(
        name="Office Supplies Co",
        legal_name="Office Supplies Company LLC",
        tax_id="98-7654321",
        contact_email="orders@officesupplies.com",
        contact_phone="+1-555-0200",
        address="456 Commerce Blvd, Austin, TX 78701",
        compliance_tier="STANDARD",
        payment_terms="Net 45"
    ))
    store["vendors"][v2["id"]]["status"] = "ACTIVE"
    
    v3 = create_vendor(store, VendorCreate(
        name="Cloud Services Ltd",
        legal_name="Cloud Services Limited",
        tax_id="45-6789012",
        contact_email="enterprise@cloudservices.io",
        contact_phone="+1-555-0300",
        address="789 Cloud Avenue, Seattle, WA 98101",
        compliance_tier="TIER_1",
        payment_terms="Net 30"
    ))
    store["vendors"][v3["id"]]["status"] = "ACTIVE"
    
    v4 = create_vendor(store, VendorCreate(
        name="Marketing Partners Agency",
        legal_name="Marketing Partners Agency Inc",
        contact_email="contact@marketingpartners.com",
        contact_phone="+1-555-0400",
        address="321 Madison Ave, New York, NY 10001",
        compliance_tier="TIER_2"
    ))
    
    # Create purchase requests
    pr1 = create_purchase_request(store, PurchaseRequestCreate(
        title="Laptop Refresh Program Q1",
        requester_name="Alice Thompson",
        requester_email="alice.thompson@company.com",
        department="IT",
        request_type="CAPITAL",
        priority="HIGH",
        cost_center_id=cc1["id"],
        business_justification="Replacement of aging laptops for development team to improve productivity and support new software requirements",
        needed_by_date=date.today() + timedelta(days=30),
        line_items=[
            LineItemInput(description="Dell XPS 15 Laptop", category="Hardware", quantity=10, unit_cost=1899.99),
            LineItemInput(description="Laptop Docking Station", category="Accessories", quantity=10, unit_cost=249.99),
            LineItemInput(description="USB-C Monitor 27inch", category="Hardware", quantity=10, unit_cost=449.99),
        ]
    ))
    
    pr2 = create_purchase_request(store, PurchaseRequestCreate(
        title="Office Supplies Q1 2024",
        requester_name="Bob Martinez",
        requester_email="bob.martinez@company.com",
        department="Operations",
        request_type="OPERATIONAL",
        priority="MEDIUM",
        cost_center_id=cc3["id"],
        business_justification="Regular quarterly restocking of office supplies for all departments",
        needed_by_date=date.today() + timedelta(days=14),
        line_items=[
            LineItemInput(description="Copy Paper (case)", category="Supplies", quantity=50, unit_cost=45.00),
            LineItemInput(description="Printer Toner Cartridges", category="Supplies", quantity=20, unit_cost=89.99),
            LineItemInput(description="Office Chair Ergonomic", category="Furniture", quantity=5, unit_cost=350.00),
        ]
    ))
    
    pr3 = create_purchase_request(store, PurchaseRequestCreate(
        title="Cloud Infrastructure Expansion",
        requester_name="Carlos Rivera",
        requester_email="carlos.rivera@company.com",
        department="IT",
        request_type="RECURRING",
        priority="CRITICAL",
        cost_center_id=cc1["id"],
        business_justification="Annual cloud service subscription renewal with additional capacity for new projects",
        needed_by_date=date.today() + timedelta(days=7),
        line_items=[
            LineItemInput(description="AWS Reserved Instances (Annual)", category="Cloud Services", quantity=1, unit_cost=25000.00),
            LineItemInput(description="Additional Storage 10TB", category="Cloud Services", quantity=1, unit_cost=5000.00),
        ]
    ))
    
    pr4 = create_purchase_request(store, PurchaseRequestCreate(
        title="Marketing Campaign Materials",
        requester_name="Diana Chen",
        requester_email="diana.chen@company.com",
        department="Marketing",
        request_type="ONE_TIME",
        priority="HIGH",
        cost_center_id=cc2["id"],
        business_justification="Print materials and promotional items for upcoming product launch event",
        line_items=[
            LineItemInput(description="Brochure Printing (5000 units)", category="Print", quantity=1, unit_cost=2500.00),
            LineItemInput(description="Banner Stands", category="Display", quantity=10, unit_cost=150.00),
            LineItemInput(description="Promotional Pens (1000 units)", category="Promotional", quantity=1, unit_cost=750.00),
        ]
    ))
    
    # Submit and approve some PRs to create more realistic data
    submit_purchase_request(store, pr1["id"])
    approve_purchase_request(store, pr1["id"], ApprovalAction(
        approver_name="David Wilson",
        comments="Approved. Critical for team productivity."
    ))
    
    submit_purchase_request(store, pr3["id"])
    approve_purchase_request(store, pr3["id"], ApprovalAction(
        approver_name="David Wilson",
        comments="Approved. Essential infrastructure."
    ))
    
    submit_purchase_request(store, pr4["id"])
    
    # Create purchase orders for approved PRs
    po1 = create_purchase_order(store, PurchaseOrderCreate(
        purchase_request_id=pr1["id"],
        vendor_id=v1["id"],
        delivery_address="100 Corporate Drive, Building A, San Francisco, CA 94105",
        delivery_instructions="Deliver to IT receiving dock, contact IT helpdesk upon arrival",
        expected_delivery_date=date.today() + timedelta(days=14)
    ))
    
    # Issue the first PO
    issue_purchase_order(store, po1["id"])
    
    po2 = create_purchase_order(store, PurchaseOrderCreate(
        purchase_request_id=pr3["id"],
        vendor_id=v3["id"],
        delivery_instructions="Virtual delivery - send license keys to carlos.rivera@company.com",
        expected_delivery_date=date.today() + timedelta(days=3)
    ))