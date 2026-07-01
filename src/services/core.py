import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    RestaurantCreate, RestaurantUpdate,
    MenuItemCreate, MenuItemUpdate,
    OrderCreate, OrderUpdate,
    SubscriptionCreate, SubscriptionUpdate,
    OfficeClusterCreate, OfficeClusterUpdate
)


# Plan prices
PLAN_PRICES = {
    "office_pass": 99.0,
    "premium_pass": 199.0,
    "corporate_pass": 149.0
}

# Order status transitions
VALID_STATUS_TRANSITIONS = {
    "pending": ["confirmed", "cancelled"],
    "confirmed": ["preparing", "cancelled"],
    "preparing": ["ready", "cancelled"],
    "ready": ["out_for_delivery", "cancelled"],
    "out_for_delivery": ["delivered", "cancelled"],
    "delivered": [],
    "cancelled": []
}


def _next_order_number(store: dict[str, Any]) -> str:
    count = len(store["orders"])
    return f"ORD-{count + 1:06d}"


def _compute_time_slot_fields(slot: dict) -> dict:
    capacity = slot.get("capacity", 50)
    booked = slot.get("booked_count", 0)
    availability = ((capacity - booked) / capacity) * 100 if capacity > 0 else 0
    
    if booked >= capacity:
        status = "full"
    elif availability < 20:
        status = "limited"
    else:
        status = "available"
    
    is_surge = availability < 20
    surge_mult = slot.get("surge_multiplier", 1.0)
    if is_surge and surge_mult == 1.0:
        surge_mult = 1.5
    
    return {
        **slot,
        "availability_percentage": round(availability, 2),
        "status": status,
        "is_surge_pricing": is_surge,
        "surge_multiplier": surge_mult
    }


# Time Slot Functions
def list_time_slots(store: dict[str, Any], date: date, cluster_id: Optional[str] = None) -> dict:
    items = list(store["time_slots"].values())
    
    items = [i for i in items if i.get("date") == date]
    
    if cluster_id:
        items = [i for i in items if i.get("cluster_id") == cluster_id]
    
    items = [_compute_time_slot_fields(i) for i in items]
    
    return {"items": items, "total": len(items)}


def get_time_slot(store: dict[str, Any], slot_id: str) -> Optional[dict]:
    slot = store["time_slots"].get(slot_id)
    if slot:
        return _compute_time_slot_fields(slot)
    return None


# Restaurant Functions
def create_restaurant(store: dict[str, Any], data: RestaurantCreate) -> dict:
    if data.cluster_id and data.cluster_id not in store["office_clusters"]:
        return {"error": "Office cluster not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "rating": 0.0,
        "total_orders": 0,
        "created_at": now,
        "updated_at": now
    }
    store["restaurants"][record_id] = record
    return record


