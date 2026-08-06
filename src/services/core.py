import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    PurchaseRequestCreate, PurchaseRequestUpdate,
    PurchaseOrderCreate, PurchaseOrderUpdate,
    VendorCreate, VendorUpdate
)
from src.database import get_store

# Collection constants
PURCHASE_REQUESTS = "purchase_requests"
APPROVALS = "approvals"
PURCHASE_ORDERS = "purchase_orders"
VENDORS = "vendors"

# Helper functions for sequential numbers
def _next_pr_number(store: dict[str, Any]) -> str:
    year = datetime.now().year
    count = len([pr for pr in store[PURCHASE_REQUESTS].values() 
                if pr.get("pr_number", "").startswith(f"PR-{year}")])
    return f"PR-{year}-{count + 1:04d}"

def _next_po_number(store: dict[str, Any]) -> str:
    year = datetime.now().year
    count = len([po for po in store[PURCHASE_ORDERS].values() 
                if po.get("po_number", "").startswith(f"PO-{year}")])
    return f"PO-{year}-{count + 1:04d}"

def _next_vendor_code(store: dict[str, Any]) -> str:
    count = len(store[VENDORS])
    return f"VEN-{count + 1:06d}"

# Purchase Request Functions
def create_purchase_request(store: dict[str, Any], data: PurchaseRequestCreate) -> dict:
    # Validate vendor exists if provided
    if data.vendor_id:
        if data.vendor_id not in store[VENDORS]:
            raise HTTPException(status_code=404, detail="Vendor not found")
    
    # Validate delivery date is at least 3 business days from now
    today = date.today()
    min_delivery_date = today + timedelta(days=3)
    if data.delivery_date < min_delivery_date:
        raise HTTPException(status_code=422, detail="Delivery date must be at least 3 business days from today")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "pr_number": _next_pr_number(store),
        **data.model_dump(),
        "status": "draft",
        "created_at": now,
        "updated_at": now,
    }
    
    # Convert date to string for JSON serialization
    if isinstance(record["delivery_date"], date):
        record["delivery_date"] = record["delivery_date"].isoformat()
    
    store[PURCHASE_REQUESTS][record_id] = record
    return record

