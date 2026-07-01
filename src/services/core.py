import uuid
from datetime import datetime
from typing import Any, Optional
from src.schemas import (
    RestaurantCreate, RestaurantUpdate,
    MenuItemCreate, MenuItemUpdate,
    OrderCreate, OrderUpdate,
    RiderCreate, RiderUpdate,
    DeliveryCreate, DeliveryUpdate,
)


# Restaurant Functions
def create_restaurant(store: dict[str, Any], data: RestaurantCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["restaurants"][record_id] = record
    return record


def get_restaurant(store: dict[str, Any], restaurant_id: str) -> Optional[dict]:
    return store["restaurants"].get(restaurant_id)


def get_restaurants(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    cuisine_type: str = None,
    min_rating: float = None,
    max_prep_time: int = None,
    is_lunch_express: bool = None,
    sort_by: str = "rating",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["restaurants"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("cuisine_type", "").lower()]
    
    if cuisine_type:
        items = [i for i in items if i.get("cuisine_type", "").lower() == cuisine_type.lower()]
    
    if min_rating is not None:
        items = [i for i in items if (i.get("rating") or 0) >= min_rating]
    
    if max_prep_time is not None:
        items = [i for i in items if i.get("avg_prep_time") and i.get("avg_prep_time") <= max_prep_time]
    
    if is_lunch_express is not None:
        items = [i for i in items if i.get("is_lunch_express") == is_lunch_express]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) if i.get(sort_by) is not None else "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_restaurant(store: dict[str, Any], restaurant_id: str, data: RestaurantUpdate) -> Optional[dict]:
    record = store["restaurants"].get(restaurant_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_restaurant(store: dict[str, Any], restaurant_id: str) -> bool:
    if restaurant_id not in store["restaurants"]:
        return False
    
    menu_items_to_delete = [
        mid for mid, mi in store["menu_items"].items()
        if mi["restaurant_id"] == restaurant_id
    ]
    for mid in menu_items_to_delete:
        del store["menu_items"][mid]
    
    del store["restaurants"][restaurant_id]
    return True


# Menu Item Functions
def create_menu_item(store: dict[str, Any], data: MenuItemCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["menu_items"][record_id] = record
    
    restaurant = store["restaurants"].get(data.restaurant_id)
    if restaurant:
        record["restaurant_name"] = restaurant.get("name")
    
    return record


def get_menu_item(store: dict[str, Any], menu_item_id: str) -> Optional[dict]:
    item = store["menu_items"].get(menu_item_id)
    if item:
        item = dict(item)
        restaurant = store["restaurants"].get(item.get("restaurant_id"))
        if restaurant:
            item["restaurant_name"] = restaurant.get("name")
    return item


def get_menu_items(
    store: dict[str, Any],
    restaurant_id: str = None,
    search: str = None,
    category: str = None,
    max_price: float = None,
    max_calories: int = None,
    is_available: bool = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["menu_items"].values())
    
    if restaurant_id:
        items = [i for i in items if i.get("restaurant_id") == restaurant_id]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if max_price is not None:
        items = [i for i in items if i.get("price", 0) <= max_price]
    
    if max_calories is not None:
        items = [i for i in items if i.get("calories") and i.get("calories") <= max_calories]
    
    if is_available is not None:
        items = [i for i in items if i.get("is_available") == is_available]
    
    for item in items:
        restaurant = store["restaurants"].get(item.get("restaurant_id"))
        if restaurant:
            item["restaurant_name"] = restaurant.get("name")
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) if i.get(sort_by) is not None else "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_menu_item(store: dict[str, Any], menu_item_id: str, data: MenuItemUpdate) -> Optional[dict]:
    record = store["menu_items"].get(menu_item_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    restaurant = store["restaurants"].get(record.get("restaurant_id"))
    if restaurant:
        record["restaurant_name"] = restaurant.get("name")
    
    return record


def delete_menu_item(store: dict[str, Any], menu_item_id: str) -> bool:
    if menu_item_id not in store["menu_items"]:
        return False
    del store["menu_items"][menu_item_id]
    return True


# Order Functions
def _next_order_number(store: dict[str, Any]) -> str:
    count = len(store["orders"])
    return f"ORD-{count + 1:04d}"


def create_order(store: dict[str, Any], data: OrderCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    order_items = []
    subtotal = 0.0
    
    for item in data.items:
        menu_item = store["menu_items"].get(item.menu_item_id)
        unit_price = menu_item["price"]
        item_subtotal = unit_price * item.quantity
        subtotal += item_subtotal
        
        order_item = {
            "id": str(uuid.uuid4()),
            "order_id": record_id,
            "menu_item_id": item.menu_item_id,
            "menu_item_name": menu_item.get("name"),
            "quantity": item.quantity,
            "unit_price": unit_price,
            "subtotal": item_subtotal,
        }
        order_items.append(order_item)
        store["order_items"][order_item["id"]] = order_item
    
    delivery_fee = 1.99
    if data.is_premium_delivery:
        delivery_fee += 2.50
    
    service_fee = round(subtotal * 0.12, 2)
    total_amount = round(subtotal + delivery_fee + service_fee, 2)
    
    restaurant = store["restaurants"].get(data.restaurant_id)
    
    record = {
        "id": record_id,
        "order_number": _next_order_number(store),
        "restaurant_id": data.restaurant_id,
        "restaurant_name": restaurant.get("name") if restaurant else None,
        "customer_name": data.customer_name,
        "customer_phone": data.customer_phone,
        "customer_email": data.customer_email,
        "delivery_address": data.delivery_address,
        "requested_delivery_time": data.requested_delivery_time,
        "special_instructions": data.special_instructions,
        "is_premium_delivery": data.is_premium_delivery,
        "status": "pending",
        "subtotal": round(subtotal, 2),
        "delivery_fee": delivery_fee,
        "service_fee": service_fee,
        "total_amount": total_amount,
        "items": order_items,
        "created_at": now,
        "updated_at": now,
    }
    store["orders"][record_id] = record
    return record


def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    order = store["orders"].get(order_id)
    if order:
        order = dict(order)
        order["items"] = [
            oi for oi in store["order_items"].values()
            if oi.get("order_id") == order_id
        ]
        restaurant = store["restaurants"].get(order.get("restaurant_id"))
        if restaurant:
            order["restaurant_name"] = restaurant.get("name")
    return order


def get_orders(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    restaurant_id: str = None,
    date_from: str = None,
    date_to: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["orders"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("order_number", "").lower() or search_lower in i.get("customer_name", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if restaurant_id:
        items = [i for i in items if i.get("restaurant_id") == restaurant_id]
    
    if date_from:
        try:
            date_from_dt = datetime.fromisoformat(date_from.replace("Z", "+00:00")).replace(tzinfo=None)
            items = [i for i in items if i.get("created_at") and i["created_at"] >= date_from_dt]
        except (ValueError, TypeError):
            pass
    
    if date_to:
        try:
            date_to_dt = datetime.fromisoformat(date_to.replace("Z", "+00:00")).replace(tzinfo=None)
            items = [i for i in items if i.get("created_at") and i["created_at"] <= date_to_dt]
        except (ValueError, TypeError):
            pass
    
    for item in items:
        item["items"] = [
            oi for oi in store["order_items"].values()
            if oi.get("order_id") == item["id"]
        ]
        restaurant = store["restaurants"].get(item.get("restaurant_id"))
        if restaurant:
            item["restaurant_name"] = restaurant.get("name")
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) if i.get(sort_by) is not None else "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_order(store: dict[str, Any], order_id: str, data: OrderUpdate) -> Optional[dict]:
    record = store["orders"].get(order_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    immutable_fields = ["order_number", "subtotal", "delivery_fee", "service_fee", "total_amount"]
    for field in immutable_fields:
        update_data.pop(field, None)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    record["items"] = [
        oi for oi in store["order_items"].values()
        if oi.get("order_id") == order_id
    ]
    
    return record


def update_order_status(store: dict[str, Any], order_id: str, status: str) -> Optional[dict]:
    record = store["orders"].get(order_id)
    if not record:
        return None
    record["status"] = status
    record["updated_at"] = datetime.utcnow()
    
    record["items"] = [
        oi for oi in store["order_items"].values()
        if oi.get("order_id") == order_id
    ]
    
    return record


def delete_order(store: dict[str, Any], order_id: str) -> bool:
    if order_id not in store["orders"]:
        return False
    
    order_items_to_delete = [
        oid for oid, oi in store["order_items"].items()
        if oi["order_id"] == order_id
    ]
    for oid in order_items_to_delete:
        del store["order_items"][oid]
    
    del store["orders"][order_id]
    return True


# Rider Functions
def create_rider(store: dict[str, Any], data: RiderCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "offline",
        "rating": 5.0,
        "total_deliveries": 0,
        "on_time_rate": 100.0,
        "created_at": now,
        "updated_at": now,
    }
    store["riders"][record_id] = record
    return record


def get_rider(store: dict[str, Any], rider_id: str) -> Optional[dict]:
    return store["riders"].get(rider_id)


def get_riders(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    zone: str = None,
    is_lunch_fleet: bool = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["riders"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("phone", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if zone:
        items = [i for i in items if i.get("zone") == zone]
    
    if is_lunch_fleet is not None:
        items = [i for i in items if i.get("is_lunch_fleet") == is_lunch_fleet]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) if i.get(sort_by) is not None else "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_rider(store: dict[str, Any], rider_id: str, data: RiderUpdate) -> Optional[dict]:
    record = store["riders"].get(rider_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def update_rider_status(store: dict[str, Any], rider_id: str, status: str) -> Optional[dict]:
    record = store["riders"].get(rider_id)
    if not record:
        return None
    record["status"] = status
    record["updated_at"] = datetime.utcnow()
    return record


def delete_rider(store: dict[str, Any], rider_id: str) -> bool:
    if rider_id not in store["riders"]:
        return False
    del store["riders"][rider_id]
    return True


# Delivery Functions
def _next_delivery_number(store: dict[str, Any]) -> str:
    count = len(store["deliveries"])
    return f"DEL-{count + 1:04d}"


def create_delivery(store: dict[str, Any], data: DeliveryCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    order = store["orders"].get(data.order_id)
    rider = store["riders"].get(data.rider_id)
    
    rider["status"] = "on_delivery"
    rider["updated_at"] = now
    
    order["status"] = "out_for_delivery"
    order["updated_at"] = now
    
    record = {
        "id": record_id,
        "delivery_number": _next_delivery_number(store),
        "order_id": data.order_id,
        "order_number": order.get("order_number") if order else None,
        "rider_id": data.rider_id,
        "rider_name": rider.get("name") if rider else None,
        "status": "assigned",
        "estimated_delivery_time": data.estimated_delivery_time,
        "actual_delivery_time": None,
        "current_temperature": None,
        "is_on_time": None,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store["deliveries"][record_id] = record
    return record


def get_delivery(store: dict[str, Any], delivery_id: str) -> Optional[dict]:
    delivery = store["deliveries"].get(delivery_id)
    if delivery:
        delivery = dict(delivery)
        order = store["orders"].get(delivery.get("order_id"))
        if order:
            delivery["order_number"] = order.get("order_number")
        rider = store["riders"].get(delivery.get("rider_id"))
        if rider:
            delivery["rider_name"] = rider.get("name")
        
        if delivery.get("actual_delivery_time") and delivery.get("estimated_delivery_time"):
            delivery["is_on_time"] = delivery["actual_delivery_time"] <= delivery["estimated_delivery_time"]
    return delivery


def get_deliveries(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    rider_id: str = None,
    date_from: str = None,
    date_to: str = None,
    is_on_time: bool = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["deliveries"].values())
    
    for item in items:
        order_rec = store["orders"].get(item.get("order_id"))
        if order_rec:
            item["order_number"] = order_rec.get("order_number")
        rider = store["riders"].get(item.get("rider_id"))
        if rider:
            item["rider_name"] = rider.get("name")
        
        if item.get("actual_delivery_time") and item.get("estimated_delivery_time"):
            item["is_on_time"] = item["actual_delivery_time"] <= item["estimated_delivery_time"]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("delivery_number", "").lower() or search_lower in i.get("rider_name", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if rider_id:
        items = [i for i in items if i.get("rider_id") == rider_id]
    
    if date_from:
        try:
            date_from_dt = datetime.fromisoformat(date_from.replace("Z", "+00:00")).replace(tzinfo=None)
            items = [i for i in items if i.get("created_at") and i["created_at"] >= date_from_dt]
        except (ValueError, TypeError):
            pass
    
    if date_to:
        try:
            date_to_dt = datetime.fromisoformat(date_to.replace("Z", "+00:00")).replace(tzinfo=None)
            items = [i for i in items if i.get("created_at") and i["created_at"] <= date_to_dt]
        except (ValueError, TypeError):
            pass
    
    if is_on_time is not None:
        items = [i for i in items if i.get("is_on_time") == is_on_time]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) if i.get(sort_by) is not None else "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_delivery(store: dict[str, Any], delivery_id: str, data: DeliveryUpdate) -> Optional[dict]:
    record = store["deliveries"].get(delivery_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    update_data.pop("order_id", None)
    update_data.pop("delivery_number", None)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    order = store["orders"].get(record.get("order_id"))
    if order:
        record["order_number"] = order.get("order_number")
    rider = store["riders"].get(record.get("rider_id"))
    if rider:
        record["rider_name"] = rider.get("name")
    
    return record


def update_delivery_status(store: dict[str, Any], delivery_id: str, status: str, current_temperature: float = None) -> Optional[dict]:
    record = store["deliveries"].get(delivery_id)
    if not record:
        return None
    
    now = datetime.utcnow()
    record["status"] = status
    record["updated_at"] = now
    
    if current_temperature is not None:
        record["current_temperature"] = current_temperature
    
    rider = store["riders"].get(record.get("rider_id"))
    order = store["orders"].get(record.get("order_id"))
    
    if status == "delivered":
        record["actual_delivery_time"] = now
        
        if record.get("estimated_delivery_time"):
            record["is_on_time"] = now <= record["estimated_delivery_time"]
        else:
            record["is_on_time"] = True
        
        if rider:
            rider["total_deliveries"] += 1
            
            all_rider_deliveries = [
                d for d in store["deliveries"].values()
                if d.get("rider_id") == rider["id"] and d.get("status") == "delivered"
            ]
            on_time_count = sum(1 for d in all_rider_deliveries if d.get("is_on_time"))
            if all_rider_deliveries:
                rider["on_time_rate"] = round((on_time_count / len(all_rider_deliveries)) * 100, 2)
            
            rider["status"] = "available"
            rider["updated_at"] = now
        
        if order:
            order["status"] = "delivered"
            order["updated_at"] = now
    
    elif status == "failed":
        if rider:
            rider["status"] = "available"
            rider["updated_at"] = now
    
    if order:
        record["order_number"] = order.get("order_number")
    if rider:
        record["rider_name"] = rider.get("name")
    
    return record


def delete_delivery(store: dict[str, Any], delivery_id: str) -> bool:
    if delivery_id not in store["deliveries"]:
        return False
    del store["deliveries"][delivery_id]
    return True


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store.get("restaurants"):
        return
    
    from datetime import timedelta
    
    r1 = create_restaurant(store, RestaurantCreate(
        name="Quick Bites Express",
        cuisine_type="American",
        address="123 Main St, New York, NY 10001",
        phone="212-555-0101",
        description="Fast casual American cuisine perfect for lunch",
        is_lunch_express=True,
        avg_prep_time=15,
        rating=4.5,
        commission_rate=15.0
    ))
    
    r2 = create_restaurant(store, RestaurantCreate(
        name="Sakura Sushi",
        cuisine_type="Japanese",
        address="456 Broadway, New York, NY 10012",
        phone="212-555-0202",
        description="Fresh sushi and Japanese favorites",
        is_lunch_express=True,
        avg_prep_time=20,
        rating=4.8,
        commission_rate=18.0
    ))
    
    r3 = create_restaurant(store, RestaurantCreate(
        name="Mediterranean Delights",
        cuisine_type="Mediterranean",
        address="789 Park Ave, New York, NY 10021",
        phone="212-555-0303",
        description="Healthy Mediterranean bowls and wraps",
        is_lunch_express=False,
        avg_prep_time=25,
        rating=4.3,
        commission_rate=12.0
    ))
    
    r4 = create_restaurant(store, RestaurantCreate(
        name="Taco Town",
        cuisine_type="Mexican",
        address="321 West St, San Francisco, CA 94102",
        phone="415-555-0404",
        description="Authentic Mexican street food",
        is_lunch_express=True,
        avg_prep_time=12,
        rating=4.6,
        commission_rate=14.0
    ))
    
    m1 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r1["id"],
        name="Classic Burger Combo",
        description="Angus beef burger with fries and drink",
        price=14.99,
        prep_time_minutes=12,
        category="executive_power",
        calories=850,
        protein_grams=35,
        allergens="Gluten, Dairy",
        is_available=True
    ))
    
    m2 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r1["id"],
        name="Grilled Chicken Salad",
        description="Fresh greens with grilled chicken breast",
        price=11.99,
        prep_time_minutes=8,
        category="wellness",
        calories=420,
        protein_grams=28,
        allergens="None",
        is_available=True
    ))
    
    m3 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r2["id"],
        name="Bento Box Special",
        description="Salmon, tuna, rice, miso soup, and salad",
        price=18.99,
        prep_time_minutes=15,
        category="executive_power",
        calories=680,
        protein_grams=42,
        allergens="Fish, Soy, Gluten",
        is_available=True
    ))
    
    m4 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r2["id"],
        name="California Roll Set",
        description="8-piece California roll with edamame",
        price=12.99,
        prep_time_minutes=10,
        category="budget",
        calories=450,
        protein_grams=18,
        allergens="Fish, Soy",
        is_available=True
    ))
    
    m5 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r3["id"],
        name="Mediterranean Power Bowl",
        description="Falafel, hummus, quinoa, and fresh vegetables",
        price=13.99,
        prep_time_minutes=15,
        category="wellness",
        calories=520,
        protein_grams=22,
        allergens="Sesame, Gluten",
        is_available=True
    ))
    
    m6 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r4["id"],
        name="Street Taco Trio",
        description="Three tacos with your choice of protein",
        price=9.99,
        prep_time_minutes=8,
        category="budget",
        calories=580,
        protein_grams=25,
        allergens="Gluten, Dairy",
        is_available=True
    ))
    
    rider1 = create_rider(store, RiderCreate(
        name="Mike Johnson",
        phone="212-555-1001",
        email="mike.j@lunchrush.com",
        zone="nyc_midtown",
        is_lunch_fleet=True,
        hourly_rate=18.50
    ))
    rider1["status"] = "available"
    
    rider2 = create_rider(store, RiderCreate(
        name="Sarah Chen",
        phone="212-555-1002",
        email="sarah.c@lunchrush.com",
        zone="nyc_midtown",
        is_lunch_fleet=True,
        hourly_rate=19.00
    ))
    rider2["status"] = "available"
    
    rider3 = create_rider(store, RiderCreate(
        name="David Martinez",
        phone="415-555-1003",
        email="david.m@lunchrush.com",
        zone="sf_soma",
        is_lunch_fleet=True,
        hourly_rate=20.00
    ))
    rider3["status"] = "on_delivery"
    
    rider4 = create_rider(store, RiderCreate(
        name="Emily Wilson",
        phone="312-555-1004",
        email="emily.w@lunchrush.com",
        zone="chicago_loop",
        is_lunch_fleet=False,
        hourly_rate=17.50
    ))
    rider4["status"] = "offline"
    
    now = datetime.utcnow()
    
    order1 = create_order(store, OrderCreate(
        restaurant_id=r1["id"],
        customer_name="John Smith",
        customer_phone="917-555-0001",
        customer_email="john.smith@email.com",
        delivery_address="100 Wall St, New York, NY 10005",
        requested_delivery_time=now + timedelta(hours=1),
        special_instructions="Leave at reception desk",
        is_premium_delivery=False,
        items=[
            {"menu_item_id": m1["id"], "quantity": 2},
            {"menu_item_id": m2["id"], "quantity": 1}
        ]
    ))
    order1["status"] = "preparing"
    
    order2 = create_order(store, OrderCreate(
        restaurant_id=r2["id"],
        customer_name="Lisa Brown",
        customer_phone="917-555-0002",
        customer_email="lisa.brown@email.com",
        delivery_address="200 Madison Ave, New York, NY 10016",
        requested_delivery_time=now + timedelta(minutes=45),
        special_instructions="Extra wasabi please",
        is_premium_delivery=True,
        items=[
            {"menu_item_id": m3["id"], "quantity": 1}
        ]
    ))
    order2["status"] = "confirmed"
    
    order3 = create_order(store, OrderCreate(
        restaurant_id=r3["id"],
        customer_name="Robert Davis",
        customer_phone="917-555-0003",
        customer_email="robert.d@email.com",
        delivery_address="300 5th Ave, New York, NY 10001",
        requested_delivery_time=now + timedelta(minutes=30),
        is_premium_delivery=False,
        items=[
            {"menu_item_id": m5["id"], "quantity": 3}
        ]
    ))