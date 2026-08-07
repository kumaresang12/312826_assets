"""Core business logic and data operations."""
import uuid
from datetime import datetime, date
from typing import Any, Optional
from src.schemas import (
    ProductCreate,
    ProductUpdate,
    OrderCreate,
    OrderUpdate,
    ShipmentCreate,
    ShipmentUpdate,
)

# Collection names
PRODUCTS = "products"
ORDERS = "orders"
ORDER_ITEMS = "order_items"
SHIPMENTS = "shipments"

# Counters for sequential identifiers
_order_counter = 0
_shipment_counter = 0


def _next_order_number(store: dict[str, Any]) -> str:
    """Generate next order number."""
    global _order_counter
    _order_counter = max(_order_counter, len(store[ORDERS]))
    _order_counter += 1
    return f"ORD-{_order_counter:06d}"


def _next_tracking_number(store: dict[str, Any]) -> str:
    """Generate next tracking number."""
    global _shipment_counter
    _shipment_counter = max(_shipment_counter, len(store[SHIPMENTS]))
    _shipment_counter += 1
    return f"SHIP-{_shipment_counter:06d}"


# Product Functions
def create_product(store: dict[str, Any], data: ProductCreate) -> Optional[dict]:
    """Create a new product."""
    # Check SKU uniqueness
    for product in store[PRODUCTS].values():
        if product["sku"] == data.sku:
            return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[PRODUCTS][record_id] = record
    return record


def get_product(store: dict[str, Any], product_id: str) -> Optional[dict]:
    """Get a product by ID."""
    return store[PRODUCTS].get(product_id)


def list_products(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List products with filtering, sorting, and pagination."""
    items = list(store[PRODUCTS].values())

    # Search by name or SKU
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("sku", "").lower()
        ]

    # Filter by category
    if category:
        items = [i for i in items if i.get("category") == category]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = order == "desc"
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_product(store: dict[str, Any], product_id: str, data: ProductUpdate) -> Optional[dict]:
    """Update a product."""
    record = store[PRODUCTS].get(product_id)
    if not record:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_product(store: dict[str, Any], product_id: str) -> str:
    """Delete a product."""
    if product_id not in store[PRODUCTS]:
        return "not_found"

    # Check if product is referenced by any order items
    for item in store[ORDER_ITEMS].values():
        if item.get("product_id") == product_id:
            return "referenced"

    del store[PRODUCTS][product_id]
    return "deleted"


# Order Functions
def create_order(store: dict[str, Any], data: OrderCreate) -> Any:
    """Create a new order with items."""
    # Validate all products exist and have sufficient stock
    for item in data.items:
        product = store[PRODUCTS].get(item.product_id)
        if not product:
            return f"product_not_found:{item.product_id}"
        if product["stock_quantity"] < item.quantity:
            return f"insufficient_stock:{item.product_id}"

    # Create order
    order_id = str(uuid.uuid4())
    now = datetime.utcnow()
    order_number = _next_order_number(store)

    total_amount = 0.0
    order_items = []

    # Create order items and calculate total
    for item in data.items:
        product = store[PRODUCTS][item.product_id]
        unit_price = product["price"]
        line_total = unit_price * item.quantity
        total_amount += line_total

        item_id = str(uuid.uuid4())
        order_item = {
            "id": item_id,
            "order_id": order_id,
            "product_id": item.product_id,
            "product_name": product["name"],
            "quantity": item.quantity,
            "unit_price": unit_price,
            "line_total": line_total,
        }
        store[ORDER_ITEMS][item_id] = order_item
        order_items.append(order_item)

        # Decrement stock
        product["stock_quantity"] -= item.quantity
        product["updated_at"] = now

    order = {
        "id": order_id,
        "order_number": order_number,
        "customer_name": data.customer_name,
        "customer_email": data.customer_email,
        "shipping_address": data.shipping_address,
        "status": "pending",
        "total_amount": total_amount,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[ORDERS][order_id] = order

    return {**order, "items": order_items}


def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    """Get an order by ID."""
    return store[ORDERS].get(order_id)


def get_order_with_items(store: dict[str, Any], order_id: str) -> Optional[dict]:
    """Get an order with its items."""
    order = store[ORDERS].get(order_id)
    if not order:
        return None

    items = [
        item for item in store[ORDER_ITEMS].values()
        if item.get("order_id") == order_id
    ]
    return {**order, "items": items}


def list_orders(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List orders with filtering, sorting, and pagination."""
    items = list(store[ORDERS].values())

    # Search by order_number or customer_name
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("order_number", "").lower()
            or search_lower in i.get("customer_name", "").lower()
        ]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by date range
    if date_from:
        date_from_dt = datetime.strptime(date_from, "%Y-%m-%d")
        items = [i for i in items if i.get("created_at") and i["created_at"] >= date_from_dt]

    if date_to:
        date_to_dt = datetime.strptime(date_to, "%Y-%m-%d").replace(hour=23, minute=59, second=59)
        items = [i for i in items if i.get("created_at") and i["created_at"] <= date_to_dt]

    # Sort
    reverse = order == "desc"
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_order(store: dict[str, Any], order_id: str, data: OrderUpdate) -> Optional[dict]:
    """Update an order."""
    order = store[ORDERS].get(order_id)
    if not order:
        return None

    old_status = order.get("status")
    update_data = data.model_dump(exclude_unset=True)

    # If cancelling, restore stock
    new_status = update_data.get("status")
    if new_status == "cancelled" and old_status != "cancelled":
        for item in store[ORDER_ITEMS].values():
            if item.get("order_id") == order_id:
                product = store[PRODUCTS].get(item["product_id"])
                if product:
                    product["stock_quantity"] += item["quantity"]
                    product["updated_at"] = datetime.utcnow()

    for field, value in update_data.items():
        order[field] = value
    order["updated_at"] = datetime.utcnow()
    return order


