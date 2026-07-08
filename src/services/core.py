import uuid
import random
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    RestaurantRequest, OrderRequest, OrderUpdateRequest,
    DeliveryPartnerRequest, HubRequest
)
from src.database import get_store

# Collection keys
RESTAURANTS_COLLECTION = "restaurants"
ORDERS_COLLECTION = "orders"
DELIVERY_PARTNERS_COLLECTION = "delivery_partners"
HUBS_COLLECTION = "hubs"

# Restaurant functions
def create_restaurant(store: dict[str, Any], data: RestaurantRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Set default commission rate based on tier if not provided
    commission_rate = data.commission_rate
    if commission_rate is None:
        if data.tier == "Tier A":
            commission_rate = 20.0
        elif data.tier == "Tier B":
            commission_rate = 24.0
        else:  # Tier C
            commission_rate = 28.0
    
    record = {
        "id": record_id,
        **data.model_dump(exclude={"commission_rate"}),
        "commission_rate": commission_rate,
        "rating": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    store[RESTAURANTS_COLLECTION][record_id] = record
    return record

def get_restaurant(store: dict[str, Any], restaurant_id: str) -> Optional[dict]:
    return store[RESTAURANTS_COLLECTION].get(restaurant_id)

def get_restaurants(store: dict[str, Any], search: str = None, cuisine: str = None,
                   tier: str = None, status: str = None, sort_by: str = "created_at",
                   order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[RESTAURANTS_COLLECTION].values())

    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or 
                search_lower in i.get("cuisine_type", "").lower()]

    # Filters
    if cuisine:
        items = [i for i in items if i.get("cuisine_type") == cuisine]
    if tier:
        items = [i for i in items if i.get("tier") == tier]
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    if sort_by == "rating":
        items.sort(key=lambda i: i.get("rating", 0), reverse=reverse)
    elif sort_by == "name":
        items.sort(key=lambda i: i.get("name", ""), reverse=reverse)
    else:  # created_at
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "restaurants": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_restaurant(store: dict[str, Any], restaurant_id: str, data: RestaurantRequest) -> Optional[dict]:
    record = store[RESTAURANTS_COLLECTION].get(restaurant_id)
    if not record:
        return None
    
    # Set commission rate based on tier if not provided
    commission_rate = data.commission_rate
    if commission_rate is None:
        if data.tier == "Tier A":
            commission_rate = 20.0
        elif data.tier == "Tier B":
            commission_rate = 24.0
        else:  # Tier C
            commission_rate = 28.0
    
    for field, value in data.model_dump(exclude={"commission_rate"}).items():
        record[field] = value
    record["commission_rate"] = commission_rate
    record["updated_at"] = datetime.utcnow()
    return record

def delete_restaurant(store: dict[str, Any], restaurant_id: str) -> bool:
    if restaurant_id not in store[RESTAURANTS_COLLECTION]:
        return False
    del store[RESTAURANTS_COLLECTION][restaurant_id]
    return True

# Order functions
def _next_order_number(store: dict[str, Any]) -> str:
    count = len(store[ORDERS_COLLECTION])
    return f"ORD-{count + 1:04d}"

def _calculate_delivery_fee() -> float:
    # Random delivery fee based on zone density
    zones = [12.0, 15.0, 20.0, 25.0]  # Different zone rates
    return random.choice(zones)

def create_order(store: dict[str, Any], data: OrderRequest) -> dict:
    # Verify restaurant exists
    if data.restaurant_id not in store[RESTAURANTS_COLLECTION]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Restaurant not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate totals
    subtotal = sum(item.quantity * item.price for item in data.items)
    delivery_fee = _calculate_delivery_fee()
    total_amount = subtotal + delivery_fee
    
    # Estimate delivery time (30 minutes from now)
    estimated_delivery_time = now + timedelta(minutes=30)
    
    record = {
        "id": record_id,
        "order_number": _next_order_number(store),
        **data.model_dump(),
        "items": [item.model_dump() for item in data.items],
        "subtotal": subtotal,
        "delivery_fee": delivery_fee,
        "total_amount": total_amount,
        "status": "pending",
        "delivery_partner_id": None,
        "estimated_delivery_time": estimated_delivery_time,
        "created_at": now,
        "updated_at": now,
    }
    store[ORDERS_COLLECTION][record_id] = record
    return record

def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    return store[ORDERS_COLLECTION].get(order_id)

def get_orders(store: dict[str, Any], search: str = None, status: str = None,
              restaurant_id: str = None, customer_phone: str = None,
              sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ORDERS_COLLECTION].values())

    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("order_number", "").lower() or 
                search_lower in i.get("customer_name", "").lower()]

    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if restaurant_id:
        items = [i for i in items if i.get("restaurant_id") == restaurant_id]
    if customer_phone:
        items = [i for i in items if i.get("customer_phone") == customer_phone]

    # Sort
    reverse = (order == "desc")
    if sort_by == "order_number":
        items.sort(key=lambda i: i.get("order_number", ""), reverse=reverse)
    elif sort_by == "total_amount":
        items.sort(key=lambda i: i.get("total_amount", 0), reverse=reverse)
    else:  # created_at
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "orders": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_order(store: dict[str, Any], order_id: str, data: OrderUpdateRequest) -> Optional[dict]:
    record = store[ORDERS_COLLECTION].get(order_id)
    if not record:
        return None
    
    # Verify delivery partner exists if provided
    if data.delivery_partner_id and data.delivery_partner_id not in store[DELIVERY_PARTNERS_COLLECTION]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Delivery partner not found")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    
    # Update estimated delivery time on status changes
    if data.status:
        if data.status == "confirmed":
            record["estimated_delivery_time"] = datetime.utcnow() + timedelta(minutes=25)
        elif data.status == "preparing":
            record["estimated_delivery_time"] = datetime.utcnow() + timedelta(minutes=20)
        elif data.status == "ready":
            record["estimated_delivery_time"] = datetime.utcnow() + timedelta(minutes=15)
        elif data.status == "picked_up":
            record["estimated_delivery_time"] = datetime.utcnow() + timedelta(minutes=10)
    
    record["updated_at"] = datetime.utcnow()
    return record

