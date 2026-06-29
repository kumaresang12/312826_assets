import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    MenuItemCreateRequest, MenuItemUpdateRequest, CategoryCreateRequest,
    CategoryUpdateRequest, OrderStatusUpdateRequest
)

_ORDER_COUNTER = 0


def _next_order_number(store: dict[str, Any]) -> str:
    global _ORDER_COUNTER
    _ORDER_COUNTER += 1
    return f"SWS-{_ORDER_COUNTER:06d}"


def _compute_is_late(order: dict) -> bool:
    now = datetime.utcnow()
    status = order.get("status")
    estimated = order.get("estimated_delivery_time")
    actual = order.get("actual_delivery_time")
    
    if not estimated:
        return False
    
    if status == "delivered":
        if actual:
            return actual > estimated
        return False
    
    if status == "cancelled":
        return False
    
    return now > estimated


def _compute_delay_minutes(order: dict) -> Optional[int]:
    if not _compute_is_late(order):
        return None
    
    now = datetime.utcnow()
    estimated = order.get("estimated_delivery_time")
    actual = order.get("actual_delivery_time")
    
    if not estimated:
        return None
    
    if order.get("status") == "delivered" and actual:
        diff = (actual - estimated).total_seconds() / 60
    else:
        diff = (now - estimated).total_seconds() / 60
    
    return max(0, int(diff))


def _compute_compensation(delay_minutes: int, total_amount: float) -> float:
    if delay_minutes <= 0:
        return 0.0
    if delay_minutes <= 5:
        return 25.0
    if delay_minutes <= 10:
        return 50.0
    return total_amount + 100.0


def _get_rider_name(store: dict[str, Any], rider_id: Optional[str]) -> Optional[str]:
    if not rider_id:
        return None
    rider = store["riders"].get(rider_id)
    return rider.get("name") if rider else None


def _get_rider_phone(store: dict[str, Any], rider_id: Optional[str]) -> Optional[str]:
    if not rider_id:
        return None
    rider = store["riders"].get(rider_id)
    return rider.get("phone") if rider else None


def _get_category_name(store: dict[str, Any], category_id: str) -> str:
    category = store["categories"].get(category_id)
    return category.get("name", "Unknown") if category else "Unknown"


def _get_order_items(store: dict[str, Any], order_id: str) -> list:
    return [
        item for item in store["order_items"].values()
        if item.get("order_id") == order_id
    ]


def _get_item_count(store: dict[str, Any], order_id: str) -> int:
    items = _get_order_items(store, order_id)
    return sum(item.get("quantity", 0) for item in items)


def _enrich_order_response(store: dict[str, Any], order: dict) -> dict:
    is_late = _compute_is_late(order)
    delay_minutes = _compute_delay_minutes(order) if is_late else None
    return {
        **order,
        "item_count": _get_item_count(store, order["id"]),
        "rider_name": _get_rider_name(store, order.get("rider_id")),
        "is_late": is_late,
        "delay_minutes": delay_minutes,
    }


def _enrich_order_detail_response(store: dict[str, Any], order: dict) -> dict:
    is_late = _compute_is_late(order)
    delay_minutes = _compute_delay_minutes(order) if is_late else None
    items = _get_order_items(store, order["id"])
    return {
        **order,
        "rider_name": _get_rider_name(store, order.get("rider_id")),
        "rider_phone": _get_rider_phone(store, order.get("rider_id")),
        "is_late": is_late,
        "delay_minutes": delay_minutes,
        "items": items,
    }


def _enrich_menu_item_response(store: dict[str, Any], item: dict) -> dict:
    return {
        **item,
        "category_name": _get_category_name(store, item.get("category_id", "")),
    }


def _get_category_item_count(store: dict[str, Any], category_id: str) -> int:
    return sum(
        1 for item in store["menu_items"].values()
        if item.get("category_id") == category_id
    )


def _enrich_category_response(store: dict[str, Any], category: dict) -> dict:
    return {
        **category,
        "item_count": _get_category_item_count(store, category["id"]),
    }


