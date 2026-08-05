import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from src.schemas import (
    InventoryItemRequest, InventoryItemUpdate,
    PurchaseRequestRequest, PurchaseRequestUpdate,
    WarehouseReceiptRequest, WarehouseReceiptUpdate
)

# Collection keys
INVENTORY_ITEMS = "inventory_items"
PURCHASE_REQUESTS = "purchase_requests"
WAREHOUSE_RECEIPTS = "warehouse_receipts"

# Inventory Item Functions
def create_inventory_item(store: dict[str, Any], data: InventoryItemRequest) -> dict:
    # Check for unique sku_code
    for item in store[INVENTORY_ITEMS].values():
        if item["sku_code"] == data.sku_code:
            raise ValueError("SKU code already exists")
    
    # Validate constraints
    if data.max_stock_level < data.min_stock_level:
        raise ValueError("Max stock level must be >= min stock level")
    if data.reorder_point > data.max_stock_level:
        raise ValueError("Reorder point must be <= max stock level")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": _calculate_inventory_status(data.on_hand_qty, data.min_stock_level, data.reorder_point),
        "created_at": now,
        "updated_at": now,
    }
    store[INVENTORY_ITEMS][record_id] = record
    return record

def get_inventory_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    item = store[INVENTORY_ITEMS].get(item_id)
    if item:
        # Recalculate status on read
        item["status"] = _calculate_inventory_status(
            item["on_hand_qty"], item["min_stock_level"], item["reorder_point"]
        )
    return item

def get_inventory_items(store: dict[str, Any], sku_code: str = None, status: str = None, 
                       classification: str = None, sort_by: str = "created_at", 
                       order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = []
    for item in store[INVENTORY_ITEMS].values():
        # Recalculate status for each item
        item["status"] = _calculate_inventory_status(
            item["on_hand_qty"], item["min_stock_level"], item["reorder_point"]
        )
        items.append(item)
    
    # Apply filters
    if sku_code:
        items = [i for i in items if sku_code.lower() in i["sku_code"].lower()]
    if status:
        items = [i for i in items if i["status"] == status]
    if classification:
        items = [i for i in items if i["classification"] == classification]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by, ""), reverse=reverse)
    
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

def update_inventory_item(store: dict[str, Any], item_id: str, data: InventoryItemRequest) -> Optional[dict]:
    record = store[INVENTORY_ITEMS].get(item_id)
    if not record:
        return None
    
    # Check for unique sku_code if it's being changed
    if data.sku_code != record["sku_code"]:
        for other_item in store[INVENTORY_ITEMS].values():
            if other_item["id"] != item_id and other_item["sku_code"] == data.sku_code:
                raise ValueError("SKU code already exists")
    
    # Validate constraints
    if data.max_stock_level < data.min_stock_level:
        raise ValueError("Max stock level must be >= min stock level")
    if data.reorder_point > data.max_stock_level:
        raise ValueError("Reorder point must be <= max stock level")
    
    # Update fields
    for field, value in data.model_dump().items():
        record[field] = value
    
    # Recalculate status
    record["status"] = _calculate_inventory_status(
        record["on_hand_qty"], record["min_stock_level"], record["reorder_point"]
    )
    record["updated_at"] = datetime.utcnow()
    
    return record

def delete_inventory_item(store: dict[str, Any], item_id: str) -> bool:
    if item_id not in store[INVENTORY_ITEMS]:
        return False
    
    # Cascade delete related purchase requests and warehouse receipts
    to_delete_requests = []
    for pr_id, pr in store[PURCHASE_REQUESTS].items():
        if pr["inventory_item_id"] == item_id:
            to_delete_requests.append(pr_id)
    
    for pr_id in to_delete_requests:
        # Delete associated warehouse receipts first
        to_delete_receipts = []
        for wr_id, wr in store[WAREHOUSE_RECEIPTS].items():
            if wr["purchase_request_id"] == pr_id:
                to_delete_receipts.append(wr_id)
        
        for wr_id in to_delete_receipts:
            del store[WAREHOUSE_RECEIPTS][wr_id]
        
        del store[PURCHASE_REQUESTS][pr_id]
    
    del store[INVENTORY_ITEMS][item_id]
    return True

def _calculate_inventory_status(on_hand_qty: int, min_stock_level: int, reorder_point: int) -> str:
    if on_hand_qty == 0:
        return "out_of_stock"
    elif on_hand_qty <= reorder_point:
        return "reorder_needed"
    elif on_hand_qty < min_stock_level:
        return "low_stock"
    else:
        return "in_stock"