# Delivery Partner functions
def create_delivery_partner(store: dict[str, Any], data: DeliveryPartnerRequest) -> dict:
    # Verify hub exists
    if data.hub_id not in store[HUBS_COLLECTION]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Hub not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "rating": 0.0,
        "orders_today": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[DELIVERY_PARTNERS_COLLECTION][record_id] = record
    return record

def get_delivery_partner(store: dict[str, Any], partner_id: str) -> Optional[dict]:
    return store[DELIVERY_PARTNERS_COLLECTION].get(partner_id)

def get_delivery_partners(store: dict[str, Any], search: str = None, partner_type: str = None,
                         status: str = None, hub_id: str = None, sort_by: str = "name",
                         order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[DELIVERY_PARTNERS_COLLECTION].values())

    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or 
                search_lower in i.get("phone", "").lower()]

    # Filters
    if partner_type:
        items = [i for i in items if i.get("partner_type") == partner_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    if hub_id:
        items = [i for i in items if i.get("hub_id") == hub_id]

    # Sort
    reverse = (order == "desc")
    if sort_by == "rating":
        items.sort(key=lambda i: i.get("rating", 0), reverse=reverse)
    elif sort_by == "orders_today":
        items.sort(key=lambda i: i.get("orders_today", 0), reverse=reverse)
    else:  # name
        items.sort(key=lambda i: i.get("name", ""), reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "delivery_partners": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_delivery_partner(store: dict[str, Any], partner_id: str, data: DeliveryPartnerRequest) -> Optional[dict]:
    record = store[DELIVERY_PARTNERS_COLLECTION].get(partner_id)
    if not record:
        return None
    
    # Verify hub exists if hub_id is being changed
    if data.hub_id and data.hub_id not in store[HUBS_COLLECTION]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Hub not found")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Hub functions
def create_hub(store: dict[str, Any], data: HubRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "orders_today": 0,
        "utilization_percent": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    store[HUBS_COLLECTION][record_id] = record
    return record

def get_hub(store: dict[str, Any], hub_id: str) -> Optional[dict]:
    return store[HUBS_COLLECTION].get(hub_id)

def get_hubs(store: dict[str, Any], city: str = None, status: str = None,
            sort_by: str = "name", order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[HUBS_COLLECTION].values())

    # Filters
    if city:
        items = [i for i in items if i.get("city") == city]
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    if sort_by == "daily_capacity":
        items.sort(key=lambda i: i.get("daily_capacity", 0), reverse=reverse)
    elif sort_by == "orders_today":
        items.sort(key=lambda i: i.get("orders_today", 0), reverse=reverse)
    else:  # name
        items.sort(key=lambda i: i.get("name", ""), reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "hubs": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_hub(store: dict[str, Any], hub_id: str, data: HubRequest) -> Optional[dict]:
    record = store[HUBS_COLLECTION].get(hub_id)
    if not record:
        return None
    
    for field, value in data.model_dump().items():
        record[field] = value
    
    # Recalculate utilization percentage
    orders_today = record.get("orders_today", 0)
    daily_capacity = record.get("daily_capacity", 1)
    record["utilization_percent"] = min(100.0, (orders_today / daily_capacity) * 100)
    
    record["updated_at"] = datetime.utcnow()
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed Hubs first (required for delivery partners)
    if not store[HUBS_COLLECTION]:
        hubs_data = [
            {"name": "Koramangala Hub", "city": "bangalore", "address": "123 Koramangala Ring Road, Bangalore", "daily_capacity": 500, "area_sqft": 5000},
            {"name": "Bandra Hub", "city": "mumbai", "address": "456 Bandra West, Mumbai", "daily_capacity": 600, "area_sqft": 6000},
            {"name": "Gurgaon Hub", "city": "delhi_ncr", "address": "789 Sector 29, Gurgaon", "daily_capacity": 400, "area_sqft": 4500}
        ]
        
        for hub_data in hubs_data:
            from src.schemas import HubRequest
            create_hub(store, HubRequest(**hub_data))
    
    # Seed Restaurants
    if not store[RESTAURANTS_COLLECTION]:
        restaurants_data = [
            {"name": "Pizza Palace", "phone": "+919876543210", "email": "orders@pizzapalace.com", "address": "12 MG Road, Bangalore", "cuisine_type": "Italian", "tier": "Tier A", "commission_rate": 20.0, "status": "active"},
            {"name": "Spice Garden", "phone": "+919876543211", "address": "34 Brigade Road, Bangalore", "cuisine_type": "Indian", "tier": "Tier B", "commission_rate": 24.0, "status": "active"},
            {"name": "Burger Barn", "phone": "+919876543212", "email": "hello@burgerbarn.com", "address": "56 Commercial Street, Bangalore", "cuisine_type": "American", "tier": "Tier C", "commission_rate": 28.0, "status": "active"},
            {"name": "Sushi Express", "phone": "+919876543213", "address": "78 Linking Road, Mumbai", "cuisine_type": "Japanese", "tier": "Tier A", "commission_rate": 22.0, "status": "pending"}
        ]
        
        for restaurant_data in restaurants_data:
            from src.schemas import RestaurantRequest
            create_restaurant(store, RestaurantRequest(**restaurant_data))
    
    # Seed Delivery Partners
    if not store[DELIVERY_PARTNERS_COLLECTION]:
        hub_ids = list(store[HUBS_COLLECTION].keys())
        partners_data = [
            {"name": "Rajesh Kumar", "phone": "+919876543214", "email": "rajesh@nextdine.com", "partner_type": "in_house", "hub_id": hub_ids[0], "vehicle_number": "KA01AB1234", "status": "active"},
            {"name": "Amit Singh", "phone": "+919876543215", "partner_type": "gig_worker", "hub_id": hub_ids[0], "vehicle_number": "KA02CD5678", "status": "active"},
            {"name": "Priya Sharma", "phone": "+919876543216", "email": "priya@gmail.com", "partner_type": "in_house", "hub_id": hub_ids[1], "vehicle_number": "MH12EF9012", "status": "busy"},
            {"name": "Ravi Patel", "phone": "+919876543217", "partner_type": "gig_worker", "hub_id": hub_ids[2], "vehicle_number": "DL03GH3456", "status": "active"}
        ]
        
        for partner_data in partners_data:
            from src.schemas import DeliveryPartnerRequest
            create_delivery_partner(store, DeliveryPartnerRequest(**partner_data))
    
    # Seed Orders
    if not store[ORDERS_COLLECTION]:
        restaurant_ids = list(store[RESTAURANTS_COLLECTION].keys())
        orders_data = [
            {
                "restaurant_id": restaurant_ids[0],
                "customer_name": "John Doe",
                "customer_phone": "+919876543218",
                "delivery_address": "Apartment 3B, Green Park Society, Bangalore",
                "items": [
                    {"name": "Margherita Pizza", "quantity": 1, "price": 299.0},
                    {"name": "Garlic Bread", "quantity": 2, "price": 99.0}
                ],
                "special_instructions": "Extra cheese on pizza"
            },
            {
                "restaurant_id": restaurant_ids[1],
                "customer_name": "Sarah Wilson",
                "customer_phone": "+919876543219",
                "delivery_address": "House No. 45, Jayanagar 4th Block, Bangalore",
                "items": [
                    {"name": "Chicken Biryani", "quantity": 2, "price": 350.0},
                    {"name": "Raita", "quantity": 2, "price": 50.0}
                ]
            },
            {
                "restaurant_id": restaurant_ids[2],
                "customer_name": "Mike Johnson",
                "customer_phone": "+919876543220",
                "delivery_address": "Office Tower 2, Whitefield, Bangalore",
                "items": [
                    {"name": "Classic Burger", "quantity": 1, "price": 249.0},
                    {"name": "French Fries", "quantity": 1, "price": 99.0},
                    {"name": "Coke", "quantity": 2, "price": 45.0}
                ],
                "special_instructions": "No onions in burger"
            }
        ]
        
        for order_data in orders_data:
            from src.schemas import OrderRequest, OrderItem
            order_items = [OrderItem(**item) for item in order_data["items"]]
            order_request = OrderRequest(
                restaurant_id=order_data["restaurant_id"],
                customer_name=order_data["customer_name"],
                customer_phone=order_data["customer_phone"],
                delivery_address=order_data["delivery_address"],
                items=order_items,
                special_instructions=order_data.get("special_instructions")
            )
            create_order(store, order_request)