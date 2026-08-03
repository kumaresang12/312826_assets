import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    ProductCreate, ProductUpdate,
    OrderCreate, OrderUpdate, OrderItemCreate,
    InventoryUpdate, ATPCheckRequest,
    ReservationCreate
)


# Valid order status transitions
VALID_TRANSITIONS = {
    "CART_ACTIVE": ["CHECKOUT_INITIATED", "CANCELLED"],
    "CHECKOUT_INITIATED": ["ORDER_CONFIRMED", "CANCELLED"],
    "ORDER_CONFIRMED": ["READY_FOR_FULFILLMENT", "CANCELLED"],
    "READY_FOR_FULFILLMENT": ["SYNCED_TO_ERP", "CANCELLED"],
    "SYNCED_TO_ERP": ["FULFILLMENT_IN_PROGRESS"],
    "FULFILLMENT_IN_PROGRESS": ["SHIPPED"],
    "SHIPPED": [],
    "CANCELLED": []
}


def _next_order_number(store: dict[str, Any]) -> str:
    count = len(store["orders"])
    return f"ORD-{count + 1:06d}"


def _get_available_quantity(store: dict[str, Any], product_id: str) -> int:
    for inv in store["inventory"].values():
        if inv["product_id"] == product_id:
            return inv["total_quantity"] - inv["reserved_quantity"]
    return 0


def _get_inventory_by_sku(store: dict[str, Any], sku: str) -> Optional[dict]:
    for inv in store["inventory"].values():
        if inv["sku"] == sku:
            return inv
    return None


def _recalculate_order_totals(store: dict[str, Any], order_id: str) -> None:
    order = store["orders"].get(order_id)
    if not order:
        return
    items = [i for i in store["order_items"].values() if i["order_id"] == order_id]
    subtotal = sum(i["line_total"] for i in items)
    order["subtotal"] = subtotal
    order["grand_total"] = subtotal - order["discount_total"] + order["tax_total"] + order["shipping_total"]
    order["items_count"] = len(items)
    order["updated_at"] = datetime.utcnow()


# Product functions
def create_product(store: dict[str, Any], data: ProductCreate) -> Optional[dict]:
    for p in store["products"].values():
        if p["sku"] == data.sku:
            return None
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    store["products"][record_id] = record
    inv_id = str(uuid.uuid4())
    inventory_record = {
        "id": inv_id,
        "product_id": record_id,
        "sku": data.sku,
        "product_name": data.name,
        "location": "MAIN_WAREHOUSE",
        "total_quantity": 0,
        "reserved_quantity": 0,
        "safety_stock": 0,
        "reorder_point": 10,
        "last_sync_at": None,
        "updated_at": now
    }
    store["inventory"][inv_id] = inventory_record
    return {**record, "available_quantity": 0}