# Purchase Request Functions
def create_purchase_request(store: dict[str, Any], data: PurchaseRequestRequest) -> dict:
    # Validate inventory item exists
    inventory_item = store[INVENTORY_ITEMS].get(data.inventory_item_id)
    if not inventory_item:
        raise ValueError("Inventory item not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    request_number = _next_purchase_request_number(store)
    total_amount = Decimal(str(data.requested_qty)) * inventory_item["cost_per_unit"]
    
    # Auto-assign approver based on amount
    approver_id = None
    if total_amount >= 5000:
        approver_id = "finance-dept"  # Finance approval
    elif total_amount >= 1000:
        approver_id = "manager-dept"  # Manager approval
    # else: auto-approve for < $1000
    
    status = "approved" if total_amount < 1000 else "pending"
    
    record = {
        "id": record_id,
        "request_number": request_number,
        "inventory_item_id": data.inventory_item_id,
        "sku_code": inventory_item["sku_code"],
        "description": inventory_item["description"],
        "requested_qty": data.requested_qty,
        "cost_center": data.cost_center,
        "justification": data.justification,
        "priority": data.priority,
        "status": status,
        "total_amount": total_amount,
        "approver_id": approver_id,
        "approved_at": now if status == "approved" else None,
        "approval_comments": "Auto-approved (under $1000)" if status == "approved" else None,
        "rejection_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store[PURCHASE_REQUESTS][record_id] = record
    return record

def get_purchase_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    return store[PURCHASE_REQUESTS].get(request_id)

def get_purchase_requests(store: dict[str, Any], status: str = None, priority: str = None,
                         approver_id: str = None, sort_by: str = "created_at", order: str = "desc",
                         page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PURCHASE_REQUESTS].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i["status"] == status]
    if priority:
        items = [i for i in items if i["priority"] == priority]
    if approver_id:
        items = [i for i in items if i["approver_id"] == approver_id]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by, ""), reverse=reverse)
    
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

def update_purchase_request(store: dict[str, Any], request_id: str, data: PurchaseRequestRequest) -> Optional[dict]:
    record = store[PURCHASE_REQUESTS].get(request_id)
    if not record:
        return None
    
    # Validate inventory item exists if it's being changed
    if data.inventory_item_id != record["inventory_item_id"]:
        inventory_item = store[INVENTORY_ITEMS].get(data.inventory_item_id)
        if not inventory_item:
            raise ValueError("Inventory item not found")
        
        # Update related fields
        record["sku_code"] = inventory_item["sku_code"]
        record["description"] = inventory_item["description"]
        total_amount = Decimal(str(data.requested_qty)) * inventory_item["cost_per_unit"]
        record["total_amount"] = total_amount
    else:
        # Recalculate total amount if quantity changed
        inventory_item = store[INVENTORY_ITEMS][record["inventory_item_id"]]
        total_amount = Decimal(str(data.requested_qty)) * inventory_item["cost_per_unit"]
        record["total_amount"] = total_amount
    
    # Update other fields
    record["inventory_item_id"] = data.inventory_item_id
    record["requested_qty"] = data.requested_qty
    record["cost_center"] = data.cost_center
    record["justification"] = data.justification
    record["priority"] = data.priority
    record["updated_at"] = datetime.utcnow()
    
    return record

def approve_purchase_request(store: dict[str, Any], request_id: str, comments: str) -> Optional[dict]:
    record = store[PURCHASE_REQUESTS].get(request_id)
    if not record:
        return None
    
    if record["status"] != "pending":
        raise ValueError("Only pending requests can be approved")
    
    record["status"] = "approved"
    record["approver_id"] = "current-user"  # In a real app, get from auth context
    record["approved_at"] = datetime.utcnow()
    record["approval_comments"] = comments
    record["updated_at"] = datetime.utcnow()
    
    return record

def reject_purchase_request(store: dict[str, Any], request_id: str, reason: str) -> Optional[dict]:
    record = store[PURCHASE_REQUESTS].get(request_id)
    if not record:
        return None
    
    if record["status"] != "pending":
        raise ValueError("Only pending requests can be rejected")
    
    record["status"] = "rejected"
    record["rejection_reason"] = reason
    record["updated_at"] = datetime.utcnow()
    
    return record

def _next_purchase_request_number(store: dict[str, Any]) -> str:
    count = len(store[PURCHASE_REQUESTS])
    return f"PR-{count + 1:04d}"