def get_purchase_requests(store: dict[str, Any], status: str = None, requester_id: str = None,
                         category: str = None, min_amount: float = None, max_amount: float = None,
                         page: int = 1, page_size: int = 25) -> dict:
    items = list(store[PURCHASE_REQUESTS].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if requester_id:
        items = [i for i in items if i.get("requester_id") == requester_id]
    if category:
        items = [i for i in items if i.get("category") == category]
    if min_amount is not None:
        items = [i for i in items if i.get("total_amount", 0) >= min_amount]
    if max_amount is not None:
        items = [i for i in items if i.get("total_amount", 0) <= max_amount]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_purchase_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    return store[PURCHASE_REQUESTS].get(request_id)

def update_purchase_request(store: dict[str, Any], request_id: str, data: PurchaseRequestUpdate) -> Optional[dict]:
    record = store[PURCHASE_REQUESTS].get(request_id)
    if not record:
        return None
    
    # Only allow updates to draft requests
    if record.get("status") != "draft":
        raise HTTPException(status_code=422, detail="Can only update draft purchase requests")
    
    # Validate vendor exists if provided
    update_dict = data.model_dump(exclude_unset=True)
    if "vendor_id" in update_dict and update_dict["vendor_id"]:
        if update_dict["vendor_id"] not in store[VENDORS]:
            raise HTTPException(status_code=404, detail="Vendor not found")
    
    # Validate delivery date
    if "delivery_date" in update_dict:
        today = date.today()
        min_delivery_date = today + timedelta(days=3)
        if update_dict["delivery_date"] < min_delivery_date:
            raise HTTPException(status_code=422, detail="Delivery date must be at least 3 business days from today")
        update_dict["delivery_date"] = update_dict["delivery_date"].isoformat()
    
    for field, value in update_dict.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

def delete_purchase_request(store: dict[str, Any], request_id: str) -> bool:
    record = store[PURCHASE_REQUESTS].get(request_id)
    if not record:
        return False
    
    # Only allow deletion of draft requests
    if record.get("status") != "draft":
        raise HTTPException(status_code=422, detail="Can only delete draft purchase requests")
    
    # Delete related approvals
    approval_ids_to_delete = [
        approval_id for approval_id, approval in store[APPROVALS].items()
        if approval.get("purchase_request_id") == request_id
    ]
    for approval_id in approval_ids_to_delete:
        del store[APPROVALS][approval_id]
    
    del store[PURCHASE_REQUESTS][request_id]
    return True

def submit_purchase_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    record = store[PURCHASE_REQUESTS].get(request_id)
    if not record:
        return None
    
    if record.get("status") != "draft":
        raise HTTPException(status_code=422, detail="Can only submit draft purchase requests")
    
    record["status"] = "submitted"
    record["updated_at"] = datetime.utcnow()
    
    # Create approval workflow based on amount
    _create_approval_workflow(store, request_id, record.get("total_amount", 0), record.get("category"))
    
    return record

def _create_approval_workflow(store: dict[str, Any], request_id: str, amount: float, category: str):
    """Create approval workflow based on business rules"""
    # Determine required approval tiers based on amount
    tiers = []
    if amount < 5000:
        tiers = ["tier1"]
    elif amount < 25000:
        tiers = ["tier1", "tier2"]
    elif amount < 100000:
        tiers = ["tier1", "tier2", "tier3"]
    elif amount < 500000:
        tiers = ["tier1", "tier2", "tier3", "tier4"]
    else:
        tiers = ["tier1", "tier2", "tier3", "tier4", "tier5"]
    
    # IT Equipment over $10K requires additional compliance approval
    if category == "IT Equipment" and amount > 10000:
        tiers.append("tier3")  # Compliance tier
    
    now = datetime.utcnow()
    
    for tier in tiers:
        approval_id = str(uuid.uuid4())
        approval = {
            "id": approval_id,
            "purchase_request_id": request_id,
            "approver_id": f"approver-{tier}",  # Mock approver IDs
            "approval_tier": tier,
            "status": "pending",
            "comments": None,
            "decision_date": None,
            "escalation_date": None,
            "created_at": now,
            "updated_at": now,
        }
        store[APPROVALS][approval_id] = approval

# Approval Functions
def get_approvals(store: dict[str, Any], status: str = None, approver_id: str = None,
                 approval_tier: str = None, page: int = 1, page_size: int = 25) -> dict:
    items = list(store[APPROVALS].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if approver_id:
        items = [i for i in items if i.get("approver_id") == approver_id]
    if approval_tier:
        items = [i for i in items if i.get("approval_tier") == approval_tier]
    
    # Sort by created_at asc (oldest first for pending approvals)
    items.sort(key=lambda i: i.get("created_at") or "")
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_approval(store: dict[str, Any], approval_id: str) -> Optional[dict]:
    return store[APPROVALS].get(approval_id)

def approve_request(store: dict[str, Any], approval_id: str, comments: str) -> Optional[dict]:
    approval = store[APPROVALS].get(approval_id)
    if not approval:
        return None
    
    if approval.get("status") != "pending":
        raise HTTPException(status_code=422, detail="Can only approve pending approvals")
    
    now = datetime.utcnow()
    approval["status"] = "approved"
    approval["comments"] = comments
    approval["decision_date"] = now
    approval["updated_at"] = now
    
    # Check if all approvals for this PR are complete
    request_id = approval["purchase_request_id"]
    all_approvals = [a for a in store[APPROVALS].values() if a["purchase_request_id"] == request_id]
    
    if all(a["status"] == "approved" for a in all_approvals):
        # Mark PR as approved
        pr = store[PURCHASE_REQUESTS].get(request_id)
        if pr:
            pr["status"] = "approved"
            pr["updated_at"] = now
    
    return approval

def reject_request(store: dict[str, Any], approval_id: str, comments: str) -> Optional[dict]:
    approval = store[APPROVALS].get(approval_id)
    if not approval:
        return None
    
    if approval.get("status") != "pending":
        raise HTTPException(status_code=422, detail="Can only reject pending approvals")
    
    now = datetime.utcnow()
    approval["status"] = "rejected"
    approval["comments"] = comments
    approval["decision_date"] = now
    approval["updated_at"] = now
    
    # Mark PR as rejected
    request_id = approval["purchase_request_id"]
    pr = store[PURCHASE_REQUESTS].get(request_id)
    if pr:
        pr["status"] = "rejected"
        pr["updated_at"] = now
    
    return approval

# Purchase Order Functions
def create_purchase_order(store: dict[str, Any], data: PurchaseOrderCreate) -> dict:
    # Validate purchase request exists and is approved
    pr = store[PURCHASE_REQUESTS].get(data.purchase_request_id)
    if not pr:
        raise HTTPException(status_code=404, detail="Purchase request not found")
    if pr.get("status") != "approved":
        raise HTTPException(status_code=422, detail="Purchase request must be approved")
    
    # Validate vendor exists and is active
    vendor = store[VENDORS].get(data.vendor_id)
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")
    if vendor.get("status") != "active":
        raise HTTPException(status_code=422, detail="Vendor must be active")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "po_number": _next_po_number(store),
        **data.model_dump(),
        "total_amount": pr["total_amount"],
        "currency": pr["currency"],
        "status": "draft",
        "sent_date": None,
        "acknowledgment_date": None,
        "delivery_date": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[PURCHASE_ORDERS][record_id] = record
    
    # Update vendor total_orders count
    _update_vendor_metrics(store, data.vendor_id)
    
    return record

def get_purchase_orders(store: dict[str, Any], status: str = None, vendor_id: str = None,
                       po_number: str = None, page: int = 1, page_size: int = 25) -> dict:
    items = list(store[PURCHASE_ORDERS].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if vendor_id:
        items = [i for i in items if i.get("vendor_id") == vendor_id]
    if po_number:
        items = [i for i in items if po_number.lower() in i.get("po_number", "").lower()]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_purchase_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    return store[PURCHASE_ORDERS].get(order_id)

def update_purchase_order(store: dict[str, Any], order_id: str, data: PurchaseOrderUpdate) -> Optional[dict]:
    record = store[PURCHASE_ORDERS].get(order_id)
    if not record:
        return None
    
    update_dict = data.model_dump(exclude_unset=True)
    
    # Handle status transitions with timestamps
    if "status" in update_dict:
        new_status = update_dict["status"]
        now = datetime.utcnow()
        
        if new_status == "sent" and record.get("status") == "draft":
            record["sent_date"] = now
        elif new_status == "acknowledged":
            record["acknowledgment_date"] = now
        elif new_status == "delivered":
            record["delivery_date"] = now
    
    for field, value in update_dict.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

# Vendor Functions
def create_vendor(store: dict[str, Any], data: VendorCreate) -> dict:
    # Check for unique name and email
    for vendor in store[VENDORS].values():
        if vendor.get("name") == data.name:
            raise HTTPException(status_code=422, detail="Vendor name already exists")
        if vendor.get("contact_email") == data.contact_email:
            raise HTTPException(status_code=422, detail="Contact email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "vendor_code": _next_vendor_code(store),
        **data.model_dump(),
        "performance_score": 0.0,
        "total_orders": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    store[VENDORS][record_id] = record
    return record

def get_vendors(store: dict[str, Any], status: str = None, category: str = None,
               search: str = None, page: int = 1, page_size: int = 25) -> dict:
    items = list(store[VENDORS].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if category:
        items = [i for i in items if category in (i.get("preferred_categories") or [])]
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in i.get("name", "").lower() or 
                search_lower in i.get("contact_email", "").lower()]
    
    # Sort by name asc
    items.sort(key=lambda i: i.get("name") or "")
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_vendor(store: dict[str, Any], vendor_id: str) -> Optional[dict]:
    vendor = store[VENDORS].get(vendor_id)
    if vendor:
        # Update computed fields
        _update_vendor_metrics(store, vendor_id)
        return store[VENDORS][vendor_id]
    return None

def update_vendor(store: dict[str, Any], vendor_id: str, data: VendorUpdate) -> Optional[dict]:
    record = store[VENDORS].get(vendor_id)
    if not record:
        return None
    
    update_dict = data.model_dump(exclude_unset=True)
    
    # Check for unique name and email (excluding current record)
    if "name" in update_dict:
        for v_id, vendor in store[VENDORS].items():
            if v_id != vendor_id and vendor.get("name") == update_dict["name"]:
                raise HTTPException(status_code=422, detail="Vendor name already exists")
    
    if "contact_email" in update_dict:
        for v_id, vendor in store[VENDORS].items():
            if v_id != vendor_id and vendor.get("contact_email") == update_dict["contact_email"]:
                raise HTTPException(status_code=422, detail="Contact email already exists")
    
    for field, value in update_dict.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

def delete_vendor(store: dict[str, Any], vendor_id: str) -> bool:
    record = store[VENDORS].get(vendor_id)
    if not record:
        return False
    
    # Check if vendor has active purchase orders
    active_pos = [po for po in store[PURCHASE_ORDERS].values() 
                  if po.get("vendor_id") == vendor_id and po.get("status") != "cancelled"]
    if active_pos:
        raise HTTPException(status_code=422, detail="Cannot delete vendor with active purchase orders")
    
    # Soft delete - set status to inactive
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    
    return True

def _update_vendor_metrics(store: dict[str, Any], vendor_id: str):
    """Update computed vendor metrics"""
    vendor = store[VENDORS].get(vendor_id)
    if not vendor:
        return
    
    # Count total orders (not cancelled)
    total_orders = len([po for po in store[PURCHASE_ORDERS].values() 
                       if po.get("vendor_id") == vendor_id and po.get("status") != "cancelled"])
    
    # Calculate performance score (placeholder logic)
    delivered_orders = len([po for po in store[PURCHASE_ORDERS].values() 
                           if po.get("vendor_id") == vendor_id and po.get("status") == "delivered"])
    
    if total_orders > 0:
        performance_score = (delivered_orders / total_orders) * 100
    else:
        performance_score = 0.0
    
    vendor["total_orders"] = total_orders
    vendor["performance_score"] = round(performance_score, 2)
    vendor["updated_at"] = datetime.utcnow()

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed vendors first
    if not store[VENDORS]:
        vendors_data = [
            {
                "name": "TechPro Solutions",
                "contact_email": "orders@techpro.com",
                "contact_phone": "+1-555-0101",
                "address": "123 Technology Dr, San Francisco, CA 94105",
                "tax_id": "12-3456789",
                "preferred_categories": ["IT Equipment", "Professional Services"],
                "payment_terms": "Net 30",
                "status": "active"
            },
            {
                "name": "Office Supplies Inc",
                "contact_email": "sales@officesupplies.com",
                "contact_phone": "+1-555-0202",
                "address": "456 Business Blvd, New York, NY 10001",
                "tax_id": "23-4567890",
                "preferred_categories": ["Facilities", "Other"],
                "payment_terms": "Net 15",
                "status": "active"
            },
            {
                "name": "Compliance Experts LLC",
                "contact_email": "info@complianceexperts.com",
                "contact_phone": "+1-555-0303",
                "address": "789 Legal Ave, Washington, DC 20001",
                "tax_id": "34-5678901",
                "preferred_categories": ["Compliance", "Professional Services"],
                "payment_terms": "Net 45",
                "status": "active"
            }
        ]
        
        for vendor_data in vendors_data:
            from src.schemas import VendorCreate
            create_vendor(store, VendorCreate(**vendor_data))
    
    # Seed purchase requests
    if not store[PURCHASE_REQUESTS]:
        vendors = list(store[VENDORS].values())
        today = date.today()
        
        pr_data = [
            {
                "requester_id": "emp-001",
                "title": "New Development Workstations",
                "description": "High-performance workstations for the development team including monitors, keyboards, and mice",
                "category": "IT Equipment",
                "justification_type": "New Capability",
                "justification_text": "Current hardware is outdated and affecting productivity",
                "total_amount": 15000.00,
                "currency": "USD",
                "delivery_date": today + timedelta(days=14),
                "vendor_id": vendors[0]["id"] if vendors else None
            },
            {
                "requester_id": "emp-002", 
                "title": "Legal Compliance Review",
                "description": "Annual compliance audit and review services for regulatory requirements",
                "category": "Compliance",
                "justification_type": "Compliance/Regulatory",
                "justification_text": "Required annual compliance review",
                "total_amount": 25000.00,
                "currency": "USD",
                "delivery_date": today + timedelta(days=30),
                "vendor_id": vendors[2]["id"] if len(vendors) > 2 else None
            },
            {
                "requester_id": "emp-003",
                "title": "Office Furniture Upgrade",
                "description": "Ergonomic chairs and standing desks for the marketing team",
                "category": "Facilities",
                "justification_type": "Cost Optimization",
                "justification_text": "Improve employee comfort and reduce health-related expenses",
                "total_amount": 8000.00,
                "currency": "USD", 
                "delivery_date": today + timedelta(days=21),
                "vendor_id": vendors[1]["id"] if len(vendors) > 1 else None
            }
        ]
        
        for pr in pr_data:
            from src.schemas import PurchaseRequestCreate
            create_purchase_request(store, PurchaseRequestCreate(**pr))