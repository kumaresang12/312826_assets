import uuid
import json
from datetime import datetime, timedelta, date
from typing import Any, Optional
from decimal import Decimal
from src.schemas import (
    RestaurantRequest, OrderRequest, OrderStatusRequest,
    DeliveryPartnerRequest, TopCuisineItem
)
from src.database import get_store

_RESTAURANTS = "restaurants"
_ORDERS = "orders"
_DELIVERY_PARTNERS = "delivery_partners"

# Restaurant functions
def create_restaurant(store: dict[str, Any], data: RestaurantRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "rating": Decimal("4.0"),  # Default rating
        "total_orders": 0,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store[_RESTAURANTS][record_id] = record
    return record

def get_restaurants(store: dict[str, Any], city: str = None, cuisine: str = None,
                   search: str = None, rating_min: float = None,
                   delivery_time_max: int = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_RESTAURANTS].values())
    
    # Filter by active restaurants only
    items = [i for i in items if i.get("is_active", True)]
    
    # Apply filters
    if city:
        items = [i for i in items if i.get("city", "").lower() == city.lower()]
    
    if cuisine:
        items = [i for i in items if i.get("cuisine_type") == cuisine]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("name", "")).lower() or
                search_lower in str(i.get("description", "")).lower()]
    
    if rating_min is not None:
        items = [i for i in items if float(i.get("rating", 0)) >= rating_min]
    
    if delivery_time_max is not None:
        items = [i for i in items if i.get("estimated_delivery_time", 999) <= delivery_time_max]
    
    # Sort by rating descending
    items.sort(key=lambda i: float(i.get("rating", 0)), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_restaurant(store: dict[str, Any], restaurant_id: str) -> Optional[dict]:
    restaurant = store[_RESTAURANTS].get(restaurant_id)
    if restaurant and restaurant.get("is_active", True):
        return restaurant
    return None

def update_restaurant(store: dict[str, Any], restaurant_id: str, data: RestaurantRequest) -> Optional[dict]:
    record = store[_RESTAURANTS].get(restaurant_id)
    if not record or not record.get("is_active", True):
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    _update_restaurant_stats(store, restaurant_id)
    return record

def delete_restaurant(store: dict[str, Any], restaurant_id: str) -> bool:
    if restaurant_id not in store[_RESTAURANTS]:
        return False
    
    # Soft delete by setting is_active to False
    store[_RESTAURANTS][restaurant_id]["is_active"] = False
    store[_RESTAURANTS][restaurant_id]["updated_at"] = datetime.utcnow()
    return True

def _update_restaurant_stats(store: dict[str, Any], restaurant_id: str):
    """Update computed fields for restaurant."""
    orders = [o for o in store[_ORDERS].values() 
             if o.get("restaurant_id") == restaurant_id and o.get("status") == "delivered"]
    
    restaurant = store[_RESTAURANTS].get(restaurant_id)
    if restaurant:
        restaurant["total_orders"] = len(orders)
        # Simple rating calculation - could be more sophisticated
        restaurant["rating"] = Decimal("4.2") if len(orders) > 0 else Decimal("4.0")

# Order functions
def _next_order_number(store: dict[str, Any]) -> str:
    count = len(store[_ORDERS])
    return f"ORD-{count + 1:06d}"

def create_order(store: dict[str, Any], data: OrderRequest) -> dict:
    # Validate restaurant exists and is active
    restaurant = get_restaurant(store, data.restaurant_id)
    if not restaurant:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Restaurant not found or inactive")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate total amount from items (simple calculation)
    try:
        items_data = json.loads(data.items) if isinstance(data.items, str) else data.items
        if isinstance(items_data, list):
            total_amount = sum(float(item.get("price", 0)) * int(item.get("quantity", 1)) for item in items_data)
        else:
            total_amount = 100.0  # Default for string items
    except:
        total_amount = 100.0  # Default fallback
    
    delivery_fee = float(restaurant.get("delivery_fee", 30.0))
    estimated_delivery_minutes = restaurant.get("estimated_delivery_time", 45)
    
    record = {
        "id": record_id,
        "order_number": _next_order_number(store),
        "restaurant_id": data.restaurant_id,
        "restaurant_name": restaurant["name"],
        "customer_name": data.customer_name,
        "customer_phone": data.customer_phone,
        "delivery_address": data.delivery_address,
        "items": data.items,
        "special_instructions": data.special_instructions,
        "payment_method": data.payment_method,
        "total_amount": Decimal(str(total_amount)),
        "delivery_fee": Decimal(str(delivery_fee)),
        "status": "pending",
        "delivery_partner_id": None,
        "delivery_partner_name": None,
        "estimated_delivery_time": now + timedelta(minutes=estimated_delivery_minutes),
        "created_at": now,
        "updated_at": now,
    }
    store[_ORDERS][record_id] = record
    
    # Update restaurant stats
    _update_restaurant_stats(store, data.restaurant_id)
    return record

def get_orders(store: dict[str, Any], status: str = None, restaurant_id: str = None,
              date_from: date = None, date_to: date = None,
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_ORDERS].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if restaurant_id:
        items = [i for i in items if i.get("restaurant_id") == restaurant_id]
    
    if date_from:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= date_to]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Enrich with partner names
    for item in items:
        if item.get("delivery_partner_id"):
            partner = store[_DELIVERY_PARTNERS].get(item["delivery_partner_id"])
            item["delivery_partner_name"] = partner.get("name") if partner else None
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    order = store[_ORDERS].get(order_id)
    if order:
        # Enrich with partner name
        if order.get("delivery_partner_id"):
            partner = store[_DELIVERY_PARTNERS].get(order["delivery_partner_id"])
            order["delivery_partner_name"] = partner.get("name") if partner else None
    return order