# Warehouse Receipt Functions
def create_warehouse_receipt(store: dict[str, Any], data: WarehouseReceiptRequest) -> dict:
    # Validate purchase request exists and is approved
    purchase_request = store[PURCHASE_REQUESTS].get(data.purchase_request_id)
    if not purchase_request:
        raise ValueError("Purchase request not found")
    if purchase_request["status"] != "approved":
        raise ValueError("Purchase request must be approved")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    receipt_number = _next_warehouse_receipt_number(store)
    
    # Determine status based on received_qty
    status = "received" if data.received_qty is not None else "pending"
    received_date = now.date() if data.received_qty is not None else None
    
    record = {
        "id": record_id,
        "receipt_number": receipt_number,
        "purchase_request_id": data.purchase_request_id,
        "request_number": purchase_request["request_number"],
        "sku_code": purchase_request["sku_code"],
        "expected_qty": purchase_request["requested_qty"],
        "expected_date": data.expected_date,
        "received_qty": data.received_qty,
        "received_date": received_date,
        "variance_notes": data.variance_notes,
        "inspection_notes": data.inspection_notes,
        "status": status,
        "created_at": now,
        "updated_at": now,
    }
    store[WAREHOUSE_RECEIPTS][record_id] = record
    return record

def get_warehouse_receipt(store: dict[str, Any], receipt_id: str) -> Optional[dict]:
    return store[WAREHOUSE_RECEIPTS].get(receipt_id)

def get_warehouse_receipts(store: dict[str, Any], status: str = None, purchase_request_id: str = None,
                          sort_by: str = "created_at", order: str = "desc",
                          page: int = 1, page_size: int = 20) -> dict:
    items = list(store[WAREHOUSE_RECEIPTS].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i["status"] == status]
    if purchase_request_id:
        items = [i for i in items if i["purchase_request_id"] == purchase_request_id]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by, ""), reverse=reverse)
    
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

def update_warehouse_receipt(store: dict[str, Any], receipt_id: str, data: WarehouseReceiptRequest) -> Optional[dict]:
    record = store[WAREHOUSE_RECEIPTS].get(receipt_id)
    if not record:
        return None
    
    # Validate purchase request exists if it's being changed
    if data.purchase_request_id != record["purchase_request_id"]:
        purchase_request = store[PURCHASE_REQUESTS].get(data.purchase_request_id)
        if not purchase_request:
            raise ValueError("Purchase request not found")
        if purchase_request["status"] != "approved":
            raise ValueError("Purchase request must be approved")
        
        # Update related fields
        record["request_number"] = purchase_request["request_number"]
        record["sku_code"] = purchase_request["sku_code"]
        record["expected_qty"] = purchase_request["requested_qty"]
    
    # Update fields
    record["purchase_request_id"] = data.purchase_request_id
    record["expected_date"] = data.expected_date
    record["variance_notes"] = data.variance_notes
    record["inspection_notes"] = data.inspection_notes
    
    # Handle received_qty and status changes
    if data.received_qty is not None and record.get("received_qty") is None:
        # First time setting received_qty
        record["received_qty"] = data.received_qty
        record["received_date"] = datetime.utcnow().date()
        record["status"] = "received"
    elif data.received_qty is not None:
        record["received_qty"] = data.received_qty
    
    record["updated_at"] = datetime.utcnow()
    return record

def _next_warehouse_receipt_number(store: dict[str, Any]) -> str:
    count = len(store[WAREHOUSE_RECEIPTS])
    return f"WR-{count + 1:04d}"

# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    # Get inventory items with current status
    inventory_items = []
    for item in store[INVENTORY_ITEMS].values():
        item["status"] = _calculate_inventory_status(
            item["on_hand_qty"], item["min_stock_level"], item["reorder_point"]
        )
        inventory_items.append(item)
    
    # Count low stock items (low_stock + out_of_stock + reorder_needed)
    low_stock_items = sum(
        1 for item in inventory_items
        if item["status"] in ["low_stock", "out_of_stock", "reorder_needed"]
    )
    
    # Count pending approvals
    pending_approvals = sum(
        1 for pr in store[PURCHASE_REQUESTS].values()
        if pr["status"] == "pending"
    )
    
    # Count pending receipts
    pending_receipts = sum(
        1 for wr in store[WAREHOUSE_RECEIPTS].values()
        if wr["status"] == "pending"
    )
    
    # Count critical alerts (critical priority requests)
    critical_alerts = sum(
        1 for pr in store[PURCHASE_REQUESTS].values()
        if pr["priority"] == "critical" and pr["status"] == "pending"
    )
    
    # Total purchase value (approved requests)
    total_purchase_value = sum(
        pr["total_amount"] for pr in store[PURCHASE_REQUESTS].values()
        if pr["status"] == "approved"
    )
    
    # Average approval time (mock calculation)
    approved_requests = [
        pr for pr in store[PURCHASE_REQUESTS].values()
        if pr["status"] == "approved" and pr["approved_at"]
    ]
    
    if approved_requests:
        total_approval_hours = 0
        for pr in approved_requests:
            if pr["approved_at"]:
                approval_time = pr["approved_at"] - pr["created_at"]
                total_approval_hours += approval_time.total_seconds() / 3600
        avg_approval_time_hours = Decimal(str(total_approval_hours / len(approved_requests)))
    else:
        avg_approval_time_hours = Decimal("0")
    
    return {
        "low_stock_items": low_stock_items,
        "pending_approvals": pending_approvals,
        "pending_receipts": pending_receipts,
        "critical_alerts": critical_alerts,
        "total_purchase_value": Decimal(str(total_purchase_value)),
        "avg_approval_time_hours": avg_approval_time_hours,
    }

# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    if store[INVENTORY_ITEMS]:
        return  # Already seeded
    
    today = date.today()
    
    # Create sample inventory items
    sample_items = [
        InventoryItemRequest(
            sku_code="SKU-001",
            description="Office Paper A4 White 80gsm",
            classification="B",
            on_hand_qty=50,
            min_stock_level=100,
            max_stock_level=500,
            reorder_point=120,
            cost_per_unit=Decimal("5.99"),
            supplier_code="SUP-001",
            lead_time_days=7
        ),
        InventoryItemRequest(
            sku_code="SKU-002", 
            description="Ballpoint Pens Blue - Pack of 12",
            classification="C",
            on_hand_qty=200,
            min_stock_level=50,
            max_stock_level=300,
            reorder_point=75,
            cost_per_unit=Decimal("12.50"),
            supplier_code="SUP-002",
            lead_time_days=14
        ),
        InventoryItemRequest(
            sku_code="SKU-003",
            description="Laser Printer Toner Cartridge Black",
            classification="A",
            on_hand_qty=5,
            min_stock_level=10,
            max_stock_level=50,
            reorder_point=15,
            cost_per_unit=Decimal("89.99"),
            supplier_code="SUP-003",
            lead_time_days=3
        ),
        InventoryItemRequest(
            sku_code="SKU-004",
            description="Ergonomic Office Chair",
            classification="A",
            on_hand_qty=0,
            min_stock_level=5,
            max_stock_level=25,
            reorder_point=8,
            cost_per_unit=Decimal("299.99"),
            supplier_code="SUP-004",
            lead_time_days=21
        ),
    ]
    
    created_items = []
    for item_data in sample_items:
        created_item = create_inventory_item(store, item_data)
        created_items.append(created_item)
    
    # Create sample purchase requests
    sample_requests = [
        PurchaseRequestRequest(
            inventory_item_id=created_items[0]["id"],
            requested_qty=100,
            cost_center="ADMIN-001",
            justification="Running low on office supplies",
            priority="normal"
        ),
        PurchaseRequestRequest(
            inventory_item_id=created_items[2]["id"],
            requested_qty=20,
            cost_center="IT-001",
            justification="Critical printer supplies needed urgently",
            priority="critical"
        ),
        PurchaseRequestRequest(
            inventory_item_id=created_items[3]["id"],
            requested_qty=10,
            cost_center="HR-001",
            justification="New employee workstations",
            priority="high"
        ),
    ]
    
    created_requests = []
    for req_data in sample_requests:
        created_request = create_purchase_request(store, req_data)
        created_requests.append(created_request)
    
    # Approve some requests manually for demo
    if len(created_requests) > 1:
        approve_purchase_request(store, created_requests[1]["id"], "Approved for critical needs")
    
    # Create sample warehouse receipts
    sample_receipts = [
        WarehouseReceiptRequest(
            purchase_request_id=created_requests[0]["id"],
            expected_date=today + timedelta(days=7),
            variance_notes="Standard delivery expected"
        ),
        WarehouseReceiptRequest(
            purchase_request_id=created_requests[1]["id"],
            expected_date=today + timedelta(days=3),
            received_qty=18,
            variance_notes="Received 18 instead of 20 - 2 items damaged",
            inspection_notes="Items inspected - good condition except for 2 damaged units"
        ),
    ]
    
    for receipt_data in sample_receipts:
        create_warehouse_receipt(store, receipt_data)