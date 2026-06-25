import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional
from src.schemas import (
    RestaurantCreate, RestaurantUpdate,
    MenuItemCreate, MenuItemUpdate,
    OrderCreate, OrderUpdate,
    DeliveryPartnerCreate, DeliveryPartnerUpdate
)

RESTAURANTS = "restaurants"
MENU_ITEMS = "menu_items"
ORDERS = "orders"
ORDER_ITEMS = "order_items"
DELIVERY_PARTNERS = "delivery_partners"

_order_counter = 0


def _next_order_number(store: dict[str, Any]) -> str:
    global _order_counter
    _order_counter += 1
    return f"ORD-{_order_counter:06d}"


# Restaurant Functions
def create_restaurant(store: dict[str, Any], data: RestaurantCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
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
    status: str = None,
    cuisine_type: str = None,
    is_featured: bool = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[RESTAURANTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("name", "").lower() or 
                 search_lower in i.get("cuisine_type", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if cuisine_type:
        items = [i for i in items if i.get("cuisine_type") == cuisine_type]
    
    if is_featured is not None:
        items = [i for i in items if i.get("is_featured") == is_featured]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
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
    if restaurant_id not in store[RESTAURANTS]:
        return False
    
    menu_items_to_delete = [
        mid for mid, m in store[MENU_ITEMS].items() 
        if m.get("restaurant_id") == restaurant_id
    ]
    for mid in menu_items_to_delete:
        del store[MENU_ITEMS][mid]
    
    del store[RESTAURANTS][restaurant_id]
    return True


# Menu Item Functions
def create_menu_item(store: dict[str, Any], data: MenuItemCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    restaurant = store[RESTAURANTS].get(data.restaurant_id)
    restaurant_name = restaurant["name"] if restaurant else ""
    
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
    item = store[MENU_ITEMS].get(menu_item_id)
    if item:
        restaurant = store[RESTAURANTS].get(item["restaurant_id"])
        item["restaurant_name"] = restaurant["name"] if restaurant else ""
    return item


def get_menu_items(
    store: dict[str, Any],
    restaurant_id: str = None,
    search: str = None,
    category: str = None,
    is_vegetarian: bool = None,
    is_available: bool = None,
    min_price: float = None,
    max_price: float = None,
    sort_by: str = "created_at",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[MENU_ITEMS].values())
    
    for item in items:
        restaurant = store[RESTAURANTS].get(item["restaurant_id"])
        item["restaurant_name"] = restaurant["name"] if restaurant else ""
    
    if restaurant_id:
        items = [i for i in items if i.get("restaurant_id") == restaurant_id]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if is_vegetarian is not None:
        items = [i for i in items if i.get("is_vegetarian") == is_vegetarian]
    
    if is_available is not None:
        items = [i for i in items if i.get("is_available") == is_available]
    
    if min_price is not None:
        items = [i for i in items if i.get("price", 0) >= min_price]
    
    if max_price is not None:
        items = [i for i in items if i.get("price", 0) <= max_price]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_menu_item(store: dict[str, Any], menu_item_id: str, data: MenuItemUpdate) -> Optional[dict]:
    record = store[MENU_ITEMS].get(menu_item_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    restaurant = store[RESTAURANTS].get(record["restaurant_id"])
    record["restaurant_name"] = restaurant["name"] if restaurant else ""
    
    return record


def delete_menu_item(store: dict[str, Any], menu_item_id: str) -> bool:
    if menu_item_id not in store[MENU_ITEMS]:
        return False
    del store[MENU_ITEMS][menu_item_id]
    return True


# Order Functions
def create_order(store: dict[str, Any], data: OrderCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    restaurant = store[RESTAURANTS].get(data.restaurant_id)
    restaurant_name = restaurant["name"] if restaurant else ""
    avg_prep_time = restaurant.get("average_prep_time_minutes", 30) if restaurant else 30
    
    order_items = []
    subtotal = 0.0
    
    for item_input in data.items:
        menu_item = store[MENU_ITEMS].get(item_input.menu_item_id)
        if menu_item:
            unit_price = menu_item["price"]
            item_subtotal = unit_price * item_input.quantity
            subtotal += item_subtotal
            
            order_items.append({
                "menu_item_id": item_input.menu_item_id,
                "menu_item_name": menu_item["name"],
                "quantity": item_input.quantity,
                "unit_price": unit_price,
                "subtotal": item_subtotal
            })
    
    delivery_fee = 40.0
    taxes = round(subtotal * 0.05, 2)
    total_amount = round(subtotal + delivery_fee + taxes, 2)
    
    estimated_delivery = now + timedelta(minutes=avg_prep_time + 30)
    
    order_number = _next_order_number(store)
    
    record = {
        "id": record_id,
        "order_number": order_number,
        "restaurant_id": data.restaurant_id,
        "restaurant_name": restaurant_name,
        "delivery_partner_id": None,
        "delivery_partner_name": None,
        "customer_name": data.customer_name,
        "customer_phone": data.customer_phone,
        "customer_email": data.customer_email,
        "delivery_address": data.delivery_address,
        "delivery_instructions": data.delivery_instructions,
        "items": order_items,
        "subtotal": subtotal,
        "delivery_fee": delivery_fee,
        "taxes": taxes,
        "total_amount": total_amount,
        "payment_method": data.payment_method,
        "payment_status": "pending",
        "status": "pending",
        "estimated_delivery_time": estimated_delivery,
        "actual_delivery_time": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[ORDERS][record_id] = record
    
    if restaurant:
        restaurant["total_orders"] = restaurant.get("total_orders", 0) + 1
    
    return record


def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    order = store[ORDERS].get(order_id)
    if order:
        restaurant = store[RESTAURANTS].get(order["restaurant_id"])
        order["restaurant_name"] = restaurant["name"] if restaurant else ""
        
        if order.get("delivery_partner_id"):
            partner = store[DELIVERY_PARTNERS].get(order["delivery_partner_id"])
            order["delivery_partner_name"] = partner["name"] if partner else None
    return order


def get_orders(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    restaurant_id: str = None,
    delivery_partner_id: str = None,
    payment_status: str = None,
    from_date: str = None,
    to_date: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[ORDERS].values())
    
    for item in items:
        restaurant = store[RESTAURANTS].get(item["restaurant_id"])
        item["restaurant_name"] = restaurant["name"] if restaurant else ""
        
        if item.get("delivery_partner_id"):
            partner = store[DELIVERY_PARTNERS].get(item["delivery_partner_id"])
            item["delivery_partner_name"] = partner["name"] if partner else None
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("order_number", "").lower() or 
                 search_lower in i.get("customer_name", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if restaurant_id:
        items = [i for i in items if i.get("restaurant_id") == restaurant_id]
    
    if delivery_partner_id:
        items = [i for i in items if i.get("delivery_partner_id") == delivery_partner_id]
    
    if payment_status:
        items = [i for i in items if i.get("payment_status") == payment_status]
    
    if from_date:
        from_dt = datetime.strptime(from_date, "%Y-%m-%d")
        items = [i for i in items if i.get("created_at") and i["created_at"] >= from_dt]
    
    if to_date:
        to_dt = datetime.strptime(to_date, "%Y-%m-%d") + timedelta(days=1)
        items = [i for i in items if i.get("created_at") and i["created_at"] < to_dt]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_order(store: dict[str, Any], order_id: str, data: OrderUpdate) -> Optional[dict]:
    record = store[ORDERS].get(order_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    restaurant = store[RESTAURANTS].get(record["restaurant_id"])
    record["restaurant_name"] = restaurant["name"] if restaurant else ""
    
    if record.get("delivery_partner_id"):
        partner = store[DELIVERY_PARTNERS].get(record["delivery_partner_id"])
        record["delivery_partner_name"] = partner["name"] if partner else None
    
    return record


def delete_order(store: dict[str, Any], order_id: str) -> bool:
    if order_id not in store[ORDERS]:
        return False
    del store[ORDERS][order_id]
    return True


def update_order_status(store: dict[str, Any], order_id: str, new_status: str) -> Optional[Any]:
    record = store[ORDERS].get(order_id)
    if not record:
        return None
    
    current_status = record.get("status")
    valid_transitions = {
        "pending": ["confirmed", "cancelled"],
        "confirmed": ["preparing", "cancelled"],
        "preparing": ["out_for_delivery"],
        "out_for_delivery": ["delivered"],
        "delivered": [],
        "cancelled": []
    }
    
    if new_status not in valid_transitions.get(current_status, []):
        return "invalid_transition"
    
    record["status"] = new_status
    record["updated_at"] = datetime.utcnow()
    
    if new_status == "delivered":
        record["actual_delivery_time"] = datetime.utcnow()
        if record.get("delivery_partner_id"):
            partner = store[DELIVERY_PARTNERS].get(record["delivery_partner_id"])
            if partner:
                partner["status"] = "available"
                partner["total_deliveries"] = partner.get("total_deliveries", 0) + 1
    
    restaurant = store[RESTAURANTS].get(record["restaurant_id"])
    record["restaurant_name"] = restaurant["name"] if restaurant else ""
    
    if record.get("delivery_partner_id"):
        partner = store[DELIVERY_PARTNERS].get(record["delivery_partner_id"])
        record["delivery_partner_name"] = partner["name"] if partner else None
    
    return record


def assign_delivery_partner(store: dict[str, Any], order_id: str, partner_id: str) -> Any:
    record = store[ORDERS].get(order_id)
    partner = store[DELIVERY_PARTNERS].get(partner_id)
    
    if partner.get("status") != "available":
        return "partner_not_available"
    
    if record.get("status") not in ["confirmed", "preparing"]:
        return "invalid_order_status"
    
    record["delivery_partner_id"] = partner_id
    record["delivery_partner_name"] = partner["name"]
    record["updated_at"] = datetime.utcnow()
    
    partner["status"] = "on_delivery"
    partner["updated_at"] = datetime.utcnow()
    
    restaurant = store[RESTAURANTS].get(record["restaurant_id"])
    record["restaurant_name"] = restaurant["name"] if restaurant else ""
    
    return record


# Delivery Partner Functions
def create_delivery_partner(store: dict[str, Any], data: DeliveryPartnerCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "rating": None,
        "total_deliveries": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[DELIVERY_PARTNERS][record_id] = record
    return record


def get_delivery_partner(store: dict[str, Any], partner_id: str) -> Optional[dict]:
    return store[DELIVERY_PARTNERS].get(partner_id)


def get_delivery_partner_by_phone(store: dict[str, Any], phone: str) -> Optional[dict]:
    for partner in store[DELIVERY_PARTNERS].values():
        if partner.get("phone") == phone:
            return partner
    return None


def get_delivery_partners(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    vehicle_type: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[DELIVERY_PARTNERS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("name", "").lower() or 
                 search_lower in i.get("phone", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if vehicle_type:
        items = [i for i in items if i.get("vehicle_type") == vehicle_type]
    
    reverse = (order == "desc")
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return "" if isinstance(sort_by, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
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


def update_delivery_partner(store: dict[str, Any], partner_id: str, data: DeliveryPartnerUpdate) -> Optional[dict]:
    record = store[DELIVERY_PARTNERS].get(partner_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_delivery_partner(store: dict[str, Any], partner_id: str) -> bool:
    if partner_id not in store[DELIVERY_PARTNERS]:
        return False
    
    for order in store[ORDERS].values():
        if order.get("delivery_partner_id") == partner_id:
            order["delivery_partner_id"] = None
            order["delivery_partner_name"] = None
    
    del store[DELIVERY_PARTNERS][partner_id]
    return True


def update_delivery_partner_status(store: dict[str, Any], partner_id: str, new_status: str) -> Optional[dict]:
    record = store[DELIVERY_PARTNERS].get(partner_id)
    if not record:
        return None
    record["status"] = new_status
    record["updated_at"] = datetime.utcnow()
    return record


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any], from_date: str = None, to_date: str = None) -> dict:
    orders = list(store[ORDERS].values())
    
    if from_date:
        from_dt = datetime.strptime(from_date, "%Y-%m-%d")
        orders = [o for o in orders if o.get("created_at") and o["created_at"] >= from_dt]
    
    if to_date:
        to_dt = datetime.strptime(to_date, "%Y-%m-%d") + timedelta(days=1)
        orders = [o for o in orders if o.get("created_at") and o["created_at"] < to_dt]
    
    total_orders = len(orders)
    total_revenue = sum(o.get("total_amount", 0) for o in orders)
    
    active_restaurants = sum(
        1 for r in store[RESTAURANTS].values() 
        if r.get("status") == "active"
    )
    
    active_delivery_partners = sum(
        1 for p in store[DELIVERY_PARTNERS].values() 
        if p.get("status") in ["available", "on_delivery"]
    )
    
    pending_orders = sum(1 for o in orders if o.get("status") == "pending")
    
    orders_in_progress = sum(
        1 for o in orders 
        if o.get("status") in ["confirmed", "preparing", "out_for_delivery"]
    )
    
    today = date.today()
    delivered_today = sum(
        1 for o in orders 
        if o.get("status") == "delivered" 
        and o.get("actual_delivery_time") 
        and o["actual_delivery_time"].date() == today
    )
    
    delivered_orders = [
        o for o in orders 
        if o.get("status") == "delivered" 
        and o.get("actual_delivery_time") 
        and o.get("created_at")
    ]
    
    average_delivery_time_minutes = None
    if delivered_orders:
        total_minutes = sum(
            (o["actual_delivery_time"] - o["created_at"]).total_seconds() / 60 
            for o in delivered_orders
        )
        average_delivery_time_minutes = round(total_minutes / len(delivered_orders), 2)
    
    on_time_delivery_rate = None
    orders_with_estimate = [
        o for o in delivered_orders 
        if o.get("estimated_delivery_time")
    ]
    if orders_with_estimate:
        on_time = sum(
            1 for o in orders_with_estimate 
            if o["actual_delivery_time"] <= o["estimated_delivery_time"]
        )
        on_time_delivery_rate = round((on_time / len(orders_with_estimate)) * 100, 2)
    
    return {
        "total_orders": total_orders,
        "total_revenue": round(total_revenue, 2),
        "active_restaurants": active_restaurants,
        "active_delivery_partners": active_delivery_partners,
        "pending_orders": pending_orders,
        "orders_in_progress": orders_in_progress,
        "delivered_today": delivered_today,
        "average_delivery_time_minutes": average_delivery_time_minutes,
        "on_time_delivery_rate": on_time_delivery_rate
    }


# Seed Data Function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[RESTAURANTS]:
        return
    
    # Create restaurants
    r1 = create_restaurant(store, RestaurantCreate(
        name="Spice Garden",
        description="Authentic Indian cuisine with a modern twist",
        address="123 Curry Lane, Mumbai 400001",
        phone="+91-9876543210",
        email="info@spicegarden.com",
        cuisine_type="Indian",
        fssai_license_number="FSSAI123456",
        commission_rate=15.0,
        average_prep_time_minutes=25,
        is_featured=True,
        status="active"
    ))
    
    r2 = create_restaurant(store, RestaurantCreate(
        name="Dragon Palace",
        description="Traditional Chinese dishes prepared by expert chefs",
        address="456 Noodle Street, Delhi 110001",
        phone="+91-9876543211",
        email="contact@dragonpalace.com",
        cuisine_type="Chinese",
        fssai_license_number="FSSAI789012",
        commission_rate=12.5,
        average_prep_time_minutes=20,
        is_featured=True,
        status="active"
    ))
    
    r3 = create_restaurant(store, RestaurantCreate(
        name="Pasta Paradise",
        description="Authentic Italian pasta and pizzas",
        address="789 Rome Road, Bangalore 560001",
        phone="+91-9876543212",
        email="hello@pastaparadise.com",
        cuisine_type="Italian",
        commission_rate=18.0,
        average_prep_time_minutes=30,
        is_featured=False,
        status="active"
    ))
    
    r4 = create_restaurant(store, RestaurantCreate(
        name="Burger Barn",
        description="Gourmet burgers and fries",
        address="321 Fast Food Ave, Chennai 600001",
        phone="+91-9876543213",
        cuisine_type="American",
        commission_rate=10.0,
        average_prep_time_minutes=15,
        is_featured=False,
        status="pending"
    ))
    
    # Create menu items for Spice Garden
    m1 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r1["id"],
        name="Butter Chicken",
        description="Creamy tomato-based curry with tender chicken",
        price=350.0,
        category="Main Course",
        is_vegetarian=False,
        is_available=True,
        prep_time_minutes=20
    ))
    
    m2 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r1["id"],
        name="Paneer Tikka",
        description="Grilled cottage cheese with spices",
        price=280.0,
        category="Starters",
        is_vegetarian=True,
        is_available=True,
        prep_time_minutes=15
    ))
    
    m3 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r1["id"],
        name="Dal Makhani",
        description="Slow-cooked black lentils in creamy gravy",
        price=220.0,
        category="Main Course",
        is_vegetarian=True,
        is_available=True,
        prep_time_minutes=25
    ))
    
    # Create menu items for Dragon Palace
    m4 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r2["id"],
        name="Kung Pao Chicken",
        description="Spicy stir-fried chicken with peanuts",
        price=320.0,
        category="Main Course",
        is_vegetarian=False,
        is_available=True,
        prep_time_minutes=18
    ))
    
    m5 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r2["id"],
        name="Vegetable Fried Rice",
        description="Classic Chinese fried rice with fresh vegetables",
        price=180.0,
        category="Rice",
        is_vegetarian=True,
        is_available=True,
        prep_time_minutes=12
    ))
    
    # Create menu items for Pasta Paradise
    m6 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r3["id"],
        name="Spaghetti Carbonara",
        description="Classic Roman pasta with egg, cheese, and pancetta",
        price=380.0,
        category="Pasta",
        is_vegetarian=False,
        is_available=True,
        prep_time_minutes=20
    ))
    
    m7 = create_menu_item(store, MenuItemCreate(
        restaurant_id=r3["id"],
        name="Margherita Pizza",
        description="Traditional pizza with tomato, mozzarella, and basil",
        price=420.0,
        category="Pizza",
        is_vegetarian=True,
        is_available=True,
        prep_time_minutes=25
    ))
    
    # Create delivery partners
    dp1 = create_delivery_partner(store, DeliveryPartnerCreate(
        name="Rajesh Kumar",
        phone="+91-9988776655",
        email="rajesh.kumar@delivery.com",
        vehicle_type="motorcycle",
        vehicle_number="MH01AB1234",
        license_number="DL123456789",
        status="available"
    ))
    
    dp2 = create_delivery_partner(store, DeliveryPartnerCreate(
        name="Suresh Patel",
        phone="+91-9988776656",
        email="suresh.patel@delivery.com",
        vehicle_type="scooter",
        vehicle_number="DL02CD5678",
        license_number="DL987654321",
        status="available"
    ))
    
    dp3 = create_delivery_partner(store, DeliveryPartnerCreate(
        name="Amit Singh",
        phone="+91-9988776657",
        vehicle_type="bicycle",
        vehicle_number="NA",
        status="offline"
    ))
    
    dp4 = create_delivery_partner(store, DeliveryPartnerCreate(
        name="Priya Sharma",
        phone="+91-9988776658",
        email="priya.sharma@delivery.com",
        vehicle_type="motorcycle",
        vehicle_number="KA03EF9012",
        license_number="DL456789012",
        status="on_delivery"
    ))
    
    # Create some orders
    order1 = create_order(store, OrderCreate(
        restaurant_id=r1["id"],
        customer_name="Vikram Mehta",
        customer_phone="+91-9123456789",
        customer_email="vikram.mehta@email.com",
        delivery_address="42 Green Park, Mumbai 400002",
        delivery_instructions="Ring the bell twice",
        items=[
            OrderItemInput(menu_item_id=m1["id"], quantity=2),
            OrderItemInput(menu_item_id=m2["id"], quantity=1)
        ],
        payment_method="upi"
    ))
    
    order2 = create_order(store, OrderCreate(
        restaurant_id=r2["id"],
        customer_name="Ananya Reddy",
        customer_phone="+91-9123456790",
        delivery_address="78 Lake View Apartments, Delhi 110002",
        items=[
            OrderItemInput(menu_item_id=m4["id"], quantity=1),
            OrderItemInput(menu_item_id=m5["id"], quantity=2)
        ],
        payment_method="card"
    ))
    
    order3 = create_order(store, OrderCreate(
        restaurant_id=r3["id"],
        customer_name="Karthik Nair",
        customer_phone="+91-9123456791",
        customer_email="karthik.nair@email.com",
        delivery_address="15 MG Road, Bangalore 560002",
        delivery_instructions="Call before delivery",
        items=[
            OrderItemInput(menu_item_id=m6["id"], quantity=1),
            OrderItemInput(menu_item_id=m7["id"], quantity=1)
        ],
        payment_method="wallet"
    ))
    
    # Update some order statuses for variety
    store[ORDERS][order1["id"]]["status"] = "confirmed"
    store[ORDERS][order1["id"]]["payment_status"] = "paid"
    
    store[ORDERS][order2["id"]]["status"] = "preparing"
    store[ORDERS][order2["id"]]["payment_status"] = "paid"
    store[ORDERS][order2["id"]]["delivery_partner_id"] = dp4["id"]
    store[ORDERS][order2["id"]]["delivery_partner_name"] = dp4["name"]