def update_order(store: dict[str, Any], order_id: str, data: OrderStatusRequest) -> Optional[dict]:
    record = store[_ORDERS].get(order_id)
    if not record:
        return None
    
    # Validate delivery partner if being assigned
    if data.delivery_partner_id:
        partner = get_delivery_partner(store, data.delivery_partner_id)
        if not partner:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Delivery partner not found")
        
        partner_status = _compute_delivery_partner_status(store, data.delivery_partner_id)
        if partner_status != "available":
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Delivery partner not available")
    
    record["status"] = data.status
    if data.delivery_partner_id:
        record["delivery_partner_id"] = data.delivery_partner_id
        partner = store[_DELIVERY_PARTNERS].get(data.delivery_partner_id)
        record["delivery_partner_name"] = partner.get("name") if partner else None
    
    record["updated_at"] = datetime.utcnow()
    
    # Update delivery partner stats
    if record.get("delivery_partner_id"):
        _update_delivery_partner_stats(store, record["delivery_partner_id"])
    
    return record

# Delivery Partner functions
def create_delivery_partner(store: dict[str, Any], data: DeliveryPartnerRequest) -> dict:
    # Check for unique phone
    existing = [p for p in store[_DELIVERY_PARTNERS].values() if p.get("phone") == data.phone]
    if existing:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Phone number already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "available",
        "rating": Decimal("4.5"),  # Default rating
        "total_deliveries": 0,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store[_DELIVERY_PARTNERS][record_id] = record
    return record

def get_delivery_partners(store: dict[str, Any], status: str = None, city: str = None,
                         page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DELIVERY_PARTNERS].values())
    
    # Filter by active partners only
    items = [i for i in items if i.get("is_active", True)]
    
    # Compute current status for each partner
    for item in items:
        item["status"] = _compute_delivery_partner_status(store, item["id"])
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if city:
        items = [i for i in items if i.get("city", "").lower() == city.lower()]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_delivery_partner(store: dict[str, Any], partner_id: str) -> Optional[dict]:
    partner = store[_DELIVERY_PARTNERS].get(partner_id)
    if partner and partner.get("is_active", True):
        partner["status"] = _compute_delivery_partner_status(store, partner_id)
        return partner
    return None

