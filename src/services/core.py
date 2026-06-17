import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    RestaurantCreate, RestaurantUpdate,
    MenuItemCreate, MenuItemUpdate,
    OrderCreate, OrderUpdate,
)


# Collection keys
RESTAURANTS = "restaurants"
MENU_ITEMS = "menu_items"
ORDERS = "orders"
ORDER_ITEMS = "order_items"

# Order number counter
_order_counter = 0


def _next_order_number(store: dict[str, Any]) -> str:
    global _order_counter
    _order_counter += 1
    return f"ORD-{_order_counter:06d}"


# Restaurant functions
def create_restaurant(store: dict[str, Any], data: RestaurantCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "rating": None,
        "total_orders": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[RESTAURANTS][record_id] = record
    return record


def get_restaurant(store: dict[str, Any], restaurant_id: str) -> Optional[dict]:
    return store[RESTAURANTS].get(restaurant_id)


def get_restaurants(
    store: dict[str, Any],
    search: str = None,
    cuisine_type: str = None,
    status: str = None,
    is_open: bool = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[RESTAURANTS].values())

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("cuisine_type", "").lower()
        ]

    if cuisine_type:
        items = [i for i in items if i.get("cuisine_type") == cuisine_type]

    if status:
        items = [i for i in items if i.get("status") == status]

    if is_open is not None:
        items = [i for i in items if i.get("is_open") == is_open]

    reverse = (order == "desc")
    if sort_by == "rating":
        items.sort(key=lambda i: i.get("rating") or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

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


def update_restaurant(store: dict[str, Any], restaurant_id: str, data: RestaurantUpdate) -> Optional[dict]:
    record = store[RESTAURANTS].get(restaurant_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    
    if record["total_orders"] > 0 and "commission_rate" in update_data:
        del update_data["commission_rate"]

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_restaurant(store: dict[str, Any], restaurant_id: str) -> bool:
    if restaurant_id not in store[RESTAURANTS]:
        return False

    active_orders = [
        o for o in store[ORDERS].values()
        if o.get("restaurant_id") == restaurant_id
        and o.get("status") not in ["delivered", "cancelled"]
    ]
    if active_orders:
        store[RESTAURANTS][restaurant_id]["status"] = "inactive"
        store[RESTAURANTS][restaurant_id]["updated_at"] = datetime.utcnow()
        return True

    store[RESTAURANTS][restaurant_id]["status"] = "inactive"
    store[RESTAURANTS][restaurant_id]["updated_at"] = datetime.utcnow()
    return True


# Menu Item functions
def create_menu_item(store: dict[str, Any], data: MenuItemCreate, restaurant_name: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "restaurant_name": restaurant_name,
        "created_at": now,
        "updated_at": now,
    }
    store[MENU_ITEMS][record_id] = record
    return record


def get_menu_item(store: dict[str, Any], menu_item_id: str) -> Optional[dict]:
    return store[MENU_ITEMS].get(menu_item_id)


def get_menu_items(
    store: dict[str, Any],
    restaurant_id: str = None,
    category: str = None,
    is_available: bool = None,
    search: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[MENU_ITEMS].values())

    if restaurant_id:
        items = [i for i in items if i.get("restaurant_id") == restaurant_id]

    if category:
        items = [i for i in items if i.get("category") == category]

    if is_available is not None:
        items = [i for i in items if i.get("is_available") == is_available]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    reverse = (order == "desc")
    if sort_by == "price":
        items.sort(key=lambda i: i.get("price") or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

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


def update_menu_item(store: dict[str, Any], menu_item_id: str, data: MenuItemUpdate) -> Optional[dict]:
    record = store[MENU_ITEMS].get(menu_item_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_menu_item(store: dict[str, Any], menu_item_id: str) -> bool:
    if menu_item_id not in store[MENU_ITEMS]:
        return False

    pending_orders = [
        o for o in store[ORDERS].values()
        if o.get("status") in ["pending", "confirmed", "preparing"]
    ]
    for order in pending_orders:
        for item in order.get("items", []):
            if item.get("menu_item_id") == menu_item_id:
                return False

    del store[MENU_ITEMS][menu_item_id]
    return True


# Order functions
def create_order(store: dict[str, Any], data: OrderCreate, restaurant: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    order_items = []
    subtotal = 0.0
    max_prep_time = 0

    for item_input in data.items:
        menu_item = store[MENU_ITEMS].get(item_input.menu_item_id)
        item_id = str(uuid.uuid4())
        unit_price = menu_item["price"]
        item_subtotal = unit_price * item_input.quantity
        subtotal += item_subtotal
        max_prep_time = max(max_prep_time, menu_item.get("prep_time_minutes", 15))

        order_item = {
            "id": item_id,
            "menu_item_id": item_input.menu_item_id,
            "menu_item_name": menu_item["name"],
            "quantity": item_input.quantity,
            "unit_price": unit_price,
            "subtotal": round(item_subtotal, 2),
            "special_instructions": item_input.special_instructions,
        }
        order_items.append(order_item)
        store[ORDER_ITEMS][item_id] = {**order_item, "order_id": record_id}

    delivery_fee = 2.99
    platform_fee = round(subtotal * 0.05, 2)
    commission_amount = round(subtotal * restaurant["commission_rate"], 2)
    total_amount = round(subtotal + delivery_fee + platform_fee, 2)
    restaurant_payout = round(subtotal - commission_amount, 2)

    order_data = data.model_dump()
    del order_data["items"]

    record = {
        "id": record_id,
        "order_number": _next_order_number(store),
        **order_data,
        "restaurant_name": restaurant["name"],
        "status": "pending",
        "items": order_items,
        "subtotal": round(subtotal, 2),
        "delivery_fee": delivery_fee,
        "platform_fee": platform_fee,
        "commission_amount": commission_amount,
        "total_amount": total_amount,
        "restaurant_payout": restaurant_payout,
        "estimated_delivery_minutes": max_prep_time + 15,
        "created_at": now,
        "updated_at": now,
    }
    store[ORDERS][record_id] = record

    restaurant["total_orders"] = restaurant.get("total_orders", 0) + 1
    restaurant["updated_at"] = now

    return record


def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    return store[ORDERS].get(order_id)


def get_orders(
    store: dict[str, Any],
    restaurant_id: str = None,
    status: str = None,
    customer_name: str = None,
    date_from: date = None,
    date_to: date = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[ORDERS].values())

    if restaurant_id:
        items = [i for i in items if i.get("restaurant_id") == restaurant_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    if customer_name:
        customer_name_lower = customer_name.lower()
        items = [i for i in items if customer_name_lower in i.get("customer_name", "").lower()]

    if date_from:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= date_from]

    if date_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= date_to]

    reverse = (order == "desc")
    if sort_by == "total_amount":
        items.sort(key=lambda i: i.get("total_amount") or 0, reverse=reverse)
    elif sort_by == "order_number":
        items.sort(key=lambda i: i.get("order_number") or "", reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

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
    record = store[ORDERS].get(order_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_order(store: dict[str, Any], order_id: str) -> bool:
    if order_id not in store[ORDERS]:
        return False
    store[ORDERS][order_id]["status"] = "cancelled"
    store[ORDERS][order_id]["updated_at"] = datetime.utcnow()
    return True


def update_order_status(store: dict[str, Any], order_id: str, new_status: str) -> Optional[dict]:
    record = store[ORDERS].get(order_id)
    if not record:
        return None

    valid_transitions = {
        "pending": ["confirmed", "cancelled"],
        "confirmed": ["preparing", "cancelled"],
        "preparing": ["ready", "cancelled"],
        "ready": ["picked_up", "cancelled"],
        "picked_up": ["delivered", "cancelled"],
        "delivered": [],
        "cancelled": [],
    }

    current_status = record.get("status", "pending")
    allowed = valid_transitions.get(current_status, [])

    if new_status not in allowed:
        return {"error": f"Cannot transition from {current_status} to {new_status}"}

    record["status"] = new_status
    record["updated_at"] = datetime.utcnow()
    return record


# Dashboard functions
def get_dashboard_stats(
    store: dict[str, Any],
    restaurant_id: str = None,
    period: str = "today",
) -> dict:
    orders = list(store[ORDERS].values())

    if restaurant_id:
        orders = [o for o in orders if o.get("restaurant_id") == restaurant_id]

    today = date.today()
    if period == "today":
        start_date = today
    elif period == "week":
        start_date = today - timedelta(days=7)
    elif period == "month":
        start_date = today - timedelta(days=30)
    else:
        start_date = today

    orders = [
        o for o in orders
        if o.get("created_at") and o["created_at"].date() >= start_date
    ]

    total_orders = len(orders)
    pending_orders = len([o for o in orders if o.get("status") == "pending"])
    completed_orders = len([o for o in orders if o.get("status") == "delivered"])
    cancelled_orders = len([o for o in orders if o.get("status") == "cancelled"])

    total_revenue = sum(o.get("total_amount", 0) for o in orders if o.get("status") == "delivered")
    total_commission = sum(o.get("commission_amount", 0) for o in orders if o.get("status") == "delivered")

    delivered_orders = [o for o in orders if o.get("status") == "delivered"]
    average_order_value = (
        round(total_revenue / len(delivered_orders), 2)
        if delivered_orders else 0.0
    )

    active_restaurants = len([
        r for r in store[RESTAURANTS].values()
        if r.get("status") == "active"
    ])

    on_time_delivery_rate = 0.95 if completed_orders > 0 else 0.0

    return {
        "total_orders": total_orders,
        "pending_orders": pending_orders,
        "completed_orders": completed_orders,
        "cancelled_orders": cancelled_orders,
        "total_revenue": round(total_revenue, 2),
        "total_commission": round(total_commission, 2),
        "average_order_value": average_order_value,
        "active_restaurants": active_restaurants,
        "on_time_delivery_rate": on_time_delivery_rate,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store

    store = get_store()
    if store[RESTAURANTS]:
        return

    global _order_counter
    _order_counter = 0

    r1 = create_restaurant(store, RestaurantCreate(
        name="Tony's Italian Kitchen",
        description="Authentic Italian cuisine with fresh pasta made daily",
        address="123 Main Street, Downtown",
        phone="555-0101",
        email="info@tonysitalian.com",
        cuisine_type="italian",
        commission_rate=0.15,
        is_open=True,
        opening_hours="11:00 AM - 10:00 PM",
        delivery_radius_miles=2.0,
    ))
    store[RESTAURANTS][r1["id"]]["status"] = "active"

    r2 = create_restaurant(store, RestaurantCreate(
        name="Dragon Palace",
        description="Traditional Chinese dishes with a modern twist",
        address="456 Oak Avenue, Chinatown",
        phone="555-0102",
        email="orders@dragonpalace.com",
        cuisine_type="chinese",
        commission_rate=0.16,
        is_open=True,
        opening_hours="10:00 AM - 11:00 PM",
        delivery_radius_miles=1.5,
    ))
    store[RESTAURANTS][r2["id"]]["status"] = "active"

    r3 = create_restaurant(store, RestaurantCreate(
        name="El Mexicano Grill",
        description="Fresh Mexican street food and traditional favorites",
        address="789 Sunset Blvd, West Side",
        phone="555-0103",
        email="hola@elmexicanogrill.com",
        cuisine_type="mexican",
        commission_rate=0.17,
        is_open=True,
        opening_hours="9:00 AM - 9:00 PM",
        delivery_radius_miles=2.0,
    ))
    store[RESTAURANTS][r3["id"]]["status"] = "active"

    r4 = create_restaurant(store, RestaurantCreate(
        name="Sakura Sushi",
        description="Premium sushi and Japanese specialties",
        address="321 Cherry Lane, Uptown",
        phone="555-0104",
        email="reservations@sakurasushi.com",
        cuisine_type="japanese",
        commission_rate=0.18,
        is_open=False,
        opening_hours="12:00 PM - 10:00 PM",
        delivery_radius_miles=1.0,
    ))
    store[RESTAURANTS][r4["id"]]["status"] = "active"

    m1 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r1["id"],
        name="Spaghetti Carbonara",
        description="Classic Roman pasta with eggs, cheese, and pancetta",
        price=16.99,
        category="main",
        is_available=True,
        prep_time_minutes=20,
    ), r1["name"])

    m2 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r1["id"],
        name="Bruschetta",
        description="Toasted bread with fresh tomatoes and basil",
        price=8.99,
        category="appetizer",
        is_available=True,
        prep_time_minutes=10,
    ), r1["name"])

    m3 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r1["id"],
        name="Tiramisu",
        description="Classic Italian dessert with espresso and mascarpone",
        price=9.99,
        category="dessert",
        is_available=True,
        prep_time_minutes=5,
    ), r1["name"])

    m4 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r2["id"],
        name="Kung Pao Chicken",
        description="Spicy stir-fried chicken with peanuts",
        price=14.99,
        category="main",
        is_available=True,
        prep_time_minutes=15,
    ), r2["name"])

    m5 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r2["id"],
        name="Spring Rolls",
        description="Crispy vegetable spring rolls",
        price=6.99,
        category="appetizer",
        is_available=True,
        prep_time_minutes=10,
    ), r2["name"])

    m6 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r3["id"],
        name="Carne Asada Tacos",
        description="Three tacos with grilled steak, cilantro, and onions",
        price=12.99,
        category="main",
        is_available=True,
        prep_time_minutes=15,
    ), r3["name"])

    m7 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r3["id"],
        name="Guacamole & Chips",
        description="Fresh made guacamole with tortilla chips",
        price=7.99,
        category="appetizer",
        is_available=True,
        prep_time_minutes=8,
    ), r3["name"])

    m8 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r4["id"],
        name="Dragon Roll",
        description="Eel and cucumber roll topped with avocado",
        price=18.99,
        category="main",
        is_available=True,
        prep_time_minutes=12,
    ), r4["name"])

    m9 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r4["id"],
        name="Miso Soup",
        description="Traditional Japanese soup with tofu and seaweed",
        price=4.99,
        category="side",
        is_available=True,
        prep_time_minutes=5,
    ), r4["name"])

    m10 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r1["id"],
        name="Sparkling Water",
        description="San Pellegrino 500ml",
        price=3.99,
        category="beverage",
        is_available=True,
        prep_time_minutes=1,
    ), r1["name"])