def list_restaurants(store: dict[str, Any], search: Optional[str] = None,
                     cuisine_type: Optional[str] = None, status: Optional[str] = None,
                     cluster_id: Optional[str] = None, sort_by: str = "name",
                     order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["restaurants"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if cuisine_type:
        items = [i for i in items if i.get("cuisine_type") == cuisine_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if cluster_id:
        items = [i for i in items if i.get("cluster_id") == cluster_id]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {"items": paginated, "total": total, "page": page, "page_size": page_size}


def get_restaurant(store: dict[str, Any], restaurant_id: str) -> Optional[dict]:
    return store["restaurants"].get(restaurant_id)


def update_restaurant(store: dict[str, Any], restaurant_id: str, data: RestaurantUpdate) -> Optional[dict]:
    record = store["restaurants"].get(restaurant_id)
    if not record:
        return None
    
    if data.cluster_id and data.cluster_id not in store["office_clusters"]:
        return {"error": "Office cluster not found", "status_code": 404}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_restaurant(store: dict[str, Any], restaurant_id: str) -> bool:
    if restaurant_id not in store["restaurants"]:
        return False
    
    menu_items_to_delete = [mid for mid, mi in store["menu_items"].items() 
                            if mi.get("restaurant_id") == restaurant_id]
    for mid in menu_items_to_delete:
        del store["menu_items"][mid]
    
    del store["restaurants"][restaurant_id]
    return True


# Menu Item Functions
def create_menu_item(store: dict[str, Any], data: MenuItemCreate) -> dict:
    restaurant = store["restaurants"].get(data.restaurant_id)
    if not restaurant:
        return {"error": "Restaurant not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "restaurant_name": restaurant["name"],
        "created_at": now,
        "updated_at": now
    }
    store["menu_items"][record_id] = record
    return record


def list_menu_items(store: dict[str, Any], restaurant_id: Optional[str] = None,
                    search: Optional[str] = None, category: Optional[str] = None,
                    is_vegetarian: Optional[bool] = None, is_available: Optional[bool] = None,
                    sort_by: str = "name", order: str = "asc",
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["menu_items"].values())
    
    for item in items:
        restaurant = store["restaurants"].get(item.get("restaurant_id"))
        item["restaurant_name"] = restaurant["name"] if restaurant else "Unknown"
    
    if restaurant_id:
        items = [i for i in items if i.get("restaurant_id") == restaurant_id]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if is_vegetarian is not None:
        items = [i for i in items if i.get("is_vegetarian") == is_vegetarian]
    
    if is_available is not None:
        items = [i for i in items if i.get("is_available") == is_available]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {"items": paginated, "total": total, "page": page, "page_size": page_size}


def get_menu_item(store: dict[str, Any], menu_item_id: str) -> Optional[dict]:
    item = store["menu_items"].get(menu_item_id)
    if item:
        restaurant = store["restaurants"].get(item.get("restaurant_id"))
        item["restaurant_name"] = restaurant["name"] if restaurant else "Unknown"
    return item


def update_menu_item(store: dict[str, Any], menu_item_id: str, data: MenuItemUpdate) -> Optional[dict]:
    record = store["menu_items"].get(menu_item_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    restaurant = store["restaurants"].get(record.get("restaurant_id"))
    record["restaurant_name"] = restaurant["name"] if restaurant else "Unknown"
    return record


def delete_menu_item(store: dict[str, Any], menu_item_id: str) -> bool:
    if menu_item_id not in store["menu_items"]:
        return False
    del store["menu_items"][menu_item_id]
    return True


# Order Functions
def create_order(store: dict[str, Any], data: OrderCreate) -> dict:
    time_slot = store["time_slots"].get(data.time_slot_id)
    if not time_slot:
        return {"error": "Time slot not found", "status_code": 404}
    
    if time_slot.get("booked_count", 0) >= time_slot.get("capacity", 50):
        return {"error": "Time slot is full", "status_code": 422}
    
    subscription = None
    if data.subscription_id:
        subscription = store["subscriptions"].get(data.subscription_id)
        if not subscription:
            return {"error": "Subscription not found", "status_code": 404}
    
    if data.cluster_id and data.cluster_id not in store["office_clusters"]:
        return {"error": "Office cluster not found", "status_code": 404}
    
    order_items = []
    subtotal = 0.0
    
    for item_data in data.items:
        menu_item = store["menu_items"].get(item_data.menu_item_id)
        if not menu_item:
            return {"error": f"Menu item {item_data.menu_item_id} not found", "status_code": 404}
        
        if not menu_item.get("is_available", True):
            return {"error": f"Menu item {menu_item['name']} is not available", "status_code": 422}
        
        restaurant = store["restaurants"].get(menu_item.get("restaurant_id"))
        if restaurant and restaurant.get("status") != "active":
            return {"error": f"Restaurant {restaurant['name']} is not active", "status_code": 422}
        
        unit_price = menu_item.get("price", 0)
        total_price = unit_price * item_data.quantity
        subtotal += total_price
        
        order_items.append({
            "menu_item_id": item_data.menu_item_id,
            "menu_item_name": menu_item.get("name", "Unknown"),
            "quantity": item_data.quantity,
            "unit_price": unit_price,
            "total_price": total_price,
            "special_instructions": item_data.special_instructions
        })
    
    delivery_fee = 30.0
    discount = 0.0
    
    if subscription and subscription.get("status") == "active":
        delivery_fee = 0.0
        if subscription.get("plan_type") == "premium_pass":
            discount = subtotal * 0.05
    
    total_amount = subtotal + delivery_fee - discount
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    estimated_delivery = time_slot.get("slot_time", now)
    
    record = {
        "id": record_id,
        "order_number": _next_order_number(store),
        "customer_name": data.customer_name,
        "customer_email": data.customer_email,
        "customer_phone": data.customer_phone,
        "delivery_address": data.delivery_address,
        "time_slot_id": data.time_slot_id,
        "time_slot_time": time_slot.get("slot_time"),
        "subscription_id": data.subscription_id,
        "cluster_id": data.cluster_id,
        "items": order_items,
        "subtotal": round(subtotal, 2),
        "delivery_fee": round(delivery_fee, 2),
        "discount": round(discount, 2),
        "total_amount": round(total_amount, 2),
        "payment_method": data.payment_method or "card",
        "payment_status": "pending",
        "status": "pending",
        "special_instructions": data.special_instructions,
        "estimated_delivery_time": estimated_delivery,
        "actual_delivery_time": None,
        "created_at": now,
        "updated_at": now
    }
    
    store["orders"][record_id] = record
    
    time_slot["booked_count"] = time_slot.get("booked_count", 0) + 1
    
    if subscription:
        subscription["total_orders"] = subscription.get("total_orders", 0) + 1
        subscription["total_savings"] = subscription.get("total_savings", 0) + delivery_fee + discount
    
    for item in order_items:
        menu_item = store["menu_items"].get(item["menu_item_id"])
        if menu_item:
            restaurant = store["restaurants"].get(menu_item.get("restaurant_id"))
            if restaurant:
                restaurant["total_orders"] = restaurant.get("total_orders", 0) + 1
    
    return record


def list_orders(store: dict[str, Any], search: Optional[str] = None,
                status: Optional[str] = None, subscription_id: Optional[str] = None,
                time_slot_id: Optional[str] = None, date_from: Optional[date] = None,
                date_to: Optional[date] = None, sort_by: str = "created_at",
                order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["orders"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("order_number", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if subscription_id:
        items = [i for i in items if i.get("subscription_id") == subscription_id]
    
    if time_slot_id:
        items = [i for i in items if i.get("time_slot_id") == time_slot_id]
    
    if date_from:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= date_to]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {"items": paginated, "total": total, "page": page, "page_size": page_size}


def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    return store["orders"].get(order_id)


def update_order(store: dict[str, Any], order_id: str, data: OrderUpdate) -> Optional[dict]:
    record = store["orders"].get(order_id)
    if not record:
        return None
    
    if data.status:
        current_status = record.get("status", "pending")
        valid_next = VALID_STATUS_TRANSITIONS.get(current_status, [])
        if data.status not in valid_next:
            return {"error": f"Cannot transition from {current_status} to {data.status}", "status_code": 422}
        
        if data.status == "delivered":
            record["actual_delivery_time"] = datetime.utcnow()
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_order(store: dict[str, Any], order_id: str) -> bool:
    record = store["orders"].get(order_id)
    if not record:
        return False
    
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    
    time_slot = store["time_slots"].get(record.get("time_slot_id"))
    if time_slot:
        time_slot["booked_count"] = max(0, time_slot.get("booked_count", 1) - 1)
    
    return True


# Subscription Functions
def create_subscription(store: dict[str, Any], data: SubscriptionCreate) -> dict:
    if data.cluster_id and data.cluster_id not in store["office_clusters"]:
        return {"error": "Office cluster not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    
    plan_price = PLAN_PRICES.get(data.plan_type, 99.0)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "plan_price": plan_price,
        "status": "active",
        "start_date": today,
        "end_date": today + timedelta(days=30),
        "auto_renew": True,
        "total_orders": 0,
        "total_savings": 0.0,
        "created_at": now,
        "updated_at": now
    }
    store["subscriptions"][record_id] = record
    return record


def list_subscriptions(store: dict[str, Any], search: Optional[str] = None,
                       plan_type: Optional[str] = None, status: Optional[str] = None,
                       sort_by: str = "created_at", order: str = "desc",
                       page: int = 1, page_size: int = 20) -> dict:
    items = list(store["subscriptions"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("customer_name", "")).lower() 
                 or search_lower in str(i.get("customer_email", "")).lower()]
    
    if plan_type:
        items = [i for i in items if i.get("plan_type") == plan_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {"items": paginated, "total": total, "page": page, "page_size": page_size}


def get_subscription(store: dict[str, Any], subscription_id: str) -> Optional[dict]:
    return store["subscriptions"].get(subscription_id)


def update_subscription(store: dict[str, Any], subscription_id: str, data: SubscriptionUpdate) -> Optional[dict]:
    record = store["subscriptions"].get(subscription_id)
    if not record:
        return None
    
    if data.plan_type and data.plan_type != record.get("plan_type"):
        record["plan_price"] = PLAN_PRICES.get(data.plan_type, 99.0)
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_subscription(store: dict[str, Any], subscription_id: str) -> bool:
    record = store["subscriptions"].get(subscription_id)
    if not record:
        return False
    
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    return True


# Office Cluster Functions
def create_office_cluster(store: dict[str, Any], data: OfficeClusterCreate) -> dict:
    existing = [c for c in store["office_clusters"].values() if c.get("name") == data.name]
    if existing:
        return {"error": "Office cluster with this name already exists", "status_code": 422}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "active_subscriptions": 0,
        "total_orders_today": 0,
        "created_at": now,
        "updated_at": now
    }
    store["office_clusters"][record_id] = record
    return record


def _compute_cluster_fields(store: dict[str, Any], cluster: dict) -> dict:
    cluster_id = cluster.get("id")
    
    active_subs = sum(1 for s in store["subscriptions"].values() 
                      if s.get("cluster_id") == cluster_id and s.get("status") == "active")
    
    today = date.today()
    orders_today = sum(1 for o in store["orders"].values()
                       if o.get("cluster_id") == cluster_id and 
                       o.get("created_at") and o["created_at"].date() == today)
    
    return {
        **cluster,
        "active_subscriptions": active_subs,
        "total_orders_today": orders_today
    }


def list_office_clusters(store: dict[str, Any], search: Optional[str] = None,
                         status: Optional[str] = None, sort_by: str = "name",
                         order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["office_clusters"].values())
    
    items = [_compute_cluster_fields(store, c) for c in items]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {"items": paginated, "total": total, "page": page, "page_size": page_size}


def get_office_cluster(store: dict[str, Any], cluster_id: str) -> Optional[dict]:
    cluster = store["office_clusters"].get(cluster_id)
    if cluster:
        return _compute_cluster_fields(store, cluster)
    return None


def update_office_cluster(store: dict[str, Any], cluster_id: str, data: OfficeClusterUpdate) -> Optional[dict]:
    record = store["office_clusters"].get(cluster_id)
    if not record:
        return None
    
    if data.name and data.name != record.get("name"):
        existing = [c for c in store["office_clusters"].values() 
                    if c.get("name") == data.name and c.get("id") != cluster_id]
        if existing:
            return {"error": "Office cluster with this name already exists", "status_code": 422}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _compute_cluster_fields(store, record)


def delete_office_cluster(store: dict[str, Any], cluster_id: str) -> Any:
    if cluster_id not in store["office_clusters"]:
        return False
    
    active_restaurants = [r for r in store["restaurants"].values() 
                          if r.get("cluster_id") == cluster_id]
    active_subscriptions = [s for s in store["subscriptions"].values() 
                            if s.get("cluster_id") == cluster_id and s.get("status") == "active"]
    
    if active_restaurants or active_subscriptions:
        return {"error": "Cannot delete cluster with active restaurants or subscriptions", "status_code": 400}
    
    del store["office_clusters"][cluster_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any], date_from: Optional[date] = None,
                        date_to: Optional[date] = None) -> dict:
    orders = list(store["orders"].values())
    
    if date_from:
        orders = [o for o in orders if o.get("created_at") and o["created_at"].date() >= date_from]
    if date_to:
        orders = [o for o in orders if o.get("created_at") and o["created_at"].date() <= date_to]
    
    today = date.today()
    today_orders = [o for o in orders if o.get("created_at") and o["created_at"].date() == today]
    
    total_orders_today = len(today_orders)
    total_revenue_today = sum(o.get("total_amount", 0) for o in today_orders)
    
    active_subscriptions = sum(1 for s in store["subscriptions"].values() if s.get("status") == "active")
    active_restaurants = sum(1 for r in store["restaurants"].values() if r.get("status") == "active")
    active_clusters = sum(1 for c in store["office_clusters"].values() if c.get("status") == "active")
    
    delivered_orders = [o for o in orders if o.get("status") == "delivered"]
    on_time_count = sum(1 for o in delivered_orders 
                        if o.get("actual_delivery_time") and o.get("estimated_delivery_time")
                        and o["actual_delivery_time"] <= o["estimated_delivery_time"])
    on_time_rate = (on_time_count / len(delivered_orders) * 100) if delivered_orders else 100.0
    
    delivery_times = []
    for o in delivered_orders:
        if o.get("actual_delivery_time") and o.get("created_at"):
            delta = (o["actual_delivery_time"] - o["created_at"]).total_seconds() / 60
            delivery_times.append(delta)
    avg_delivery_time = sum(delivery_times) / len(delivery_times) if delivery_times else 0.0
    
    total_subscriptions = len(store["subscriptions"])
    conversion_rate = (active_subscriptions / total_subscriptions * 100) if total_subscriptions else 0.0
    
    orders_by_status = {
        "pending": 0, "confirmed": 0, "preparing": 0, "ready": 0,
        "out_for_delivery": 0, "delivered": 0, "cancelled": 0
    }
    for o in orders:
        status = o.get("status", "pending")
        if status in orders_by_status:
            orders_by_status[status] += 1
    
    restaurant_stats = {}
    for o in orders:
        for item in o.get("items", []):
            menu_item = store["menu_items"].get(item.get("menu_item_id"))
            if menu_item:
                rest_id = menu_item.get("restaurant_id")
                if rest_id:
                    if rest_id not in restaurant_stats:
                        restaurant_stats[rest_id] = {"orders": 0, "revenue": 0}
                    restaurant_stats[rest_id]["orders"] += 1
                    restaurant_stats[rest_id]["revenue"] += item.get("total_price", 0)
    
    top_restaurants = []
    for rest_id, stats in restaurant_stats.items():
        restaurant = store["restaurants"].get(rest_id)
        if restaurant:
            top_restaurants.append({
                "id": rest_id,
                "name": restaurant.get("name", "Unknown"),
                "total_orders": stats["orders"],
                "revenue": round(stats["revenue"], 2)
            })
    
    top_restaurants.sort(key=lambda x: x["total_orders"], reverse=True)
    top_restaurants = top_restaurants[:5]
    
    return {
        "total_orders_today": total_orders_today,
        "total_revenue_today": round(total_revenue_today, 2),
        "active_subscriptions": active_subscriptions,
        "on_time_delivery_rate": round(on_time_rate, 2),
        "average_delivery_time_minutes": round(avg_delivery_time, 2),
        "active_restaurants": active_restaurants,
        "active_clusters": active_clusters,
        "subscription_conversion_rate": round(conversion_rate, 2),
        "orders_by_status": orders_by_status,
        "top_restaurants": top_restaurants
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["office_clusters"]:
        return
    
    now = datetime.utcnow()
    today = date.today()
    
    # Create Office Clusters
    cluster1_id = str(uuid.uuid4())
    cluster2_id = str(uuid.uuid4())
    cluster3_id = str(uuid.uuid4())
    
    store["office_clusters"][cluster1_id] = {
        "id": cluster1_id,
        "name": "Tech Park Plaza",
        "address": "123 Innovation Drive, Tech District",
        "delivery_zone": "Zone A",
        "total_employees": 2500,
        "contact_person": "Sarah Johnson",
        "contact_email": "sarah.johnson@techpark.com",
        "contact_phone": "+1-555-0101",
        "has_lobby_delivery": True,
        "has_digital_locker": True,
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    
    store["office_clusters"][cluster2_id] = {
        "id": cluster2_id,
        "name": "Financial District Tower",
        "address": "456 Wall Street, Financial District",
        "delivery_zone": "Zone B",
        "total_employees": 1800,
        "contact_person": "Michael Chen",
        "contact_email": "michael.chen@fdtower.com",
        "contact_phone": "+1-555-0102",
        "has_lobby_delivery": True,
        "has_digital_locker": False,
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    
    store["office_clusters"][cluster3_id] = {
        "id": cluster3_id,
        "name": "Creative Hub Center",
        "address": "789 Art Avenue, Design District",
        "delivery_zone": "Zone C",
        "total_employees": 950,
        "contact_person": "Emily Rodriguez",
        "contact_email": "emily@creativehub.com",
        "contact_phone": "+1-555-0103",
        "has_lobby_delivery": False,
        "has_digital_locker": True,
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    
    # Create Restaurants
    rest1_id = str(uuid.uuid4())
    rest2_id = str(uuid.uuid4())
    rest3_id = str(uuid.uuid4())
    rest4_id = str(uuid.uuid4())
    
    store["restaurants"][rest1_id] = {
        "id": rest1_id,
        "name": "Spice Garden",
        "cuisine_type": "indian",
        "address": "100 Curry Lane",
        "phone": "+1-555-1001",
        "email": "orders@spicegarden.com",
        "prep_time_minutes": 25,
        "commission_rate": 15.0,
        "cluster_id": cluster1_id,
        "status": "active",
        "rating": 4.5,
        "total_orders": 156,
        "created_at": now,
        "updated_at": now
    }
    
    store["restaurants"][rest2_id] = {
        "id": rest2_id,
        "name": "Dragon Palace",
        "cuisine_type": "chinese",
        "address": "200 Wok Street",
        "phone": "+1-555-1002",
        "email": "info@dragonpalace.com",
        "prep_time_minutes": 20,
        "commission_rate": 12.0,
        "cluster_id": cluster1_id,
        "status": "active",
        "rating": 4.3,
        "total_orders": 203,
        "created_at": now,
        "updated_at": now
    }
    
    store["restaurants"][rest3_id] = {
        "id": rest3_id,
        "name": "Bella Italia",
        "cuisine_type": "italian",
        "address": "300 Pasta Avenue",
        "phone": "+1-555-1003",
        "email": "reservations@bellaitalia.com",
        "prep_time_minutes": 30,
        "commission_rate": 18.0,
        "cluster_id": cluster2_id,
        "status": "active",
        "rating": 4.7,
        "total_orders": 89,
        "created_at": now,
        "updated_at": now
    }
    
    store["restaurants"][rest4_id] = {
        "id": rest4_id,
        "name": "Taco Fiesta",
        "cuisine_type": "mexican",
        "address": "400 Salsa Road",
        "phone": "+1-555-1004",
        "email": "hola@tacofiesta.com",
        "prep_time_minutes": 15,
        "commission_rate": 14.0,
        "cluster_id": cluster2_id,
        "status": "active",
        "rating": 4.2,
        "total_orders": 178,
        "created_at": now,
        "updated_at": now
    }
    
    # Create Menu Items
    menu1_id = str(uuid.uuid4())
    menu2_id = str(uuid.uuid4())
    menu3_id = str(uuid.uuid4())
    menu4_id = str(uuid.uuid4())
    menu5_id = str(uuid.uuid4())
    menu6_id = str(uuid.uuid4())
    
    store["menu_items"][menu1_id] = {
        "id": menu1_id,
        "restaurant_id": rest1_id,
        "restaurant_name": "Spice Garden",
        "name": "Butter Chicken",
        "description": "Tender chicken in rich tomato cream sauce",
        "price": 14.99,
        "category": "main",
        "is_vegetarian": False,
        "is_available": True,
        "prep_time_minutes": 20,
        "created_at": now,
        "updated_at": now
    }
    
    store["menu_items"][menu2_id] = {
        "id": menu2_id,
        "restaurant_id": rest1_id,
        "restaurant_name": "Spice Garden",
        "name": "Vegetable Biryani",
        "description": "Fragrant basmati rice with mixed vegetables",
        "price": 11.99,
        "category": "main",
        "is_vegetarian": True,
        "is_available": True,
        "prep_time_minutes": 25,
        "created_at": now,
        "updated_at": now
    }
    
    store["menu_items"][menu3_id] = {
        "id": menu3_id,
        "restaurant_id": rest2_id,
        "restaurant_name": "Dragon Palace",
        "name": "Kung Pao Chicken",
        "description": "Spicy stir-fried chicken with peanuts",
        "price": 13.49,
        "category": "main",
        "is_vegetarian": False,
        "is_available": True,
        "prep_time_minutes": 15,
        "created_at": now,
        "updated_at": now
    }
    
    store["menu_items"][menu4_id] = {
        "id": menu4_id,
        "restaurant_id": rest3_id,
        "restaurant_name": "Bella Italia",
        "name": "Spaghetti Carbonara",
        "description": "Classic pasta with bacon, eggs, and parmesan",
        "price": 15.99,
        "category": "main",
        "is_vegetarian": False,
        "is_available": True,
        "prep_time_minutes": 20,
        "created_at": now,
        "updated_at": now
    }
    
    store["menu_items"][menu5_id] = {
        "id": menu5_id,
        "restaurant_id": rest4_id,
        "restaurant_name": "Taco Fiesta",
        "name": "Chicken Burrito Bowl",
        "description": "Grilled chicken with rice, beans, and fresh salsa",
        "price": 12.49,
        "category": "main",
        "is_vegetarian": False,
        "is_available": True,
        "prep_time_minutes": 10,
        "created_at": now,
        "updated_at": now
    }
    
    store["menu_items"][menu6_id] = {
        "id": menu6_id,
        "restaurant_id": rest1_id,
        "restaurant_name": "Spice Garden",
        "name": "Mango Lassi",
        "description": "Sweet yogurt drink with fresh mango",
        "price": 4.99,
        "category": "beverage",
        "is_vegetarian": True,
        "is_available": True,
        "prep_time_minutes": 5,
        "created_at": now,
        "updated_at": now
    }
    
    # Create Time Slots
    for hour in [11, 12, 13, 14]:
        slot_id = str(uuid.uuid4())
        slot_time = datetime(today.year, today.month, today.day, hour, 30)
        booked = 15 if hour == 12 else 5
        
        store["time_slots"][slot_id] = {
            "id": slot_id,
            "slot_time": slot_time,
            "date": today,
            "capacity": 50,
            "booked_count": booked,
            "surge_multiplier": 1.0,
            "cluster_id": cluster1_id,
            "created_at": now,
            "updated_at": now
        }
    
    # Create Subscriptions
    sub1_id = str(uuid.uuid4())
    sub2_id = str(uuid.uuid4())
    sub3_id = str(uuid.uuid4())
    
    store["subscriptions"][sub1_id] = {
        "id": sub1_id,
        "customer_name": "John Smith",
        "customer_email": "john.smith@techcorp.com",
        "customer_phone": "+1-555-2001",
        "plan_type": "premium_pass",
        "plan_price": 199.0,
        "corporate_name": None,
        "cluster_id": cluster1_id,
        "status": "active",
        "start_date": today - timedelta(days=15),
        "end_date": today + timedelta(days=15),
        "auto_renew": True,
        "total_orders": 12,
        "total_savings": 45.60,
        "created_at": now - timedelta(days=15),
        "updated_at": now
    }
    
    store["subscriptions"][sub2_id] = {
        "id": sub2_id,
        "customer_name": "Alice Williams",
        "customer_email": "alice.williams@fintech.com",
        "customer_phone": "+1-555-2002",
        "plan_type": "office_pass",
        "plan_price": 99.0,
        "corporate_name": None,
        "cluster_id": cluster2_id,
        "status": "active",
        "start_date": today - timedelta(days=10),
        "end_date": today + timedelta(days=20),
        "auto_renew": True,
        "total_orders": 8,
        "total_savings": 240.0,
        "created_at": now - timedelta(days=10),
        "updated_at": now
    }
    
    store["subscriptions"][sub3_id] = {
        "id": sub3_id,
        "customer_name": "Corporate Account - TechStart Inc",
        "customer_email": "admin@techstart.com",
        "customer_phone": "+1-555-2003",
        "plan_type": "corporate_pass",
        "plan_price": 149.0,
        "corporate_name": "TechStart Inc",
        "cluster_id": cluster1_id,
        "status": "active",
        "start_date": today - timedelta(days=25),
        "end_date": today + timedelta(days=5),
        "auto_renew": True,
        "total_orders": 45,
        "total_savings": 1350.0,
        "created_at": now - timedelta(days=25),
        "updated_at": now
    }
    
    # Create Sample Orders
    time_slot = list(store["time_slots"].values())[0]
    
    order1_id = str(uuid.uuid4())
    store["orders"][order1_id] = {
        "id": order1_id,
        "order_number": "ORD-000001",
        "customer_name": "John Smith",
        "customer_email": "john.smith@techcorp.com",
        "customer_phone": "+1-555-2001",
        "delivery_address": "Tech Park Plaza, Floor 5, Desk 512",
        "time_slot_id": time_slot["id"],
        "time_slot_time": time_slot["slot_time"],
        "subscription_id": sub1_id,
        "cluster_id": cluster1_id,
        "items": [
            {
                "menu_item_id": menu1_id,
                "menu_item_name": "Butter Chicken",
                "quantity": 1,
                "unit_price": 14.99,
                "total_price": 14.99,
                "special_instructions": "Extra sauce please"
            },
            {
                "menu_item_id": menu6_id,
                "menu_item_name": "Mango Lassi",
                "quantity": 1,
                "unit_price": 4.99,
                "total_price": 4.99,
                "special_instructions": None
            }
        ],
        "subtotal": 19.98,
        "delivery_fee": 0.0,
        "discount": 1.0,
        "total_amount": 18.98,
        "payment_method": "card",
        "payment_status": "completed",
        "status": "delivered",
        "special_instructions": "Please call when arriving",
        "estimated_delivery_time": time_slot["slot_time"],
        "actual_delivery_time": time_slot["slot_time"] - timedelta(minutes=5),
        "created_at": now - timedelta(hours=2),
        "updated_at": now - timedelta(hours=1)
    }
    
    order2_id = str(uuid.uuid4())
    store["orders"][order2_id] = {
        "id": order2_id,
        "order_number": "ORD-000002",
        "customer_name": "Bob Johnson",
        "customer_email": "bob.johnson@techcorp.com",
        "customer_phone": "+1-555-3001",
        "delivery_address": "Tech Park Plaza, Floor 3, Desk 301",
        "time_slot_id": time_slot["id"],
        "time_slot_time": time_slot["slot_time"],
        "subscription_id": None,
        "cluster_id": cluster1_id,
        "items": [
            {
                "menu_item_id": menu3_id,
                "menu_item_name": "Kung Pao Chicken",
                "quantity": 2,
                "unit_price": 13.49,
                "total_price": 26.98,
                "special_instructions": "Less spicy"
            }
        ],
        "subtotal": 26.98,
        "delivery_fee": 30.0,
        "discount": 0.0,
        "total_amount": 56.98,
        "payment_method": "upi",
        "payment_status": "completed",
        "status": "preparing",
        "special_instructions": None,
        "estimated_delivery_time": time_slot["slot_time"],
        "actual_delivery_time": None,
        "created_at": now - timedelta(minutes=30),
        "updated_at": now - timedelta(minutes=15)
    }