def get_products(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    status: str = None,
    min_price: float = None,
    max_price: float = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["products"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("sku", "").lower()]
    if category:
        items = [i for i in items if i.get("category") == category]
    if status:
        items = [i for i in items if i.get("status") == status]
    if min_price is not None:
        items = [i for i in items if i.get("price", 0) >= min_price]
    if max_price is not None:
        items = [i for i in items if i.get("price", 0) <= max_price]
    for item in items:
        item["available_quantity"] = _get_available_quantity(store, item["id"])
    if sort_by == "available_quantity":
        items.sort(key=lambda i: i.get("available_quantity", 0), reverse=(order == "desc"))
    else:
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_product(store: dict[str, Any], product_id: str) -> Optional[dict]:
    record = store["products"].get(product_id)
    if not record:
        return None
    return {**record, "available_quantity": _get_available_quantity(store, product_id)}


def update_product(store: dict[str, Any], product_id: str, data: ProductUpdate) -> Optional[dict]:
    record = store["products"].get(product_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "sku":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    for inv in store["inventory"].values():
        if inv["product_id"] == product_id:
            if data.name is not None:
                inv["product_name"] = data.name
    return {**record, "available_quantity": _get_available_quantity(store, product_id)}


def delete_product(store: dict[str, Any], product_id: str) -> bool:
    if product_id not in store["products"]:
        return False
    for item in store["order_items"].values():
        if item["product_id"] == product_id:
            return False
    inv_to_delete = None
    for inv_id, inv in store["inventory"].items():
        if inv["product_id"] == product_id:
            inv_to_delete = inv_id
            break
    if inv_to_delete:
        del store["inventory"][inv_to_delete]
    del store["products"][product_id]
    return True


# Order functions
def create_order(store: dict[str, Any], data: OrderCreate) -> dict:
    if data.items:
        for item in data.items:
            if item.product_id not in store["products"]:
                return {"error": f"Product {item.product_id} not found"}
            inv = None
            for i in store["inventory"].values():
                if i["product_id"] == item.product_id:
                    inv = i
                    break
            if inv:
                available = inv["total_quantity"] - inv["reserved_quantity"]
                if available < item.quantity:
                    return {"error": f"Insufficient inventory for product {item.product_id}"}
    order_id = str(uuid.uuid4())
    now = datetime.utcnow()
    order = {
        "id": order_id,
        "order_number": _next_order_number(store),
        "customer_email": data.customer_email,
        "customer_name": data.customer_name,
        "status": "CART_ACTIVE",
        "subtotal": 0.0,
        "tax_total": 0.0,
        "shipping_total": 0.0,
        "discount_total": 0.0,
        "grand_total": 0.0,
        "shipping_address": data.shipping_address.model_dump(),
        "billing_address": data.billing_address.model_dump() if data.billing_address else None,
        "items_count": 0,
        "order_date": now,
        "cancellation_reason": None,
        "created_at": now,
        "updated_at": now
    }
    store["orders"][order_id] = order
    if data.items:
        for item_data in data.items:
            product = store["products"][item_data.product_id]
            item_id = str(uuid.uuid4())
            line_total = item_data.quantity * product["price"]
            order_item = {
                "id": item_id,
                "order_id": order_id,
                "product_id": item_data.product_id,
                "sku": product["sku"],
                "product_name": product["name"],
                "quantity": item_data.quantity,
                "unit_price": product["price"],
                "discount_amount": 0.0,
                "tax_amount": 0.0,
                "line_total": line_total,
                "fulfillment_location": None,
                "created_at": now
            }
            store["order_items"][item_id] = order_item
            res_id = str(uuid.uuid4())
            reservation = {
                "id": res_id,
                "order_id": order_id,
                "sku": product["sku"],
                "quantity": item_data.quantity,
                "status": "SOFT",
                "expires_at": now + timedelta(minutes=15),
                "created_at": now,
                "updated_at": now
            }
            store["reservations"][res_id] = reservation
            inv = _get_inventory_by_sku(store, product["sku"])
            if inv:
                inv["reserved_quantity"] += item_data.quantity
                inv["updated_at"] = now
        _recalculate_order_totals(store, order_id)
    return store["orders"][order_id]


def get_orders(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    customer_id: str = None,
    date_from: str = None,
    date_to: str = None,
    sort_by: str = "order_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["orders"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("order_number", "").lower() or search_lower in i.get("customer_email", "").lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if date_from:
        try:
            from_date = datetime.fromisoformat(date_from)
            items = [i for i in items if i.get("order_date") and i["order_date"] >= from_date]
        except ValueError:
            pass
    if date_to:
        try:
            to_date = datetime.fromisoformat(date_to)
            to_date = to_date.replace(hour=23, minute=59, second=59)
            items = [i for i in items if i.get("order_date") and i["order_date"] <= to_date]
        except ValueError:
            pass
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    return store["orders"].get(order_id)


def update_order(store: dict[str, Any], order_id: str, data: OrderUpdate) -> Optional[dict]:
    order = store["orders"].get(order_id)
    if not order:
        return None
    if data.status:
        current_status = order["status"]
        if data.status not in VALID_TRANSITIONS.get(current_status, []):
            return {"error": f"Invalid status transition from {current_status} to {data.status}"}
        order["status"] = data.status
    if data.shipping_address:
        if order["status"] in ["SYNCED_TO_ERP", "FULFILLMENT_IN_PROGRESS", "SHIPPED"]:
            return {"error": "Cannot modify shipping address after order is synced to ERP"}
        for field, value in data.shipping_address.model_dump(exclude_unset=True).items():
            if value is not None:
                order["shipping_address"][field] = value
    order["updated_at"] = datetime.utcnow()
    return order


def cancel_order(store: dict[str, Any], order_id: str, reason: str) -> Optional[dict]:
    order = store["orders"].get(order_id)
    if not order:
        return None
    if order["status"] in ["SYNCED_TO_ERP", "FULFILLMENT_IN_PROGRESS", "SHIPPED", "CANCELLED"]:
        return {"error": f"Cannot cancel order with status {order['status']}"}
    now = datetime.utcnow()
    for res in store["reservations"].values():
        if res["order_id"] == order_id and res["status"] in ["SOFT", "HARD"]:
            res["status"] = "RELEASED"
            res["updated_at"] = now
            inv = _get_inventory_by_sku(store, res["sku"])
            if inv:
                inv["reserved_quantity"] = max(0, inv["reserved_quantity"] - res["quantity"])
                inv["updated_at"] = now
    order["status"] = "CANCELLED"
    order["cancellation_reason"] = reason
    order["updated_at"] = now
    return order


# Order Item functions
def get_order_items(store: dict[str, Any], order_id: str) -> Optional[dict]:
    if order_id not in store["orders"]:
        return None
    items = [i for i in store["order_items"].values() if i["order_id"] == order_id]
    return {"items": items}


def add_order_item(store: dict[str, Any], order_id: str, data: OrderItemCreate) -> Optional[dict]:
    order = store["orders"].get(order_id)
    if not order:
        return None
    if order["status"] != "CART_ACTIVE":
        return {"error": "Can only add items to orders with CART_ACTIVE status"}
    product = store["products"].get(data.product_id)
    if not product:
        return {"error": f"Product {data.product_id} not found"}
    inv = None
    for i in store["inventory"].values():
        if i["product_id"] == data.product_id:
            inv = i
            break
    if inv:
        available = inv["total_quantity"] - inv["reserved_quantity"]
        if available < data.quantity:
            return {"error": f"Insufficient inventory. Available: {available}, Requested: {data.quantity}"}
    now = datetime.utcnow()
    item_id = str(uuid.uuid4())
    line_total = data.quantity * product["price"]
    order_item = {
        "id": item_id,
        "order_id": order_id,
        "product_id": data.product_id,
        "sku": product["sku"],
        "product_name": product["name"],
        "quantity": data.quantity,
        "unit_price": product["price"],
        "discount_amount": 0.0,
        "tax_amount": 0.0,
        "line_total": line_total,
        "fulfillment_location": None,
        "created_at": now
    }
    store["order_items"][item_id] = order_item
    res_id = str(uuid.uuid4())
    reservation = {
        "id": res_id,
        "order_id": order_id,
        "sku": product["sku"],
        "quantity": data.quantity,
        "status": "SOFT",
        "expires_at": now + timedelta(minutes=15),
        "created_at": now,
        "updated_at": now
    }
    store["reservations"][res_id] = reservation
    if inv:
        inv["reserved_quantity"] += data.quantity
        inv["updated_at"] = now
    _recalculate_order_totals(store, order_id)
    return order_item


def remove_order_item(store: dict[str, Any], order_id: str, item_id: str) -> Optional[bool]:
    order = store["orders"].get(order_id)
    if not order:
        return None
    if order["status"] != "CART_ACTIVE":
        return None
    item = store["order_items"].get(item_id)
    if not item or item["order_id"] != order_id:
        return None
    now = datetime.utcnow()
    for res in list(store["reservations"].values()):
        if res["order_id"] == order_id and res["sku"] == item["sku"] and res["status"] in ["SOFT", "HARD"]:
            res["status"] = "RELEASED"
            res["updated_at"] = now
            inv = _get_inventory_by_sku(store, res["sku"])
            if inv:
                inv["reserved_quantity"] = max(0, inv["reserved_quantity"] - res["quantity"])
                inv["updated_at"] = now
            break
    del store["order_items"][item_id]
    _recalculate_order_totals(store, order_id)
    return True


# Inventory functions
def get_inventory(
    store: dict[str, Any],
    search: str = None,
    location: str = None,
    low_stock: bool = None,
    sort_by: str = "sku",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["inventory"].values())
    for item in items:
        item["available_quantity"] = item["total_quantity"] - item["reserved_quantity"]
        item["is_low_stock"] = item["available_quantity"] <= item["reorder_point"]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("sku", "").lower()]
    if location:
        items = [i for i in items if i.get("location") == location]
    if low_stock is True:
        items = [i for i in items if i["is_low_stock"]]
    elif low_stock is False:
        items = [i for i in items if not i["is_low_stock"]]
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_inventory_item(store: dict[str, Any], inventory_id: str) -> Optional[dict]:
    record = store["inventory"].get(inventory_id)
    if not record:
        return None
    record["available_quantity"] = record["total_quantity"] - record["reserved_quantity"]
    record["is_low_stock"] = record["available_quantity"] <= record["reorder_point"]
    return record


def update_inventory(store: dict[str, Any], inventory_id: str, data: InventoryUpdate) -> Optional[dict]:
    record = store["inventory"].get(inventory_id)
    if not record:
        return None
    if data.total_quantity is not None:
        if data.total_quantity < record["reserved_quantity"]:
            return {"error": f"Cannot set total_quantity below reserved_quantity ({record['reserved_quantity']})"}
        record["total_quantity"] = data.total_quantity
    if data.safety_stock is not None:
        record["safety_stock"] = data.safety_stock
    if data.reorder_point is not None:
        record["reorder_point"] = data.reorder_point
    record["updated_at"] = datetime.utcnow()
    record["available_quantity"] = record["total_quantity"] - record["reserved_quantity"]
    record["is_low_stock"] = record["available_quantity"] <= record["reorder_point"]
    return record


def check_atp(store: dict[str, Any], data: ATPCheckRequest) -> dict:
    results = []
    all_available = True
    for item in data.items:
        inv = _get_inventory_by_sku(store, item.sku)
        if inv:
            available = inv["total_quantity"] - inv["reserved_quantity"]
            effective_available = int(available * 0.95)
        else:
            effective_available = 0
        is_available = effective_available >= item.quantity
        if not is_available:
            all_available = False
        results.append({
            "sku": item.sku,
            "requested_quantity": item.quantity,
            "available_quantity": effective_available,
            "is_available": is_available
        })
    return {
        "available": all_available,
        "items": results
    }


# Reservation functions
def get_reservations(
    store: dict[str, Any],
    order_id: str = None,
    sku: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["reservations"].values())
    if order_id:
        items = [i for i in items if i.get("order_id") == order_id]
    if sku:
        items = [i for i in items if i.get("sku") == sku]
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def create_reservation(store: dict[str, Any], data: ReservationCreate) -> Optional[dict]:
    if data.order_id not in store["orders"]:
        return None
    inv = _get_inventory_by_sku(store, data.sku)
    if not inv:
        return {"error": f"SKU {data.sku} not found in inventory"}
    available = inv["total_quantity"] - inv["reserved_quantity"]
    effective_available = int(available * 0.95)
    if effective_available < data.quantity:
        return {"error": f"Insufficient inventory. Effective available: {effective_available}, Requested: {data.quantity}"}
    now = datetime.utcnow()
    res_id = str(uuid.uuid4())
    reservation = {
        "id": res_id,
        "order_id": data.order_id,
        "sku": data.sku,
        "quantity": data.quantity,
        "status": data.reservation_type,
        "expires_at": now + timedelta(minutes=15) if data.reservation_type == "SOFT" else None,
        "created_at": now,
        "updated_at": now
    }
    store["reservations"][res_id] = reservation
    inv["reserved_quantity"] += data.quantity
    inv["updated_at"] = now
    return reservation


def get_reservation(store: dict[str, Any], reservation_id: str) -> Optional[dict]:
    return store["reservations"].get(reservation_id)


def release_reservation(store: dict[str, Any], reservation_id: str) -> bool:
    reservation = store["reservations"].get(reservation_id)
    if not reservation:
        return False
    now = datetime.utcnow()
    if reservation["status"] in ["SOFT", "HARD"]:
        inv = _get_inventory_by_sku(store, reservation["sku"])
        if inv:
            inv["reserved_quantity"] = max(0, inv["reserved_quantity"] - reservation["quantity"])
            inv["updated_at"] = now
    reservation["status"] = "RELEASED"
    reservation["updated_at"] = now
    return True


def confirm_reservation(store: dict[str, Any], reservation_id: str) -> Optional[dict]:
    reservation = store["reservations"].get(reservation_id)
    if not reservation:
        return None
    if reservation["status"] != "SOFT":
        return {"error": f"Can only confirm SOFT reservations. Current status: {reservation['status']}"}
    now = datetime.utcnow()
    if reservation["expires_at"] and reservation["expires_at"] < now:
        reservation["status"] = "EXPIRED"
        reservation["updated_at"] = now
        inv = _get_inventory_by_sku(store, reservation["sku"])
        if inv:
            inv["reserved_quantity"] = max(0, inv["reserved_quantity"] - reservation["quantity"])
            inv["updated_at"] = now
        return {"error": "Reservation has expired"}
    reservation["status"] = "HARD"
    reservation["expires_at"] = None
    reservation["updated_at"] = now
    return reservation


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    orders = list(store["orders"].values())
    inventory_items = list(store["inventory"].values())
    reservations = list(store["reservations"].values())
    total_orders = len(orders)
    today = datetime.utcnow().date()
    orders_today = sum(1 for o in orders if o["order_date"].date() == today)
    pending_statuses = ["ORDER_CONFIRMED", "READY_FOR_FULFILLMENT"]
    pending_fulfillment = sum(1 for o in orders if o["status"] in pending_statuses)
    total_revenue = sum(o["grand_total"] for o in orders if o["status"] not in ["CART_ACTIVE", "CANCELLED"])
    revenue_today = sum(
        o["grand_total"] for o in orders
        if o["order_date"].date() == today and o["status"] not in ["CART_ACTIVE", "CANCELLED"]
    )
    low_stock_items = 0
    for inv in inventory_items:
        available = inv["total_quantity"] - inv["reserved_quantity"]
        if available <= inv["reorder_point"]:
            low_stock_items += 1
    active_reservations = sum(1 for r in reservations if r["status"] in ["SOFT", "HARD"])
    orders_by_status = {}
    for o in orders:
        status = o["status"]
        orders_by_status[status] = orders_by_status.get(status, 0) + 1
    recent_orders = sorted(orders, key=lambda o: o["order_date"], reverse=True)[:5]
    return {
        "total_orders": total_orders,
        "orders_today": orders_today,
        "pending_fulfillment": pending_fulfillment,
        "total_revenue": total_revenue,
        "revenue_today": revenue_today,
        "low_stock_items": low_stock_items,
        "active_reservations": active_reservations,
        "orders_by_status": orders_by_status,
        "recent_orders": recent_orders
    }


def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    if store["products"]:
        return
    now = datetime.utcnow()
    products_data = [
        {"sku": "LAPTOP-001", "name": "Pro Laptop 15\"", "description": "High-performance laptop with 16GB RAM", "category": "Electronics", "price": 1299.99, "status": "ACTIVE"},
        {"sku": "MOUSE-001", "name": "Wireless Mouse", "description": "Ergonomic wireless mouse", "category": "Electronics", "price": 49.99, "status": "ACTIVE"},
        {"sku": "KEYBOARD-001", "name": "Mechanical Keyboard", "description": "RGB mechanical keyboard with Cherry MX switches", "category": "Electronics", "price": 149.99, "status": "ACTIVE"},
        {"sku": "MONITOR-001", "name": "4K Monitor 27\"", "description": "Ultra HD monitor with HDR support", "category": "Electronics", "price": 599.99, "status": "ACTIVE"},
        {"sku": "HEADSET-001", "name": "Gaming Headset", "description": "Surround sound gaming headset", "category": "Electronics", "price": 89.99, "status": "OUT_OF_STOCK"},
    ]
    product_ids = []
    for p_data in products_data:
        p_id = str(uuid.uuid4())
        product = {
            "id": p_id,
            **p_data,
            "created_at": now,
            "updated_at": now
        }
        store["products"][p_id] = product
        product_ids.append(p_id)
        inv_id = str(uuid.uuid4())
        total_qty = 100 if p_data["status"] == "ACTIVE" else 0
        inventory = {
            "id": inv_id,
            "product_id": p_id,
            "sku": p_data["sku"],
            "product_name": p_data["name"],
            "location": "MAIN_WAREHOUSE",
            "total_quantity": total_qty,
            "reserved_quantity": 0,
            "safety_stock": 10,
            "reorder_point": 20,
            "last_sync_at": now,
            "updated_at": now
        }
        store["inventory"][inv_id] = inventory
    orders_data = [
        {
            "customer_email": "john.doe@example.com",
            "customer_name": "John Doe",
            "status": "ORDER_CONFIRMED",
            "shipping_address": {"street": "123 Main St", "city": "New York", "state": "NY", "postal_code": "10001", "country": "USA"},
            "items": [(product_ids[0], 1), (product_ids[1], 2)]
        },
        {
            "customer_email": "jane.smith@example.com",
            "customer_name": "Jane Smith",
            "status": "READY_FOR_FULFILLMENT",
            "shipping_address": {"street": "456 Oak Ave", "city": "Los Angeles", "state": "CA", "postal_code": "90001", "country": "USA"},
            "items": [(product_ids[2], 1)]
        },
        {
            "customer_email": "bob.wilson@example.com",
            "customer_name": "Bob Wilson",
            "status": "SHIPPED",
            "shipping_address": {"street": "789 Pine Rd", "city": "Chicago", "state": "IL", "postal_code": "60601", "country": "USA"},
            "items": [(product_ids[3], 1), (product_ids[1], 1)]
        },
        {
            "customer_email": "alice.johnson@example.com",
            "customer_name": "Alice Johnson",
            "status": "CART_ACTIVE",
            "shipping_address": {"street": "321 Elm Blvd", "city": "Houston", "state": "TX", "postal_code": "77001", "country": "USA"},
            "items": [(product_ids[0], 1)]
        },
    ]
    for idx, o_data in enumerate(orders_data):
        order_id = str(uuid.uuid4())
        order_date = now - timedelta(days=len(orders_data) - idx - 1)
        subtotal = 0.0
        items_count = 0
        for prod_id, qty in o_data["items"]:
            product = store["products"][prod_id]
            item_id = str(uuid.uuid4())
            line_total = qty * product["price"]
            subtotal += line_total
            items_count += 1
            order_item = {
                "id": item_id,
                "order_id": order_id,
                "product_id": prod_id,
                "sku": product["sku"],
                "product_name": product["name"],
                "quantity": qty,
                "unit_price": product["price"],
                "discount_amount": 0.0,
                "tax_amount": 0.0,
                "line_total": line_total,
                "fulfillment_location": "MAIN_WAREHOUSE" if o_data["status"] != "CART_ACTIVE" else None,
                "created_at": order_date
            }
            store["order_items"][item_id] = order_item
            if o_data["status"] != "SHIPPED":
                res_id = str(uuid.uuid4())
                res_status = "HARD" if o_data["status"] in ["ORDER_CONFIRMED", "READY_FOR_FULFILLMENT"] else "SOFT"
                reservation = {
                    "id": res_id,
                    "order_id": order_id,
                    "sku": product["sku"],
                    "quantity": qty,
                    "status": res_status,
                    "expires_at": now + timedelta(minutes=15) if res_status == "SOFT" else None,
                    "created_at": order_date,
                    "updated_at": order_date
                }
                store["reservations"][res_id] = reservation
                inv = _get_inventory_by_sku(store, product["sku"])
                if inv:
                    inv["reserved_quantity"] += qty
        order = {
            "id": order_id,
            "order_number": f"ORD-{idx + 1:06d}",
            "customer_email": o_data["customer_email"],
            "customer_name": o_data["customer_name"],
            "status": o_data["status"],
            "subtotal": subtotal,
            "tax_total": 0.0,
            "shipping_total": 0.0,
            "discount_total": 0.0,
            "grand_total": subtotal,
            "shipping_address": o_data["shipping_address"],
            "billing_address": None,
            "items_count": items_count,
            "order_date": order_date,
            "cancellation_reason": None,
            "created_at": order_date,
            "updated_at": order_date
        }
        store["orders"][order_id] = order