def update_delivery_partner(store: dict[str, Any], partner_id: str, data: DeliveryPartnerRequest) -> Optional[dict]:
    record = store[_DELIVERY_PARTNERS].get(partner_id)
    if not record or not record.get("is_active", True):
        return None
    
    # Check for unique phone if changing
    if data.phone != record.get("phone"):
        existing = [p for p in store[_DELIVERY_PARTNERS].values() 
                   if p.get("phone") == data.phone and p["id"] != partner_id]
        if existing:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Phone number already exists")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["status"] = _compute_delivery_partner_status(store, partner_id)
    return record

def _compute_delivery_partner_status(store: dict[str, Any], partner_id: str) -> str:
    """Compute the current status of a delivery partner based on active orders."""
    partner = store[_DELIVERY_PARTNERS].get(partner_id)
    if not partner or not partner.get("is_active", True):
        return "offline"
    
    # Check for active orders
    active_orders = [o for o in store[_ORDERS].values() 
                    if o.get("delivery_partner_id") == partner_id and 
                    o.get("status") in ["confirmed", "preparing", "out_for_delivery"]]
    
    return "busy" if active_orders else "available"

def _update_delivery_partner_stats(store: dict[str, Any], partner_id: str):
    """Update computed fields for delivery partner."""
    delivered_orders = [o for o in store[_ORDERS].values() 
                       if o.get("delivery_partner_id") == partner_id and o.get("status") == "delivered"]
    
    partner = store[_DELIVERY_PARTNERS].get(partner_id)
    if partner:
        partner["total_deliveries"] = len(delivered_orders)
        # Simple rating calculation
        partner["rating"] = Decimal("4.6") if len(delivered_orders) > 0 else Decimal("4.5")