# Order functions
def list_orders(
    store: dict[str, Any],
    status: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["orders"].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from:
        try:
            from_date = datetime.fromisoformat(date_from)
            items = [i for i in items if i.get("created_at") and i["created_at"] >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = datetime.fromisoformat(date_to)
            to_date = to_date.replace(hour=23, minute=59, second=59)
            items = [i for i in items if i.get("created_at") and i["created_at"] <= to_date]
        except ValueError:
            pass
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("customer_name", "")).lower()
            or search_lower in str(i.get("order_number", "")).lower()
        ]
    
    reverse = (order == "desc")
    if sort_by in ["created_at", "total_amount", "estimated_delivery_time"]:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_order_response(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    order = store["orders"].get(order_id)
    if not order:
        return None
    return _enrich_order_detail_response(store, order)


def update_order_status(
    store: dict[str, Any],
    order_id: str,
    data: OrderStatusUpdateRequest,
) -> Optional[dict]:
    order = store["orders"].get(order_id)
    if not order:
        return None
    
    current_status = order.get("status")
    new_status = data.status
    
    valid_transitions = {
        "pending": ["confirmed", "cancelled"],
        "confirmed": ["preparing", "cancelled"],
        "preparing": ["ready", "cancelled"],
        "ready": ["picked_up", "cancelled"],
        "picked_up": ["delivered", "cancelled"],
        "delivered": [],
        "cancelled": [],
    }
    
    if new_status not in valid_transitions.get(current_status, []):
        return {"error": f"Cannot transition from {current_status} to {new_status}"}
    
    order["status"] = new_status
    order["updated_at"] = datetime.utcnow()
    
    if new_status == "cancelled" and data.cancellation_reason:
        order["cancellation_reason"] = data.cancellation_reason
    
    if new_status == "delivered":
        order["actual_delivery_time"] = datetime.utcnow()
        is_late = _compute_is_late(order)
        if is_late:
            delay_minutes = _compute_delay_minutes(order)
            if delay_minutes:
                order["compensation_amount"] = _compute_compensation(
                    delay_minutes, order.get("total_amount", 0)
                )
        
        rider_id = order.get("rider_id")
        if rider_id and rider_id in store["riders"]:
            rider = store["riders"][rider_id]
            rider["status"] = "available"
            rider["total_deliveries"] = rider.get("total_deliveries", 0) + 1
            rider["updated_at"] = datetime.utcnow()
    
    return _enrich_order_response(store, order)


def assign_rider_to_order(
    store: dict[str, Any],
    order_id: str,
    rider_id: str,
) -> Optional[dict]:
    order = store["orders"].get(order_id)
    if not order:
        return None
    
    rider = store["riders"].get(rider_id)
    if not rider:
        return None
    
    if order.get("status") != "ready":
        return {"error": "Order must be in 'ready' status to assign rider"}
    
    if rider.get("status") != "available":
        return {"error": "Rider is not available"}
    
    order["rider_id"] = rider_id
    order["updated_at"] = datetime.utcnow()
    
    rider["status"] = "busy"
    rider["updated_at"] = datetime.utcnow()
    
    return _enrich_order_response(store, order)


# Menu Item functions
def list_menu_items(
    store: dict[str, Any],
    category: Optional[str] = None,
    is_available: Optional[bool] = None,
    search: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["menu_items"].values())
    
    if category:
        items = [i for i in items if i.get("category_id") == category]
    
    if is_available is not None:
        items = [i for i in items if i.get("is_available") == is_available]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    reverse = (order == "desc")
    if sort_by in ["name", "price", "created_at", "prep_time_minutes"]:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_menu_item_response(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def create_menu_item(store: dict[str, Any], data: MenuItemCreateRequest) -> dict:
    if data.category_id not in store["categories"]:
        return {"error": "Category not found"}
    
    for item in store["menu_items"].values():
        if item.get("name") == data.name:
            return {"error": "Menu item with this name already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["menu_items"][record_id] = record
    return _enrich_menu_item_response(store, record)


def get_menu_item(store: dict[str, Any], menu_item_id: str) -> Optional[dict]:
    item = store["menu_items"].get(menu_item_id)
    if not item:
        return None
    return _enrich_menu_item_response(store, item)


def update_menu_item(
    store: dict[str, Any],
    menu_item_id: str,
    data: MenuItemUpdateRequest,
) -> Optional[dict]:
    item = store["menu_items"].get(menu_item_id)
    if not item:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "category_id" in update_data:
        if update_data["category_id"] not in store["categories"]:
            return {"error": "Category not found"}
    
    if "name" in update_data:
        for existing in store["menu_items"].values():
            if existing.get("name") == update_data["name"] and existing["id"] != menu_item_id:
                return {"error": "Menu item with this name already exists"}
    
    for field, value in update_data.items():
        item[field] = value
    item["updated_at"] = datetime.utcnow()
    
    return _enrich_menu_item_response(store, item)


def delete_menu_item(store: dict[str, Any], menu_item_id: str) -> bool:
    if menu_item_id not in store["menu_items"]:
        return False
    del store["menu_items"][menu_item_id]
    return True


def toggle_menu_item_availability(
    store: dict[str, Any],
    menu_item_id: str,
    is_available: bool,
) -> Optional[dict]:
    item = store["menu_items"].get(menu_item_id)
    if not item:
        return None
    item["is_available"] = is_available
    item["updated_at"] = datetime.utcnow()
    return _enrich_menu_item_response(store, item)


# Category functions
def list_categories(store: dict[str, Any]) -> dict:
    items = list(store["categories"].values())
    items.sort(key=lambda i: i.get("display_order", 0))
    enriched = [_enrich_category_response(store, i) for i in items]
    return {"items": enriched}


def create_category(store: dict[str, Any], data: CategoryCreateRequest) -> dict:
    for cat in store["categories"].values():
        if cat.get("name") == data.name:
            return {"error": "Category with this name already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "display_order": data.display_order,
        "created_at": now,
    }
    store["categories"][record_id] = record
    return _enrich_category_response(store, record)


def update_category(
    store: dict[str, Any],
    category_id: str,
    data: CategoryUpdateRequest,
) -> Optional[dict]:
    category = store["categories"].get(category_id)
    if not category:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data:
        for existing in store["categories"].values():
            if existing.get("name") == update_data["name"] and existing["id"] != category_id:
                return {"error": "Category with this name already exists"}
    
    for field, value in update_data.items():
        category[field] = value
    
    return _enrich_category_response(store, category)


def delete_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    category = store["categories"].get(category_id)
    if not category:
        return None
    
    item_count = _get_category_item_count(store, category_id)
    if item_count > 0:
        return {"error": "Cannot delete category with associated menu items"}
    
    del store["categories"][category_id]
    return True


# Rider functions
def list_riders(
    store: dict[str, Any],
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["riders"].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


# Dashboard functions
def get_dashboard_stats(
    store: dict[str, Any],
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
) -> dict:
    orders = list(store["orders"].values())
    
    if date_from:
        try:
            from_date = datetime.fromisoformat(date_from)
            orders = [o for o in orders if o.get("created_at") and o["created_at"] >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = datetime.fromisoformat(date_to)
            to_date = to_date.replace(hour=23, minute=59, second=59)
            orders = [o for o in orders if o.get("created_at") and o["created_at"] <= to_date]
        except ValueError:
            pass
    
    total_orders = len(orders)
    pending_orders = sum(1 for o in orders if o.get("status") == "pending")
    preparing_orders = sum(1 for o in orders if o.get("status") == "preparing")
    ready_orders = sum(1 for o in orders if o.get("status") == "ready")
    completed_orders = sum(1 for o in orders if o.get("status") == "delivered")
    cancelled_orders = sum(1 for o in orders if o.get("status") == "cancelled")
    
    delivered_orders = [o for o in orders if o.get("status") == "delivered"]
    total_revenue = sum(o.get("total_amount", 0) for o in delivered_orders)
    
    delivery_times = []
    on_time_count = 0
    for o in delivered_orders:
        if o.get("actual_delivery_time") and o.get("estimated_delivery_time"):
            actual = o["actual_delivery_time"]
            estimated = o["estimated_delivery_time"]
            created = o.get("created_at", actual)
            delivery_time = (actual - created).total_seconds() / 60
            delivery_times.append(delivery_time)
            if actual <= estimated:
                on_time_count += 1
    
    avg_delivery_time = sum(delivery_times) / len(delivery_times) if delivery_times else 0.0
    on_time_rate = (on_time_count / len(delivered_orders) * 100) if delivered_orders else 100.0
    
    orders_with_compensation = sum(1 for o in orders if o.get("compensation_amount", 0) > 0)
    total_compensation = sum(o.get("compensation_amount", 0) for o in orders)
    
    return {
        "total_orders": total_orders,
        "pending_orders": pending_orders,
        "preparing_orders": preparing_orders,
        "ready_orders": ready_orders,
        "completed_orders": completed_orders,
        "cancelled_orders": cancelled_orders,
        "total_revenue": total_revenue,
        "average_delivery_time_minutes": round(avg_delivery_time, 2),
        "on_time_delivery_rate": round(on_time_rate, 2),
        "orders_with_compensation": orders_with_compensation,
        "total_compensation_amount": total_compensation,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["categories"]:
        return
    
    global _ORDER_COUNTER
    now = datetime.utcnow()
    
    # Create categories
    cat1_id = str(uuid.uuid4())
    cat2_id = str(uuid.uuid4())
    cat3_id = str(uuid.uuid4())
    cat4_id = str(uuid.uuid4())
    
    store["categories"][cat1_id] = {
        "id": cat1_id,
        "name": "Swiss Classics",
        "display_order": 1,
        "created_at": now,
    }
    store["categories"][cat2_id] = {
        "id": cat2_id,
        "name": "Fondue & Raclette",
        "display_order": 2,
        "created_at": now,
    }
    store["categories"][cat3_id] = {
        "id": cat3_id,
        "name": "Desserts",
        "display_order": 3,
        "created_at": now,
    }
    store["categories"][cat4_id] = {
        "id": cat4_id,
        "name": "Beverages",
        "display_order": 4,
        "created_at": now,
    }
    
    # Create menu items
    menu1_id = str(uuid.uuid4())
    menu2_id = str(uuid.uuid4())
    menu3_id = str(uuid.uuid4())
    menu4_id = str(uuid.uuid4())
    menu5_id = str(uuid.uuid4())
    
    store["menu_items"][menu1_id] = {
        "id": menu1_id,
        "name": "Rösti with Speck",
        "description": "Traditional Swiss potato dish topped with crispy bacon",
        "price": 18.50,
        "category_id": cat1_id,
        "image_url": "https://example.com/rosti.jpg",
        "is_available": True,
        "is_vegetarian": False,
        "is_bestseller": True,
        "prep_time_minutes": 25,
        "created_at": now,
        "updated_at": now,
    }
    store["menu_items"][menu2_id] = {
        "id": menu2_id,
        "name": "Classic Cheese Fondue",
        "description": "Melted Gruyère and Emmental with crusty bread",
        "price": 32.00,
        "category_id": cat2_id,
        "image_url": "https://example.com/fondue.jpg",
        "is_available": True,
        "is_vegetarian": True,
        "is_bestseller": True,
        "prep_time_minutes": 30,
        "created_at": now,
        "updated_at": now,
    }
    store["menu_items"][menu3_id] = {
        "id": menu3_id,
        "name": "Raclette Plate",
        "description": "Melted raclette cheese with potatoes and pickles",
        "price": 28.00,
        "category_id": cat2_id,
        "image_url": "https://example.com/raclette.jpg",
        "is_available": True,
        "is_vegetarian": True,
        "is_bestseller": False,
        "prep_time_minutes": 20,
        "created_at": now,
        "updated_at": now,
    }
    store["menu_items"][menu4_id] = {
        "id": menu4_id,
        "name": "Toblerone Mousse",
        "description": "Creamy chocolate mousse with Toblerone chunks",
        "price": 12.00,
        "category_id": cat3_id,
        "image_url": "https://example.com/mousse.jpg",
        "is_available": True,
        "is_vegetarian": True,
        "is_bestseller": False,
        "prep_time_minutes": 10,
        "created_at": now,
        "updated_at": now,
    }
    store["menu_items"][menu5_id] = {
        "id": menu5_id,
        "name": "Swiss Alpine Tea",
        "description": "Herbal tea blend from Swiss Alps",
        "price": 5.50,
        "category_id": cat4_id,
        "image_url": "https://example.com/tea.jpg",
        "is_available": True,
        "is_vegetarian": True,
        "is_bestseller": False,
        "prep_time_minutes": 5,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create riders
    rider1_id = str(uuid.uuid4())
    rider2_id = str(uuid.uuid4())
    rider3_id = str(uuid.uuid4())
    
    store["riders"][rider1_id] = {
        "id": rider1_id,
        "name": "Hans Müller",
        "phone": "+41791234567",
        "status": "available",
        "current_latitude": 47.3769,
        "current_longitude": 8.5417,
        "rating": 4.8,
        "total_deliveries": 156,
        "created_at": now,
        "updated_at": now,
    }
    store["riders"][rider2_id] = {
        "id": rider2_id,
        "name": "Sophie Dubois",
        "phone": "+41792345678",
        "status": "available",
        "current_latitude": 47.3780,
        "current_longitude": 8.5400,
        "rating": 4.9,
        "total_deliveries": 243,
        "created_at": now,
        "updated_at": now,
    }
    store["riders"][rider3_id] = {
        "id": rider3_id,
        "name": "Marco Bernasconi",
        "phone": "+41793456789",
        "status": "busy",
        "current_latitude": 47.3750,
        "current_longitude": 8.5450,
        "rating": 4.6,
        "total_deliveries": 89,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create orders
    _ORDER_COUNTER = 0
    
    order1_id = str(uuid.uuid4())
    order1_num = _next_order_number(store)
    store["orders"][order1_id] = {
        "id": order1_id,
        "order_number": order1_num,
        "customer_name": "Emma Weber",
        "customer_phone": "+41794567890",
        "delivery_address": "Bahnhofstrasse 15, 8001 Zürich",
        "delivery_latitude": 47.3686,
        "delivery_longitude": 8.5391,
        "status": "pending",
        "subtotal": 50.50,
        "delivery_fee": 5.00,
        "tax_amount": 4.30,
        "discount_amount": 0.0,
        "total_amount": 59.80,
        "payment_method": "card",
        "payment_status": "paid",
        "estimated_delivery_time": now + timedelta(minutes=45),
        "actual_delivery_time": None,
        "rider_id": None,
        "special_instructions": "Please ring bell twice",
        "cancellation_reason": None,
        "compensation_amount": None,
        "created_at": now,
        "updated_at": now,
    }
    
    item1_id = str(uuid.uuid4())
    store["order_items"][item1_id] = {
        "id": item1_id,
        "order_id": order1_id,
        "menu_item_id": menu1_id,
        "menu_item_name": "Rösti with Speck",
        "quantity": 2,
        "unit_price": 18.50,
        "total_price": 37.00,
        "notes": None,
    }
    item2_id = str(uuid.uuid4())
    store["order_items"][item2_id] = {
        "id": item2_id,
        "order_id": order1_id,
        "menu_item_id": menu5_id,
        "menu_item_name": "Swiss Alpine Tea",
        "quantity": 2,
        "unit_price": 5.50,
        "total_price": 11.00,
        "notes": "No sugar",
    }
    
    order2_id = str(uuid.uuid4())
    order2_num = _next_order_number(store)
    store["orders"][order2_id] = {
        "id": order2_id,
        "order_number": order2_num,
        "customer_name": "Lukas Steiner",
        "customer_phone": "+41795678901",
        "delivery_address": "Rennweg 25, 8001 Zürich",
        "delivery_latitude": 47.3720,
        "delivery_longitude": 8.5380,
        "status": "preparing",
        "subtotal": 60.00,
        "delivery_fee": 5.00,
        "tax_amount": 5.05,
        "discount_amount": 5.00,
        "total_amount": 65.05,
        "payment_method": "upi",
        "payment_status": "paid",
        "estimated_delivery_time": now + timedelta(minutes=30),
        "actual_delivery_time": None,
        "rider_id": None,
        "special_instructions": "Leave at door",
        "cancellation_reason": None,
        "compensation_amount": None,
        "created_at": now - timedelta(minutes=15),
        "updated_at": now,
    }
    
    item3_id = str(uuid.uuid4())
    store["order_items"][item3_id] = {
        "id": item3_id,
        "order_id": order2_id,
        "menu_item_id": menu2_id,
        "menu_item_name": "Classic Cheese Fondue",
        "quantity": 1,
        "unit_price": 32.00,
        "total_price": 32.00,
        "notes": "Extra bread please",
    }
    item4_id = str(uuid.uuid4())
    store["order_items"][item4_id] = {
        "id": item4_id,
        "order_id": order2_id,
        "menu_item_id": menu3_id,
        "menu_item_name": "Raclette Plate",
        "quantity": 1,
        "unit_price": 28.00,
        "total_price": 28.00,
        "notes": None,
    }
    
    order3_id = str(uuid.uuid4())
    order3_num = _next_order_number(store)
    store["orders"][order3_id] = {
        "id": order3_id,
        "order_number": order3_num,
        "customer_name": "Anna Fischer",
        "customer_phone": "+41796789012",
        "delivery_address": "Limmatquai 50, 8001 Zürich",
        "delivery_latitude": 47.3740,
        "delivery_longitude": 8.5420,
        "status": "ready",
        "subtotal": 30.50,
        "delivery_fee": 5.00,
        "tax_amount": 2.75,
        "discount_amount": 0.0,
        "total_amount": 38.25,
        "payment_method": "wallet",
        "payment_status": "paid",
        "estimated_delivery_time": now + timedelta(minutes=20),
        "actual_delivery_time": None,
        "rider_id": None,
        "special_instructions": None,
        "cancellation_reason": None,
        "compensation_amount": None,
        "created_at": now - timedelta(minutes=25),
        "updated_at": now,
    }
    
    item5_id = str(uuid.uuid4())
    store["order_items"][item5_id] = {
        "id": item5_id,
        "order_id": order3_id,
        "menu_item_id": menu1_id,
        "menu_item_name": "Rösti with Speck",
        "quantity": 1,
        "unit_price": 18.50,
        "total_price": 18.50,
        "notes": None,
    }
    item6_id = str(uuid.uuid4())
    store["order_items"][item6_id] = {
        "id": item6_id,
        "order_id": order3_id,
        "menu_item_id": menu4_id,
        "menu_item_name": "Toblerone Mousse",
        "quantity": 1,
        "unit_price": 12.00,
        "total_price": 12.00,
        "notes": None,
    }
    
    order4_id = str(uuid.uuid4())
    order4_num = _next_order_number(store)
    delivery_time_4 = now - timedelta(hours=2)
    store["orders"][order4_id] = {
        "id": order4_id,
        "order_number": order4_num,
        "customer_name": "Thomas Brunner",
        "customer_phone": "+41797890123",
        "delivery_address": "Paradeplatz 5, 8001 Zürich",
        "delivery_latitude": 47.3695,
        "delivery_longitude": 8.5385,
        "status": "delivered",
        "subtotal": 44.00,
        "delivery_fee": 5.00,
        "tax_amount": 3.80,
        "discount_amount": 0.0,
        "total_amount": 52.80,
        "payment_method": "cod",
        "payment_status": "paid",
        "estimated_delivery_time": delivery_time_4 + timedelta(minutes=45),
        "actual_delivery_time": delivery_time_4 + timedelta(minutes=40),
        "rider_id": rider2_id,
        "special_instructions": None,
        "cancellation_reason": None,
        "compensation_amount": None,
        "created_at": delivery_time_4 - timedelta(minutes=5),
        "updated_at": delivery_time_4 + timedelta(minutes=40),
    }
    
    item7_id = str(uuid.uuid4())
    store["order_items"][item7_id] = {
        "id": item7_id,
        "order_id": order4_id,
        "menu_item_id": menu2_id,
        "menu_item_name": "Classic Cheese Fondue",
        "quantity": 1,
        "unit_price": 32.00,
        "total_price": 32.00,
        "notes": None,
    }
    item8_id = str(uuid.uuid4())
    store["order_items"][item8_id] = {
        "id": item8_id,
        "order_id": order4_id,
        "menu_item_id": menu4_id,
        "menu_item_name": "Toblerone Mousse",
        "quantity": 1,
        "unit_price": 12.00,
        "total_price": 12.00,
        "notes": None,
    }
    
    order5_id = str(uuid.uuid4())
    order5_num = _next_order_number(store)
    store["orders"][order5_id] = {
        "id": order5_id,
        "order_number": order5_num,
        "customer_name": "Maria Keller",
        "customer_phone": "+41798901234",
        "delivery_address": "Seestrasse 100, 8002 Zürich",
        "delivery_latitude": 47.3600,
        "delivery_longitude": 8.5350,
        "status": "picked_up",
        "subtotal": 23.50,
        "delivery_fee": 5.00,
        "tax_amount": 2.20,
        "discount_amount": 0.0,
        "total_amount": 30.70,
        "payment_method": "card",
        "payment_status": "paid",
        "estimated_delivery_time": now + timedelta(minutes=15),
        "actual_delivery_time": None,
        "rider_id": rider3_id,
        "special_instructions": "Call when arriving",
        "cancellation_reason": None,
        "compensation_amount": None,
        "created_at": now - timedelta(minutes=35),
        "updated_at": now - timedelta(minutes=5),
    }
    
    item9_id = str(uuid.uuid4())
    store["order_items"][item9_id] = {
        "id": item9_id,
        "order_id": order5_id,
        "menu_item_id": menu1_id,
        "menu_item_name": "Rösti with Speck",
        "quantity": 1,
        "unit_price": 18.50,
        "total_price": 18.50,
        "notes": "Extra crispy",
    }
    item10_id = str(uuid.uuid4())
    store["order_items"][item10_id] = {
        "id": item10_id,
        "order_id": order5_id,
        "menu_item_id": menu5_id,
        "menu_item_name": "Swiss Alpine Tea",
        "quantity": 1,
        "unit_price": 5.50,
        "total_price": 5.50,
        "notes": None,
    }