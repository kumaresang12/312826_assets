import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    RestaurantCreate, RestaurantUpdate,
    MenuItemCreate, MenuItemUpdate,
    OrderCreate, OrderUpdate,
    UserCreate, UserUpdate
)
from src.database import get_store

# Restaurant functions
def create_restaurant(store: dict[str, Any], data: RestaurantCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_verified": False,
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
    cuisine_type: str = None,
    tier: str = None,
    is_verified: bool = None,
    city: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["restaurants"].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower() 
            or search_lower in i.get("address", "").lower()
        ]

    # Filters
    if cuisine_type:
        items = [i for i in items if i.get("cuisine_type") == cuisine_type]
    if tier:
        items = [i for i in items if i.get("tier") == tier]
    if is_verified is not None:
        items = [i for i in items if i.get("is_verified") == is_verified]
    if city:
        items = [i for i in items if i.get("city") == city]

    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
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
    del store["restaurants"][restaurant_id]
    return True

# Menu item functions
def create_menu_item(store: dict[str, Any], data: MenuItemCreate) -> Optional[dict]:
    # Verify restaurant exists
    if data.restaurant_id not in store["restaurants"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["menu_items"][record_id] = record
    return record

def get_menu_item(store: dict[str, Any], menu_item_id: str) -> Optional[dict]:
    return store["menu_items"].get(menu_item_id)

def get_menu_items(
    store: dict[str, Any],
    restaurant_id: str = None,
    category: str = None,
    is_available: bool = None,
    search: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["menu_items"].values())

    # Filters
    if restaurant_id:
        items = [i for i in items if i.get("restaurant_id") == restaurant_id]
    if category:
        items = [i for i in items if i.get("category") == category]
    if is_available is not None:
        items = [i for i in items if i.get("is_available") == is_available]
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("description", "").lower()
        ]

    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_menu_item(store: dict[str, Any], menu_item_id: str, data: MenuItemUpdate) -> Optional[dict]:
    record = store["menu_items"].get(menu_item_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_menu_item(store: dict[str, Any], menu_item_id: str) -> bool:
    if menu_item_id not in store["menu_items"]:
        return False
    del store["menu_items"][menu_item_id]
    return True

# User functions
def create_user(store: dict[str, Any], data: UserCreate) -> Optional[dict]:
    # Check email uniqueness
    for user in store["users"].values():
        if user.get("email") == data.email:
            return None  # Email already exists
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "total_orders": 0,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return record

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)

def get_users(
    store: dict[str, Any],
    search: str = None,
    customer_segment: str = None,
    city: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["users"].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]

    # Filters
    if customer_segment:
        items = [i for i in items if i.get("customer_segment") == customer_segment]
    if city:
        items = [i for i in items if i.get("city") == city]

    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Order functions
def _next_order_number(store: dict[str, Any]) -> str:
    count = len(store["orders"])
    return f"ORD-{count + 1:04d}"