# Analytics function
def get_analytics_dashboard(store: dict[str, Any], city: str = None,
                           date_from: date = None, date_to: date = None) -> dict:
    orders = list(store[_ORDERS].values())
    restaurants = list(store[_RESTAURANTS].values())
    partners = list(store[_DELIVERY_PARTNERS].values())
    
    # Filter orders by date range
    if date_from:
        orders = [o for o in orders if o.get("created_at") and o["created_at"].date() >= date_from]
    if date_to:
        orders = [o for o in orders if o.get("created_at") and o["created_at"].date() <= date_to]
    
    # Filter by city if specified
    if city:
        city_restaurants = [r["id"] for r in restaurants if r.get("city", "").lower() == city.lower()]
        orders = [o for o in orders if o.get("restaurant_id") in city_restaurants]
        restaurants = [r for r in restaurants if r.get("city", "").lower() == city.lower()]
        partners = [p for p in partners if p.get("city", "").lower() == city.lower()]
    
    # Calculate metrics
    total_orders = len(orders)
    total_revenue = sum(float(o.get("total_amount", 0)) for o in orders)
    active_restaurants = len([r for r in restaurants if r.get("is_active", True)])
    active_delivery_partners = len([p for p in partners if p.get("is_active", True)])
    
    # Calculate average delivery time (placeholder logic)
    delivered_orders = [o for o in orders if o.get("status") == "delivered"]
    average_delivery_time = 35.5 if delivered_orders else 0.0
    
    # Calculate completion rate
    completed_orders = len([o for o in orders if o.get("status") in ["delivered"]])
    order_completion_rate = (completed_orders / total_orders * 100) if total_orders > 0 else 0.0
    
    # Top cuisines
    cuisine_counts = {}
    for order in orders:
        restaurant_id = order.get("restaurant_id")
        restaurant = store[_RESTAURANTS].get(restaurant_id)
        if restaurant:
            cuisine = restaurant.get("cuisine_type", "unknown")
            cuisine_counts[cuisine] = cuisine_counts.get(cuisine, 0) + 1
    
    top_cuisines = [
        TopCuisineItem(cuisine=cuisine, order_count=count)
        for cuisine, count in sorted(cuisine_counts.items(), key=lambda x: x[1], reverse=True)[:5]
    ]
    
    return {
        "total_orders": total_orders,
        "total_revenue": Decimal(str(total_revenue)),
        "active_restaurants": active_restaurants,
        "active_delivery_partners": active_delivery_partners,
        "average_delivery_time": Decimal(str(average_delivery_time)),
        "order_completion_rate": Decimal(str(order_completion_rate)),
        "top_cuisines": top_cuisines
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed restaurants
    if not store[_RESTAURANTS]:
        restaurants_data = [
            {
                "name": "Spice Garden", "address": "123 MG Road", "city": "Bangalore",
                "cuisine_type": "north_indian", "phone": "9876543210", "owner_name": "Raj Kumar",
                "description": "Authentic North Indian cuisine with rich flavors", 
                "opening_hours": "11:00 AM - 11:00 PM", "delivery_fee": 25.0,
                "min_order_amount": 150.0, "estimated_delivery_time": 35
            },
            {
                "name": "Dragon Wok", "address": "45 Brigade Road", "city": "Bangalore", 
                "cuisine_type": "chinese", "phone": "9876543211", "owner_name": "Chen Wei",
                "description": "Fresh Chinese food with authentic taste",
                "opening_hours": "12:00 PM - 10:30 PM", "delivery_fee": 30.0,
                "min_order_amount": 200.0, "estimated_delivery_time": 40
            },
            {
                "name": "South Delights", "address": "78 Koramangala", "city": "Bangalore",
                "cuisine_type": "south_indian", "phone": "9876543212", "owner_name": "Ramesh Rao", 
                "description": "Traditional South Indian breakfast and meals",
                "opening_hours": "6:00 AM - 10:00 PM", "delivery_fee": 20.0,
                "min_order_amount": 100.0, "estimated_delivery_time": 25
            },
            {
                "name": "Pizza Corner", "address": "12 Commercial Street", "city": "Mumbai",
                "cuisine_type": "italian", "phone": "9876543213", "owner_name": "Maria Giuseppe",
                "description": "Wood-fired pizzas and Italian specialties", 
                "opening_hours": "1:00 PM - 11:00 PM", "delivery_fee": 35.0,
                "min_order_amount": 250.0, "estimated_delivery_time": 45
            },
            {
                "name": "Street Food Junction", "address": "56 FC Road", "city": "Pune",
                "cuisine_type": "street_food", "phone": "9876543214", "owner_name": "Amit Patil",
                "description": "Popular street food from across India",
                "opening_hours": "5:00 PM - 12:00 AM", "delivery_fee": 15.0,
                "min_order_amount": 80.0, "estimated_delivery_time": 30
            }
        ]
        
        for data in restaurants_data:
            create_restaurant(store, RestaurantRequest(**data))
    
    # Seed delivery partners
    if not store[_DELIVERY_PARTNERS]:
        partners_data = [
            {
                "name": "Ravi Kumar", "phone": "9988776655", "vehicle_type": "bike",
                "vehicle_number": "KA01AB1234", "city": "Bangalore",
                "current_latitude": 12.9716, "current_longitude": 77.5946
            },
            {
                "name": "Amit Shah", "phone": "9988776656", "vehicle_type": "scooter", 
                "vehicle_number": "MH02CD5678", "city": "Mumbai",
                "current_latitude": 19.0760, "current_longitude": 72.8777
            },
            {
                "name": "Suresh Patil", "phone": "9988776657", "vehicle_type": "bike",
                "vehicle_number": "MH14EF9012", "city": "Pune", 
                "current_latitude": 18.5204, "current_longitude": 73.8567
            },
            {
                "name": "Mohammed Ali", "phone": "9988776658", "vehicle_type": "cycle",
                "vehicle_number": "", "city": "Bangalore",
                "current_latitude": 12.9352, "current_longitude": 77.6245
            }
        ]
        
        for data in partners_data:
            create_delivery_partner(store, DeliveryPartnerRequest(**data))