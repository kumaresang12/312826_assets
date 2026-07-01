import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional

from src.schemas import (
    RestaurantCreate, RestaurantUpdate,
    MenuItemCreate, MenuItemUpdate,
    OrderCreate, OrderUpdate,
    DriverCreate, DriverUpdate
)
from src.database import get_store

RESTAURANTS = "restaurants"
MENU_ITEMS = "menu_items"
ORDERS = "orders"
ORDER_ITEMS = "order_items"
DRIVERS = "drivers"

DELIVERY_FEE = 2.99


def _next_order_number(store: dict[str, Any]) -> str:
    count = len(store[ORDERS])
    return f"LR-{count + 1:05d}"


# Restaurant Functions
def create_restaurant(store: dict[str, Any], data: RestaurantCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "rating": 0.0,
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
    cuisine: str = None,
    price_range: str = None,
    min_rating: float = None,
    max_delivery_time: int = None,
    temperature_guaranteed: bool = None,
    sort_by: str = "rating",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[RESTAURANTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("cuisine", "").lower()]
    
    if cuisine:
        items = [i for i in items if i.get("cuisine") == cuisine]
    
    if price_range:
        items = [i for i in items if i.get("price_range") == price_range]
    
    if min_rating is not None:
        items = [i for i in items if i.get("rating", 0) >= min_rating]
    
    if max_delivery_time is not None:
        items = [i for i in items if i.get("avg_delivery_time_minutes", 0) <= max_delivery_time]
    
    if temperature_guaranteed is not None:
        items = [i for i in items if i.get("temperature_guaranteed") == temperature_guaranteed]
    
    reverse = (order == "desc")
    if sort_by == "price_range":
        price_order = {"$": 1, "$$": 2, "$$$": 3}
        items.sort(key=lambda i: price_order.get(i.get("price_range", "$"), 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_restaurant(store: dict[str, Any], restaurant_id: str, data: RestaurantUpdate) -> Optional[dict]:
    record = store[RESTAURANTS].get(restaurant_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_restaurant(store: dict[str, Any], restaurant_id: str) -> bool:
    record = store[RESTAURANTS].get(restaurant_id)
    if not record:
        return False
    record["is_active"] = False
    record["updated_at"] = datetime.utcnow()
    return True


# Menu Item Functions
def create_menu_item(store: dict[str, Any], restaurant_id: str, data: MenuItemCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "restaurant_id": restaurant_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[MENU_ITEMS][record_id] = record
    return record


def get_menu_item(store: dict[str, Any], menu_item_id: str) -> Optional[dict]:
    return store[MENU_ITEMS].get(menu_item_id)


def get_menu_items(
    store: dict[str, Any],
    restaurant_id: str,
    category: str = None,
    is_available: bool = None,
    page: int = 1,
    page_size: int = 50
) -> dict:
    items = [i for i in store[MENU_ITEMS].values() if i.get("restaurant_id") == restaurant_id]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if is_available is not None:
        items = [i for i in items if i.get("is_available") == is_available]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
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
    del store[MENU_ITEMS][menu_item_id]
    return True


# Order Functions
def _compute_order_fields(store: dict[str, Any], order: dict) -> dict:
    restaurant = store[RESTAURANTS].get(order["restaurant_id"], {})
    driver = store[DRIVERS].get(order.get("driver_id")) if order.get("driver_id") else None
    
    order_items = [i for i in store[ORDER_ITEMS].values() if i.get("order_id") == order["id"]]
    items_response = []
    for oi in order_items:
        menu_item = store[MENU_ITEMS].get(oi["menu_item_id"], {})
        items_response.append({
            "menu_item_id": oi["menu_item_id"],
            "menu_item_name": menu_item.get("name", "Unknown"),
            "quantity": oi["quantity"],
            "unit_price": oi["unit_price"],
            "notes": oi.get("notes")
        })
    
    now = datetime.utcnow()
    is_late = False
    delivery_time_minutes = None
    
    if order["status"] == "delivered" and order.get("actual_delivery_time"):
        if order["actual_delivery_time"] > order["estimated_delivery_time"]:
            is_late = True
        delivery_time_minutes = int((order["actual_delivery_time"] - order["created_at"]).total_seconds() / 60)
    elif order["status"] in ["out_for_delivery", "preparing", "confirmed"]:
        if now > order["estimated_delivery_time"]:
            is_late = True
    
    return {
        **order,
        "restaurant_name": restaurant.get("name", "Unknown"),
        "driver_name": driver.get("name") if driver else None,
        "items": items_response,
        "is_late": is_late,
        "delivery_time_minutes": delivery_time_minutes
    }


def create_order(store: dict[str, Any], data: OrderCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    restaurant = store[RESTAURANTS].get(data.restaurant_id)
    delivery_minutes = min(restaurant.get("avg_delivery_time_minutes", 18), 18)
    estimated_delivery = now + timedelta(minutes=delivery_minutes)
    
    subtotal = 0.0
    for item in data.items:
        menu_item = store[MENU_ITEMS].get(item.menu_item_id)
        subtotal += menu_item["price"] * item.quantity
    
    total_amount = subtotal + DELIVERY_FEE
    
    record = {
        "id": record_id,
        "order_number": _next_order_number(store),
        "restaurant_id": data.restaurant_id,
        "driver_id": None,
        "customer_name": data.customer_name,
        "customer_email": data.customer_email,
        "customer_phone": data.customer_phone,
        "delivery_address": data.delivery_address,
        "special_instructions": data.special_instructions,
        "status": "pending",
        "subtotal": subtotal,
        "delivery_fee": DELIVERY_FEE,
        "total_amount": total_amount,
        "estimated_delivery_time": estimated_delivery,
        "actual_delivery_time": None,
        "created_at": now,
        "updated_at": now,
    }
    store[ORDERS][record_id] = record
    
    for item in data.items:
        menu_item = store[MENU_ITEMS].get(item.menu_item_id)
        order_item_id = str(uuid.uuid4())
        order_item = {
            "id": order_item_id,
            "order_id": record_id,
            "menu_item_id": item.menu_item_id,
            "quantity": item.quantity,
            "unit_price": menu_item["price"],
            "notes": item.notes,
            "created_at": now
        }
        store[ORDER_ITEMS][order_item_id] = order_item
    
    return _compute_order_fields(store, record)


def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    record = store[ORDERS].get(order_id)
    if not record:
        return None
    return _compute_order_fields(store, record)


def get_orders(
    store: dict[str, Any],
    status: str = None,
    customer_email: str = None,
    restaurant_id: str = None,
    date_from: date = None,
    date_to: date = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[ORDERS].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if customer_email:
        items = [i for i in items if i.get("customer_email") == customer_email]
    
    if restaurant_id:
        items = [i for i in items if i.get("restaurant_id") == restaurant_id]
    
    if date_from:
        items = [i for i in items if i["created_at"].date() >= date_from]
    
    if date_to:
        items = [i for i in items if i["created_at"].date() <= date_to]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = [_compute_order_fields(store, o) for o in paginated]
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_order(store: dict[str, Any], order_id: str, data: OrderUpdate) -> Optional[dict]:
    record = store[ORDERS].get(order_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _compute_order_fields(store, record)


def update_order_status(store: dict[str, Any], order_id: str, status: str) -> Optional[dict]:
    record = store[ORDERS].get(order_id)
    if not record:
        return None
    
    record["status"] = status
    record["updated_at"] = datetime.utcnow()
    
    if status == "delivered":
        now = datetime.utcnow()
        record["actual_delivery_time"] = now
        
        driver_id = record.get("driver_id")
        if driver_id:
            driver = store[DRIVERS].get(driver_id)
            if driver:
                driver["deliveries_today"] = driver.get("deliveries_today", 0) + 1
                driver["total_deliveries"] = driver.get("total_deliveries", 0) + 1
                
                delivered_orders = [
                    o for o in store[ORDERS].values()
                    if o.get("driver_id") == driver_id and o.get("status") == "delivered"
                ]
                on_time_count = sum(
                    1 for o in delivered_orders
                    if o.get("actual_delivery_time") and o.get("estimated_delivery_time")
                    and o["actual_delivery_time"] <= o["estimated_delivery_time"]
                )
                total_delivered = len(delivered_orders)
                driver["on_time_rate"] = (on_time_count / total_delivered * 100) if total_delivered > 0 else 100.0
                driver["updated_at"] = now
    
    return _compute_order_fields(store, record)


def delete_order(store: dict[str, Any], order_id: str) -> bool:
    record = store[ORDERS].get(order_id)
    if not record:
        return False
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    return True


# Driver Functions
def create_driver(store: dict[str, Any], data: DriverCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "offline",
        "on_time_rate": 100.0,
        "deliveries_today": 0,
        "total_deliveries": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[DRIVERS][record_id] = record
    return record


def get_driver(store: dict[str, Any], driver_id: str) -> Optional[dict]:
    return store[DRIVERS].get(driver_id)


def get_drivers(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    zone: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[DRIVERS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("phone", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if zone:
        items = [i for i in items if i.get("zone") == zone]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_driver(store: dict[str, Any], driver_id: str, data: DriverUpdate) -> Optional[dict]:
    record = store[DRIVERS].get(driver_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def update_driver_status(store: dict[str, Any], driver_id: str, status: str) -> Optional[dict]:
    record = store[DRIVERS].get(driver_id)
    if not record:
        return None
    record["status"] = status
    record["updated_at"] = datetime.utcnow()
    return record


def delete_driver(store: dict[str, Any], driver_id: str) -> bool:
    active_orders = [
        o for o in store[ORDERS].values()
        if o.get("driver_id") == driver_id and o.get("status") not in ["delivered", "cancelled"]
    ]
    if active_orders:
        return False
    if driver_id not in store[DRIVERS]:
        return False
    del store[DRIVERS][driver_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any], target_date: date = None) -> dict:
    if target_date is None:
        target_date = date.today()
    
    orders = list(store[ORDERS].values())
    today_orders = [o for o in orders if o["created_at"].date() == target_date]
    
    total_orders_today = len(today_orders)
    orders_pending = sum(1 for o in today_orders if o["status"] == "pending")
    orders_in_progress = sum(1 for o in today_orders if o["status"] in ["confirmed", "preparing", "out_for_delivery"])
    orders_delivered = sum(1 for o in today_orders if o["status"] == "delivered")
    
    delivered_orders = [o for o in today_orders if o["status"] == "delivered"]
    on_time_count = sum(
        1 for o in delivered_orders
        if o.get("actual_delivery_time") and o.get("estimated_delivery_time")
        and o["actual_delivery_time"] <= o["estimated_delivery_time"]
    )
    on_time_rate = (on_time_count / len(delivered_orders) * 100) if delivered_orders else 100.0
    
    delivery_times = []
    for o in delivered_orders:
        if o.get("actual_delivery_time"):
            minutes = (o["actual_delivery_time"] - o["created_at"]).total_seconds() / 60
            delivery_times.append(minutes)
    avg_delivery_time = sum(delivery_times) / len(delivery_times) if delivery_times else 0.0
    
    active_drivers = sum(1 for d in store[DRIVERS].values() if d.get("status") != "offline")
    
    total_revenue_today = sum(o.get("total_amount", 0) for o in today_orders if o["status"] != "cancelled")
    
    late_orders_today = sum(
        1 for o in delivered_orders
        if o.get("actual_delivery_time") and o.get("estimated_delivery_time")
        and o["actual_delivery_time"] > o["estimated_delivery_time"]
    )
    
    return {
        "total_orders_today": total_orders_today,
        "orders_pending": orders_pending,
        "orders_in_progress": orders_in_progress,
        "orders_delivered": orders_delivered,
        "on_time_rate": round(on_time_rate, 2),
        "avg_delivery_time_minutes": round(avg_delivery_time, 2),
        "active_drivers": active_drivers,
        "total_revenue_today": round(total_revenue_today, 2),
        "late_orders_today": late_orders_today
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[RESTAURANTS]:
        return
    
    # Create restaurants
    r1 = create_restaurant(store, RestaurantCreate(
        name="Milano's Italian Kitchen",
        cuisine="italian",
        address="123 Main St, New York, NY 10001",
        phone="212-555-0101",
        price_range="$$",
        avg_delivery_time_minutes=15,
        temperature_guaranteed=True,
        is_active=True
    ))
    r1_id = r1["id"]
    store[RESTAURANTS][r1_id]["rating"] = 4.5
    
    r2 = create_restaurant(store, RestaurantCreate(
        name="Tokyo Express",
        cuisine="asian",
        address="456 Broadway, New York, NY 10012",
        phone="212-555-0102",
        price_range="$",
        avg_delivery_time_minutes=12,
        temperature_guaranteed=True,
        is_active=True
    ))
    r2_id = r2["id"]
    store[RESTAURANTS][r2_id]["rating"] = 4.8
    
    r3 = create_restaurant(store, RestaurantCreate(
        name="Bombay Spice",
        cuisine="indian",
        address="789 Park Ave, New York, NY 10021",
        phone="212-555-0103",
        price_range="$$",
        avg_delivery_time_minutes=18,
        temperature_guaranteed=True,
        is_active=True
    ))
    r3_id = r3["id"]
    store[RESTAURANTS][r3_id]["rating"] = 4.3
    
    r4 = create_restaurant(store, RestaurantCreate(
        name="Fresh Greens Salad Bar",
        cuisine="salads",
        address="321 5th Ave, New York, NY 10016",
        phone="212-555-0104",
        price_range="$",
        avg_delivery_time_minutes=10,
        temperature_guaranteed=False,
        is_active=True
    ))
    r4_id = r4["id"]
    store[RESTAURANTS][r4_id]["rating"] = 4.6
    
    # Create menu items for Milano's
    m1 = create_menu_item(store, r1_id, MenuItemCreate(
        name="Spaghetti Carbonara",
        description="Classic Italian pasta with eggs, cheese, and pancetta",
        price=16.99,
        category="Pasta",
        calories=650,
        is_vegetarian=False,
        is_vegan=False,
        is_gluten_free=False,
        is_available=True
    ))
    
    m2 = create_menu_item(store, r1_id, MenuItemCreate(
        name="Margherita Pizza",
        description="Fresh mozzarella, tomatoes, and basil",
        price=14.99,
        category="Pizza",
        calories=800,
        is_vegetarian=True,
        is_vegan=False,
        is_gluten_free=False,
        is_available=True
    ))
    
    m3 = create_menu_item(store, r1_id, MenuItemCreate(
        name="Caesar Salad",
        description="Romaine lettuce with parmesan and croutons",
        price=11.99,
        category="Salads",
        calories=350,
        is_vegetarian=True,
        is_vegan=False,
        is_gluten_free=False,
        is_available=True
    ))
    
    # Create menu items for Tokyo Express
    m4 = create_menu_item(store, r2_id, MenuItemCreate(
        name="Chicken Teriyaki Bowl",
        description="Grilled chicken with teriyaki sauce over rice",
        price=12.99,
        category="Bowls",
        calories=550,
        is_vegetarian=False,
        is_vegan=False,
        is_gluten_free=True,
        is_available=True
    ))
    
    m5 = create_menu_item(store, r2_id, MenuItemCreate(
        name="Vegetable Sushi Roll",
        description="Fresh vegetables wrapped in rice and seaweed",
        price=9.99,
        category="Sushi",
        calories=280,
        is_vegetarian=True,
        is_vegan=True,
        is_gluten_free=True,
        is_available=True
    ))
    
    # Create menu items for Bombay Spice
    m6 = create_menu_item(store, r3_id, MenuItemCreate(
        name="Butter Chicken",
        description="Tender chicken in creamy tomato sauce",
        price=15.99,
        category="Curry",
        calories=580,
        is_vegetarian=False,
        is_vegan=False,
        is_gluten_free=True,
        is_available=True
    ))
    
    m7 = create_menu_item(store, r3_id, MenuItemCreate(
        name="Vegetable Biryani",
        description="Fragrant basmati rice with mixed vegetables",
        price=13.99,
        category="Rice",
        calories=450,
        is_vegetarian=True,
        is_vegan=True,
        is_gluten_free=True,
        is_available=True
    ))
    
    # Create menu items for Fresh Greens
    m8 = create_menu_item(store, r4_id, MenuItemCreate(
        name="Mediterranean Salad",
        description="Mixed greens with feta, olives, and hummus",
        price=10.99,
        category="Salads",
        calories=320,
        is_vegetarian=True,
        is_vegan=False,
        is_gluten_free=True,
        is_available=True
    ))
    
    m9 = create_menu_item(store, r4_id, MenuItemCreate(
        name="Grilled Chicken Salad",
        description="Grilled chicken breast over mixed greens",
        price=12.99,
        category="Salads",
        calories=380,
        is_vegetarian=False,
        is_vegan=False,
        is_gluten_free=True,
        is_available=True
    ))
    
    # Create drivers
    d1 = create_driver(store, DriverCreate(
        name="Marcus Johnson",
        phone="212-555-1001",
        email="marcus.j@lunchrush.com",
        zone="nyc_midtown",
        vehicle_type="bicycle"
    ))
    d1_id = d1["id"]
    store[DRIVERS][d1_id]["status"] = "available"
    store[DRIVERS][d1_id]["deliveries_today"] = 5
    store[DRIVERS][d1_id]["total_deliveries"] = 156
    store[DRIVERS][d1_id]["on_time_rate"] = 98.5
    
    d2 = create_driver(store, DriverCreate(
        name="Sarah Chen",
        phone="212-555-1002",
        email="sarah.c@lunchrush.com",
        zone="nyc_midtown",
        vehicle_type="scooter"
    ))
    d2_id = d2["id"]
    store[DRIVERS][d2_id]["status"] = "on_delivery"
    store[DRIVERS][d2_id]["deliveries_today"] = 8
    store[DRIVERS][d2_id]["total_deliveries"] = 243
    store[DRIVERS][d2_id]["on_time_rate"] = 97.2
    
    d3 = create_driver(store, DriverCreate(
        name="David Williams",
        phone="415-555-2001",
        email="david.w@lunchrush.com",
        zone="sf_soma",
        vehicle_type="bicycle"
    ))
    d3_id = d3["id"]
    store[DRIVERS][d3_id]["status"] = "available"
    store[DRIVERS][d3_id]["deliveries_today"] = 3
    store[DRIVERS][d3_id]["total_deliveries"] = 89
    store[DRIVERS][d3_id]["on_time_rate"] = 95.8
    
    d4 = create_driver(store, DriverCreate(
        name="Emily Rodriguez",
        phone="312-555-3001",
        email="emily.r@lunchrush.com",
        zone="chicago_loop",
        vehicle_type="car"
    ))
    d4_id = d4["id"]
    store[DRIVERS][d4_id]["status"] = "offline"
    store[DRIVERS][d4_id]["deliveries_today"] = 0
    store[DRIVERS][d4_id]["total_deliveries"] = 67
    store[DRIVERS][d4_id]["on_time_rate"] = 99.1
    
    # Create sample orders
    now = datetime.utcnow()
    
    # Order 1 - Delivered
    order1_id = str(uuid.uuid4())
    order1 = {
        "id": order1_id,
        "order_number": "LR-00001",
        "restaurant_id": r1_id,
        "driver_id": d1_id,
        "customer_name": "John Smith",
        "customer_email": "john.smith@company.com",
        "customer_phone": "212-555-9001",
        "delivery_address": "100 Wall St, Floor 15, New York, NY 10005",
        "special_instructions": "Leave at reception",
        "status": "delivered",
        "subtotal": 28.98,
        "delivery_fee": DELIVERY_FEE,
        "total_amount": 31.97,
        "estimated_delivery_time": now - timedelta(hours=2),
        "actual_delivery_time": now - timedelta(hours=2, minutes=5),
        "created_at": now - timedelta(hours=2, minutes=20),
        "updated_at": now - timedelta(hours=2, minutes=5),
    }
    store[ORDERS][order1_id] = order1
    
    oi1_id = str(uuid.uuid4())
    store[ORDER_ITEMS][oi1_id] = {
        "id": oi1_id,
        "order_id": order1_id,
        "menu_item_id": m1["id"],
        "quantity": 1,
        "unit_price": 16.99,
        "notes": None,
        "created_at": order1["created_at"]
    }
    
    oi2_id = str(uuid.uuid4())
    store[ORDER_ITEMS][oi2_id] = {
        "id": oi2_id,
        "order_id": order1_id,
        "menu_item_id": m3["id"],
        "quantity": 1,
        "unit_price": 11.99,
        "notes": "No croutons",
        "created_at": order1["created_at"]
    }
    
    # Order 2 - Out for delivery
    order2_id = str(uuid.uuid4())
    order2 = {
        "id": order2_id,
        "order_number": "LR-00002",
        "restaurant_id": r2_id,
        "driver_id": d2_id,
        "customer_name": "Lisa Wong",
        "customer_email": "lisa.wong@techcorp.com",
        "customer_phone": "212-555-9002",
        "delivery_address": "200 Park Ave, Suite 500, New York, NY 10166",
        "special_instructions": "Call upon arrival",
        "status": "out_for_delivery",
        "subtotal": 22.98,
        "delivery_fee": DELIVERY_FEE,
        "total_amount": 25.97,
        "estimated_delivery_time": now + timedelta(minutes=5),
        "actual_delivery_time": None,
        "created_at": now - timedelta(minutes=10),
        "updated_at": now - timedelta(minutes=3),
    }
    store[ORDERS][order2_id] = order2
    
    oi3_id = str(uuid.uuid4())
    store[ORDER_ITEMS][oi3_id] = {
        "id": oi3_id,
        "order_id": order2_id,
        "menu_item_id": m4["id"],
        "quantity": 1,
        "unit_price": 12.99,
        "notes": None,
        "created_at": order2["created_at"]
    }
    
    oi4_id = str(uuid.uuid4())
    store[ORDER_ITEMS][oi4_id] = {
        "id": oi4_id,
        "order_id": order2_id,
        "menu_item_id": m5["id"],
        "quantity": 1,
        "unit_price": 9.99,
        "notes": None,
        "created_at": order2["created_at"]
    }
    
    # Order 3 - Pending
    order3_id = str(uuid.uuid4())
    order3 = {
        "id": order3_id,
        "order_number": "LR-00003",
        "restaurant_id": r3_id,
        "driver_id": None,
        "customer_name": "Michael Brown",
        "customer_email": "michael.b@finance.com",
        "customer_phone": "212-555-9003",
        "delivery_address": "350 5th Ave, Floor 20, New York, NY 10118",
        "special_instructions": "Extra napkins please",
        "status": "pending",
        "subtotal": 29.98,
        "delivery_fee": DELIVERY_FEE,
        "total_amount": 32.97,
        "estimated_delivery_time": now + timedelta(minutes=18),
        "actual_delivery_time": None,
        "created_at": now - timedelta(minutes=2),
        "updated_at": now - timedelta(minutes=2),
    }
    store[ORDERS][order3_id] = order3
    
    oi5_id = str(uuid.uuid4())
    store[ORDER_ITEMS][oi5_id] = {
        "id": oi5_id,
        "order_id": order3_id,
        "menu_item_id": m6["id"],
        "quantity": 1,
        "unit_price": 15.99,
        "notes": "Extra spicy",
        "created_at": order3["created_at"]
    }
    
    oi6_id = str(uuid.uuid4())
    store[ORDER_ITEMS][oi6_id] = {
        "id": oi6_id,
        "order_id": order3_id,
        "menu_item_id": m7["id"],
        "quantity": 1,
        "unit_price": 13.99,
        "notes": None,
        "created_at": order3["created_at"]
    }