def create_order(store: dict[str, Any], data: OrderCreate) -> Optional[dict]:
    # Verify user and restaurant exist
    if data.user_id not in store["users"]:
        return None
    if data.restaurant_id not in store["restaurants"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate ETA based on order type
    eta_minutes = 30 if data.order_type == "immediate" else 0
    
    record = {
        "id": record_id,
        "order_number": _next_order_number(store),
        **data.model_dump(),
        "status": "pending",
        "eta_minutes": eta_minutes,
        "created_at": now,
        "updated_at": now,
    }
    store["orders"][record_id] = record
    return record

def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    return store["orders"].get(order_id)

def get_orders(
    store: dict[str, Any],
    user_id: str = None,
    restaurant_id: str = None,
    status: str = None,
    customer_segment: str = None,
    order_type: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["orders"].values())

    # Filters
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    if restaurant_id:
        items = [i for i in items if i.get("restaurant_id") == restaurant_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if customer_segment:
        items = [i for i in items if i.get("customer_segment") == customer_segment]
    if order_type:
        items = [i for i in items if i.get("order_type") == order_type]

    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at", ""), reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_order(store: dict[str, Any], order_id: str, data: OrderUpdate) -> Optional[dict]:
    record = store["orders"].get(order_id)
    if not record:
        return None
    
    # Track if status is being updated to delivered to increment user's total_orders
    old_status = record.get("status")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Increment user's total_orders if order is now delivered
    if data.status == "delivered" and old_status != "delivered":
        user_id = record["user_id"]
        user = store["users"].get(user_id)
        if user:
            user["total_orders"] = user.get("total_orders", 0) + 1
            user["updated_at"] = datetime.utcnow()
    
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed restaurants
    if not store["restaurants"]:
        restaurants_data = [
            {
                "name": "Spice Garden",
                "phone": "+91-9876543210",
                "address": "MG Road, Sector 12",
                "city": "indore",
                "cuisine_type": "north_indian",
                "tier": "anchor",
                "commission_rate": 10.0,
                "hygiene_rating": 5
            },
            {
                "name": "Dragon Palace",
                "phone": "+91-9876543211",
                "address": "FC Road, Shivajinagar",
                "city": "pune",
                "cuisine_type": "chinese",
                "tier": "core",
                "commission_rate": 9.5,
                "hygiene_rating": 4
            },
            {
                "name": "Pizza Corner",
                "phone": "+91-9876543212",
                "address": "Pink City Mall",
                "city": "jaipur",
                "cuisine_type": "italian",
                "tier": "tail",
                "commission_rate": 8.5,
                "hygiene_rating": 3
            },
            {
                "name": "Dosa Palace",
                "phone": "+91-9876543213",
                "address": "Hazratganj Main Road",
                "city": "lucknow",
                "cuisine_type": "south_indian",
                "tier": "core",
                "commission_rate": 9.0,
                "hygiene_rating": 4
            }
        ]
        
        for restaurant_data in restaurants_data:
            create_restaurant(store, RestaurantCreate(**restaurant_data))
    
    # Seed users
    if not store["users"]:
        users_data = [
            {
                "name": "Rahul Sharma",
                "email": "rahul.sharma@email.com",
                "phone": "+91-9123456789",
                "customer_segment": "young_professional",
                "city": "indore",
                "default_address": "Vijay Nagar, Near Apollo Hospital"
            },
            {
                "name": "Priya Patel",
                "email": "priya.patel@email.com", 
                "phone": "+91-9123456788",
                "customer_segment": "student",
                "city": "pune",
                "default_address": "NIBM Road, Student Hostel"
            },
            {
                "name": "Amit Gupta",
                "email": "amit.gupta@email.com",
                "phone": "+91-9123456787",
                "customer_segment": "family",
                "city": "jaipur",
                "default_address": "Malviya Nagar, B-Block"
            }
        ]
        
        for user_data in users_data:
            create_user(store, UserCreate(**user_data))
    
    # Seed menu items (after restaurants exist)
    if not store["menu_items"] and store["restaurants"]:
        restaurant_ids = list(store["restaurants"].keys())
        
        menu_items_data = [
            {
                "restaurant_id": restaurant_ids[0],
                "name": "Butter Chicken",
                "description": "Creamy tomato-based chicken curry",
                "price": 320.0,
                "category": "mains",
                "is_available": True
            },
            {
                "restaurant_id": restaurant_ids[0],
                "name": "Garlic Naan",
                "description": "Fresh naan bread with garlic",
                "price": 80.0,
                "category": "appetizers",
                "is_available": True
            },
            {
                "restaurant_id": restaurant_ids[1],
                "name": "Hakka Noodles",
                "description": "Stir-fried noodles with vegetables",
                "price": 280.0,
                "category": "mains",
                "is_available": True
            },
            {
                "restaurant_id": restaurant_ids[2],
                "name": "Margherita Pizza",
                "description": "Classic pizza with mozzarella and basil",
                "price": 450.0,
                "category": "mains",
                "is_available": True
            },
            {
                "restaurant_id": restaurant_ids[3],
                "name": "Masala Dosa",
                "description": "Crispy crepe with spiced potato filling",
                "price": 180.0,
                "category": "mains",
                "is_available": True
            }
        ]
        
        for menu_item_data in menu_items_data:
            create_menu_item(store, MenuItemCreate(**menu_item_data))
    
    # Seed orders (after users and restaurants exist)
    if not store["orders"] and store["users"] and store["restaurants"]:
        user_ids = list(store["users"].keys())
        restaurant_ids = list(store["restaurants"].keys())
        
        orders_data = [
            {
                "user_id": user_ids[0],
                "restaurant_id": restaurant_ids[0],
                "total_amount": 520.0,
                "delivery_fee": 40.0,
                "customer_segment": "young_professional",
                "order_type": "immediate",
                "delivery_address": "Vijay Nagar, Near Apollo Hospital, Indore",
                "phone": "+91-9123456789",
                "notes": "Extra spicy please"
            },
            {
                "user_id": user_ids[1],
                "restaurant_id": restaurant_ids[1],
                "total_amount": 320.0,
                "delivery_fee": 30.0,
                "customer_segment": "student",
                "order_type": "scheduled",
                "delivery_address": "NIBM Road, Student Hostel, Pune",
                "phone": "+91-9123456788",
                "scheduled_time": datetime.utcnow() + timedelta(hours=2)
            }
        ]
        
        for order_data in orders_data:
            create_order(store, OrderCreate(**order_data))