def delete_order(store: dict[str, Any], order_id: str) -> str:
    """Delete an order."""
    order = store[ORDERS].get(order_id)
    if not order:
        return "not_found"

    if order.get("status") != "pending":
        return "not_pending"

    # Restore stock
    for item in list(store[ORDER_ITEMS].values()):
        if item.get("order_id") == order_id:
            product = store[PRODUCTS].get(item["product_id"])
            if product:
                product["stock_quantity"] += item["quantity"]
                product["updated_at"] = datetime.utcnow()
            del store[ORDER_ITEMS][item["id"]]

    # Delete associated shipment
    for shipment_id, shipment in list(store[SHIPMENTS].items()):
        if shipment.get("order_id") == order_id:
            del store[SHIPMENTS][shipment_id]

    del store[ORDERS][order_id]
    return "deleted"


# Shipment Functions
def create_shipment(store: dict[str, Any], data: ShipmentCreate) -> Any:
    """Create a new shipment."""
    order = store[ORDERS].get(data.order_id)
    if not order:
        return "order_not_found"

    if order.get("status") not in ["confirmed", "processing"]:
        return "invalid_order_status"

    # Check if shipment already exists for this order
    for shipment in store[SHIPMENTS].values():
        if shipment.get("order_id") == data.order_id:
            return "shipment_exists"

    shipment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    tracking_number = _next_tracking_number(store)

    shipment = {
        "id": shipment_id,
        "order_id": data.order_id,
        "tracking_number": tracking_number,
        "carrier": data.carrier,
        "status": "preparing",
        "shipped_at": None,
        "estimated_delivery": data.estimated_delivery,
        "delivered_at": None,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[SHIPMENTS][shipment_id] = shipment

    # Update order status to processing
    order["status"] = "processing"
    order["updated_at"] = now

    return shipment


def get_shipment(store: dict[str, Any], shipment_id: str) -> Optional[dict]:
    """Get a shipment by ID."""
    return store[SHIPMENTS].get(shipment_id)


def list_shipments(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    carrier: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List shipments with filtering, sorting, and pagination."""
    items = list(store[SHIPMENTS].values())

    # Search by tracking_number
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("tracking_number", "").lower()
        ]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by carrier
    if carrier:
        items = [i for i in items if i.get("carrier") == carrier]

    # Sort
    reverse = order == "desc"
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_shipment(store: dict[str, Any], shipment_id: str, data: ShipmentUpdate) -> Optional[dict]:
    """Update a shipment."""
    shipment = store[SHIPMENTS].get(shipment_id)
    if not shipment:
        return None

    now = datetime.utcnow()
    update_data = data.model_dump(exclude_unset=True)
    new_status = update_data.get("status")

    # Auto-set timestamps based on status change
    if new_status == "dispatched" and shipment.get("status") != "dispatched":
        if "shipped_at" not in update_data or update_data["shipped_at"] is None:
            update_data["shipped_at"] = now
        # Update order status
        order = store[ORDERS].get(shipment["order_id"])
        if order:
            order["status"] = "shipped"
            order["updated_at"] = now

    if new_status == "delivered" and shipment.get("status") != "delivered":
        if "delivered_at" not in update_data or update_data["delivered_at"] is None:
            update_data["delivered_at"] = now
        # Update order status
        order = store[ORDERS].get(shipment["order_id"])
        if order:
            order["status"] = "delivered"
            order["updated_at"] = now

    for field, value in update_data.items():
        shipment[field] = value
    shipment["updated_at"] = now
    return shipment


def delete_shipment(store: dict[str, Any], shipment_id: str) -> str:
    """Delete a shipment."""
    shipment = store[SHIPMENTS].get(shipment_id)
    if not shipment:
        return "not_found"

    if shipment.get("status") != "preparing":
        return "not_preparing"

    del store[SHIPMENTS][shipment_id]
    return "deleted"


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store

    store = get_store()

    # Check if already seeded
    if store[PRODUCTS]:
        return

    global _order_counter, _shipment_counter
    _order_counter = 0
    _shipment_counter = 0

    now = datetime.utcnow()

    # Create sample products
    products_data = [
        {
            "sku": "ELEC-001",
            "name": "Wireless Bluetooth Headphones",
            "description": "High-quality over-ear headphones with noise cancellation",
            "price": 149.99,
            "stock_quantity": 50,
            "category": "electronics",
            "status": "active",
        },
        {
            "sku": "ELEC-002",
            "name": "USB-C Fast Charger",
            "description": "65W fast charging adapter with multiple ports",
            "price": 39.99,
            "stock_quantity": 100,
            "category": "electronics",
            "status": "active",
        },
        {
            "sku": "CLTH-001",
            "name": "Cotton T-Shirt",
            "description": "Comfortable 100% cotton t-shirt, available in multiple sizes",
            "price": 24.99,
            "stock_quantity": 200,
            "category": "clothing",
            "status": "active",
        },
        {
            "sku": "HOME-001",
            "name": "Stainless Steel Water Bottle",
            "description": "Insulated 750ml water bottle, keeps drinks cold for 24 hours",
            "price": 29.99,
            "stock_quantity": 75,
            "category": "home",
            "status": "active",
        },
        {
            "sku": "FOOD-001",
            "name": "Organic Coffee Beans",
            "description": "Premium single-origin coffee beans, 1lb bag",
            "price": 18.99,
            "stock_quantity": 150,
            "category": "food",
            "status": "active",
        },
    ]

    product_ids = []
    for p_data in products_data:
        product_id = str(uuid.uuid4())
        product = {
            "id": product_id,
            **p_data,
            "created_at": now,
            "updated_at": now,
        }
        store[PRODUCTS][product_id] = product
        product_ids.append(product_id)

    # Create sample orders
    orders_data = [
        {
            "customer_name": "John Smith",
            "customer_email": "john.smith@example.com",
            "shipping_address": "123 Main St, New York, NY 10001",
            "status": "pending",
            "notes": "Please leave at front door",
            "items": [
                {"product_idx": 0, "quantity": 1},
                {"product_idx": 2, "quantity": 2},
            ],
        },
        {
            "customer_name": "Sarah Johnson",
            "customer_email": "sarah.j@example.com",
            "shipping_address": "456 Oak Ave, Los Angeles, CA 90001",
            "status": "confirmed",
            "notes": None,
            "items": [
                {"product_idx": 1, "quantity": 2},
                {"product_idx": 3, "quantity": 1},
            ],
        },
        {
            "customer_name": "Mike Wilson",
            "customer_email": "mike.wilson@example.com",
            "shipping_address": "789 Pine Rd, Chicago, IL 60601",
            "status": "processing",
            "notes": "Gift wrap please",
            "items": [
                {"product_idx": 4, "quantity": 3},
            ],
        },
    ]

    order_ids = []
    for o_data in orders_data:
        order_id = str(uuid.uuid4())
        order_number = _next_order_number(store)

        total_amount = 0.0
        for item_data in o_data["items"]:
            product = store[PRODUCTS][product_ids[item_data["product_idx"]]]
            unit_price = product["price"]
            quantity = item_data["quantity"]
            line_total = unit_price * quantity
            total_amount += line_total

            item_id = str(uuid.uuid4())
            order_item = {
                "id": item_id,
                "order_id": order_id,
                "product_id": product["id"],
                "product_name": product["name"],
                "quantity": quantity,
                "unit_price": unit_price,
                "line_total": line_total,
            }
            store[ORDER_ITEMS][item_id] = order_item

            # Decrement stock
            product["stock_quantity"] -= quantity

        order = {
            "id": order_id,
            "order_number": order_number,
            "customer_name": o_data["customer_name"],
            "customer_email": o_data["customer_email"],
            "shipping_address": o_data["shipping_address"],
            "status": o_data["status"],
            "total_amount": total_amount,
            "notes": o_data["notes"],
            "created_at": now,
            "updated_at": now,
        }
        store[ORDERS][order_id] = order
        order_ids.append(order_id)

    # Create sample shipment for the processing order
    shipment_id = str(uuid.uuid4())
    tracking_number = _next_tracking_number(store)
    shipment = {
        "id": shipment_id,
        "order_id": order_ids[2],
        "tracking_number": tracking_number,
        "carrier": "fedex",
        "status": "preparing",
        "shipped_at": None,
        "estimated_delivery": date.today(),
        "delivered_at": None,
        "notes": "Handle with care",
        "created_at": now,
        "updated_at": now,
    }
    store[SHIPMENTS][shipment_id] = shipment