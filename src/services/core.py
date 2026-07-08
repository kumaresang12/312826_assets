import uuid
import json
from datetime import datetime, timedelta, date
from decimal import Decimal
from typing import Any, Optional
from math import ceil

from src.database import get_store
from src.schemas import (
    RestaurantRequest, OfferRequest, OrderRequest, OrderUpdateRequest, RedeemPointsRequest
)

# Collections
RESTAURANTS_COLLECTION = "restaurants"
OFFERS_COLLECTION = "offers"
ORDERS_COLLECTION = "orders"
LOYALTY_TRANSACTIONS_COLLECTION = "loyalty_transactions"

# Restaurant CRUD
def create_restaurant(store: dict[str, Any], data: RestaurantRequest) -> dict:
    # Check email uniqueness
    for restaurant in store[RESTAURANTS_COLLECTION].values():
        if restaurant.get("email") == data.email and restaurant.get("is_active", True):
            raise ValueError("Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "rating": Decimal("0.0"),
        "review_count": 0,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store[RESTAURANTS_COLLECTION][record_id] = record
    return record

def get_restaurants(
    store: dict[str, Any], 
    search: Optional[str] = None,
    cuisine: Optional[str] = None,
    price_range: Optional[str] = None,
    neighborhood: Optional[str] = None,
    rating_min: Optional[float] = None,
    delivery_available: Optional[bool] = None,
    sort_by: str = "rating",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [r for r in store[RESTAURANTS_COLLECTION].values() if r.get("is_active", True)]
    
    # Apply filters
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() 
                or search_lower in str(i.get("description", "")).lower()]
    
    if cuisine:
        items = [i for i in items if i.get("cuisine_type") == cuisine]
    
    if price_range:
        items = [i for i in items if i.get("price_range") == price_range]
    
    if neighborhood:
        items = [i for i in items if i.get("neighborhood") == neighborhood]
    
    if rating_min is not None:
        items = [i for i in items if float(i.get("rating", 0)) >= rating_min]
    
    if delivery_available is not None:
        items = [i for i in items if i.get("delivery_available") == delivery_available]
    
    # Sort
    reverse = (order == "desc")
    sort_key = sort_by
    if sort_by == "distance":
        sort_key = "name"  # Mock distance with name for demo
    elif sort_by == "delivery_time":
        sort_key = "average_delivery_time"
    elif sort_by == "price":
        sort_key = "price_range"
    
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": ceil(total / page_size) if total > 0 else 0
    }

def get_restaurant(store: dict[str, Any], restaurant_id: str) -> Optional[dict]:
    restaurant = store[RESTAURANTS_COLLECTION].get(restaurant_id)
    if restaurant and restaurant.get("is_active", True):
        return restaurant
    return None

def update_restaurant(store: dict[str, Any], restaurant_id: str, data: RestaurantRequest) -> Optional[dict]:
    restaurant = store[RESTAURANTS_COLLECTION].get(restaurant_id)
    if not restaurant or not restaurant.get("is_active", True):
        return None
    
    # Check email uniqueness
    for rid, r in store[RESTAURANTS_COLLECTION].items():
        if rid != restaurant_id and r.get("email") == data.email and r.get("is_active", True):
            raise ValueError("Email already exists")
    
    for field, value in data.model_dump().items():
        restaurant[field] = value
    restaurant["updated_at"] = datetime.utcnow()
    return restaurant

def delete_restaurant(store: dict[str, Any], restaurant_id: str) -> bool:
    restaurant = store[RESTAURANTS_COLLECTION].get(restaurant_id)
    if not restaurant or not restaurant.get("is_active", True):
        return False
    
    # Soft delete
    restaurant["is_active"] = False
    restaurant["updated_at"] = datetime.utcnow()
    
    # Deactivate related offers
    for offer in store[OFFERS_COLLECTION].values():
        if offer.get("restaurant_id") == restaurant_id:
            offer["valid_until"] = datetime.utcnow()  # Make inactive
    
    return True

# Offer CRUD
def create_offer(store: dict[str, Any], data: OfferRequest) -> dict:
    # Validate restaurant exists
    restaurant = get_restaurant(store, data.restaurant_id)
    if not restaurant:
        raise ValueError("Restaurant not found")
    
    if data.valid_until <= data.valid_from:
        raise ValueError("valid_until must be after valid_from")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    is_active = data.valid_from <= now <= data.valid_until
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "restaurant_name": restaurant["name"],
        "usage_count": 0,
        "is_active": is_active,
        "created_at": now,
        "updated_at": now,
    }
    store[OFFERS_COLLECTION][record_id] = record
    return record

def get_offers(
    store: dict[str, Any],
    restaurant_id: Optional[str] = None,
    offer_type: Optional[str] = None,
    active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[OFFERS_COLLECTION].values())
    
    # Apply filters
    if restaurant_id:
        items = [i for i in items if i.get("restaurant_id") == restaurant_id]
    
    if offer_type:
        items = [i for i in items if i.get("offer_type") == offer_type]
    
    if active is not None:
        now = datetime.utcnow()
        items = [i for i in items 
                if (i.get("valid_from", now) <= now <= i.get("valid_until", now)) == active]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Update is_active field for each item
    now = datetime.utcnow()
    for item in items:
        item["is_active"] = item.get("valid_from", now) <= now <= item.get("valid_until", now)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": ceil(total / page_size) if total > 0 else 0
    }

def get_offer(store: dict[str, Any], offer_id: str) -> Optional[dict]:
    offer = store[OFFERS_COLLECTION].get(offer_id)
    if offer:
        now = datetime.utcnow()
        offer["is_active"] = offer.get("valid_from", now) <= now <= offer.get("valid_until", now)
        return offer
    return None

def update_offer(store: dict[str, Any], offer_id: str, data: OfferRequest) -> Optional[dict]:
    offer = store[OFFERS_COLLECTION].get(offer_id)
    if not offer:
        return None
    
    # Validate restaurant exists if restaurant_id is being changed
    if data.restaurant_id != offer.get("restaurant_id"):
        restaurant = get_restaurant(store, data.restaurant_id)
        if not restaurant:
            raise ValueError("Restaurant not found")
        offer["restaurant_name"] = restaurant["name"]
    
    if data.valid_until <= data.valid_from:
        raise ValueError("valid_until must be after valid_from")
    
    for field, value in data.model_dump().items():
        offer[field] = value
    
    now = datetime.utcnow()
    offer["is_active"] = data.valid_from <= now <= data.valid_until
    offer["updated_at"] = now
    return offer

def delete_offer(store: dict[str, Any], offer_id: str) -> bool:
    if offer_id not in store[OFFERS_COLLECTION]:
        return False
    del store[OFFERS_COLLECTION][offer_id]
    return True

# Order CRUD
def _next_order_number(store: dict[str, Any]) -> str:
    count = len(store[ORDERS_COLLECTION])
    return f"ORD-{count + 1:03d}"

def _calculate_order_amounts(store: dict[str, Any], data: OrderRequest) -> dict:
    restaurant = get_restaurant(store, data.restaurant_id)
    if not restaurant:
        raise ValueError("Restaurant not found")
    
    # Parse items JSON to calculate subtotal
    try:
        items_data = json.loads(data.items)
        subtotal = sum(item.get("price", 0) * item.get("quantity", 0) for item in items_data)
        subtotal = Decimal(str(subtotal))
    except (json.JSONDecodeError, KeyError, TypeError):
        subtotal = Decimal("0.00")
    
    # Calculate fees
    delivery_fee = Decimal("0.00")
    if data.delivery_type == "delivery":
        delivery_fee = restaurant.get("delivery_fee") or Decimal("0.00")
    
    tax_amount = subtotal * Decimal("0.18")  # 18% tax
    
    # Calculate discount
    discount_amount = Decimal("0.00")
    if data.offer_id:
        offer = get_offer(store, data.offer_id)
        if offer and offer.get("is_active"):
            if offer["offer_type"] == "percentage":
                discount_amount = subtotal * (offer.get("discount_value", 0) / 100)
                if offer.get("maximum_discount"):
                    discount_amount = min(discount_amount, Decimal(str(offer["maximum_discount"])))
            elif offer["offer_type"] == "fixed_amount":
                discount_amount = Decimal(str(offer.get("discount_value", 0)))
            elif offer["offer_type"] == "free_delivery":
                discount_amount = delivery_fee
    
    # Apply loyalty points discount
    points_discount = Decimal(str(data.loyalty_points_used * 0.01))  # 1 point = $0.01
    discount_amount += points_discount
    
    total_amount = subtotal + delivery_fee + tax_amount - discount_amount
    if total_amount < 0:
        total_amount = Decimal("0.00")
    
    loyalty_points_earned = int(total_amount / 10)  # 1 point per $10
    
    return {
        "subtotal": subtotal,
        "delivery_fee": delivery_fee,
        "tax_amount": tax_amount,
        "discount_amount": discount_amount,
        "total_amount": total_amount,
        "loyalty_points_earned": loyalty_points_earned
    }

def create_order(store: dict[str, Any], data: OrderRequest) -> dict:
    restaurant = get_restaurant(store, data.restaurant_id)
    if not restaurant:
        raise ValueError("Restaurant not found")
    
    # Validate offer if provided
    if data.offer_id:
        offer = get_offer(store, data.offer_id)
        if not offer or not offer.get("is_active"):
            raise ValueError("Offer not found or inactive")
    
    # Validate loyalty points balance
    if data.loyalty_points_used > 0:
        balance = get_loyalty_balance(store, data.customer_email)
        if balance < data.loyalty_points_used:
            raise ValueError("Insufficient loyalty points")
    
    amounts = _calculate_order_amounts(store, data)
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "order_number": _next_order_number(store),
        **data.model_dump(),
        "restaurant_name": restaurant["name"],
        "status": "pending",
        **amounts,
        "created_at": now,
        "updated_at": now,
    }
    store[ORDERS_COLLECTION][record_id] = record
    
    # Create loyalty transaction for points earned
    if amounts["loyalty_points_earned"] > 0:
        create_loyalty_transaction(
            store, data.customer_email, "earned", amounts["loyalty_points_earned"],
            record_id, f"Points earned from order {record['order_number']}"
        )
    
    # Create loyalty transaction for points redeemed
    if data.loyalty_points_used > 0:
        create_loyalty_transaction(
            store, data.customer_email, "redeemed", -data.loyalty_points_used,
            record_id, f"Points redeemed for order {record['order_number']}"
        )
    
    return record

def get_orders(
    store: dict[str, Any],
    restaurant_id: Optional[str] = None,
    status: Optional[str] = None,
    delivery_type: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[ORDERS_COLLECTION].values())
    
    # Apply filters
    if restaurant_id:
        items = [i for i in items if i.get("restaurant_id") == restaurant_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if delivery_type:
        items = [i for i in items if i.get("delivery_type") == delivery_type]
    
    if date_from:
        items = [i for i in items if i.get("created_at", datetime.min).date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("created_at", datetime.max).date() <= date_to]
    
    # Sort
    reverse = (order == "desc")
    sort_key = sort_by
    if sort_by == "delivery_time":
        sort_key = "estimated_delivery_time"
    
    items.sort(key=lambda i: i.get(sort_key) or datetime.min if "time" in sort_key else i.get(sort_key) or 0, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": ceil(total / page_size) if total > 0 else 0
    }

def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    return store[ORDERS_COLLECTION].get(order_id)

def update_order(store: dict[str, Any], order_id: str, data: OrderUpdateRequest) -> Optional[dict]:
    order = store[ORDERS_COLLECTION].get(order_id)
    if not order:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        order[field] = value
    order["updated_at"] = datetime.utcnow()
    return order

# Loyalty system
def create_loyalty_transaction(
    store: dict[str, Any],
    customer_email: str,
    transaction_type: str,
    points: int,
    order_id: Optional[str] = None,
    description: Optional[str] = None
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "customer_email": customer_email,
        "transaction_type": transaction_type,
        "points": points,
        "order_id": order_id,
        "description": description,
        "created_at": now,
    }
    store[LOYALTY_TRANSACTIONS_COLLECTION][record_id] = record
    return record

def get_loyalty_balance(store: dict[str, Any], customer_email: str) -> int:
    transactions = [t for t in store[LOYALTY_TRANSACTIONS_COLLECTION].values() 
                   if t.get("customer_email") == customer_email]
    return sum(t.get("points", 0) for t in transactions)

def get_loyalty_tier(balance: int) -> str:
    if balance >= 5000:
        return "platinum"
    elif balance >= 2500:
        return "gold"
    elif balance >= 1000:
        return "silver"
    else:
        return "bronze"

def get_loyalty_points(
    store: dict[str, Any], 
    customer_email: Optional[str] = None, 
    page: int = 1, 
    page_size: int = 20
) -> dict:
    if not customer_email:
        # Return empty response if no customer email provided
        return {
            "balance": 0,
            "tier": "bronze",
            "transactions": {
                "items": [],
                "total": 0,
                "page": page,
                "page_size": page_size,
                "total_pages": 0
            }
        }
    
    # Get transactions for customer
    transactions = [t for t in store[LOYALTY_TRANSACTIONS_COLLECTION].values() 
                   if t.get("customer_email") == customer_email]
    
    # Calculate balance
    balance = sum(t.get("points", 0) for t in transactions)
    tier = get_loyalty_tier(balance)
    
    # Sort transactions by created_at desc
    transactions.sort(key=lambda t: t.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(transactions)
    start = (page - 1) * page_size
    paginated = transactions[start:start + page_size]
    
    return {
        "balance": max(0, balance),
        "tier": tier,
        "transactions": {
            "items": paginated,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": ceil(total / page_size) if total > 0 else 0
        }
    }

def redeem_loyalty_points(store: dict[str, Any], data: RedeemPointsRequest) -> dict:
    # Validate sufficient balance
    balance = get_loyalty_balance(store, data.customer_email)
    if balance < data.points_to_redeem:
        raise ValueError("Insufficient loyalty points")
    
    # Validate order exists
    order = get_order(store, data.order_id)
    if not order:
        raise ValueError("Order not found")
    
    # Create redemption transaction
    return create_loyalty_transaction(
        store, data.customer_email, "redeemed", -data.points_to_redeem,
        data.order_id, f"Points redeemed for order {order.get('order_number', data.order_id)}"
    )

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[RESTAURANTS_COLLECTION]:
        return  # Already seeded
    
    # Create sample restaurants
    restaurants = [
        {
            "name": "Spice Palace",
            "description": "Authentic Indian cuisine with traditional spices and flavors",
            "cuisine_type": "indian",
            "address": "123 Main St, Downtown",
            "neighborhood": "Downtown",
            "phone": "555-0101",
            "email": "info@spicepalace.com",
            "website": "https://spicepalace.com",
            "price_range": "$$",
            "delivery_available": True,
            "pickup_available": True,
            "delivery_fee": Decimal("3.99"),
            "minimum_order": Decimal("25.00"),
            "average_delivery_time": 35,
            "commission_rate": Decimal("0.20")
        },
        {
            "name": "Golden Dragon",
            "description": "Fresh Chinese dishes made to order",
            "cuisine_type": "chinese",
            "address": "456 Oak Ave, Midtown", 
            "neighborhood": "Midtown",
            "phone": "555-0102",
            "email": "orders@goldendragon.com",
            "price_range": "$",
            "delivery_available": True,
            "pickup_available": True,
            "delivery_fee": Decimal("2.99"),
            "minimum_order": Decimal("20.00"),
            "average_delivery_time": 25,
            "commission_rate": Decimal("0.18")
        },
        {
            "name": "Mama Rosa's",
            "description": "Family-owned Italian restaurant serving homemade pasta",
            "cuisine_type": "italian",
            "address": "789 Pine St, Little Italy",
            "neighborhood": "Little Italy",
            "phone": "555-0103",
            "email": "hello@mamarosas.com",
            "website": "https://mamarosas.com",
            "price_range": "$$$",
            "delivery_available": True,
            "pickup_available": True,
            "delivery_fee": Decimal("4.99"),
            "minimum_order": Decimal("30.00"),
            "average_delivery_time": 45,
            "commission_rate": Decimal("0.22")
        },
        {
            "name": "Taco Fiesta",
            "description": "Fresh Mexican street food and authentic tacos",
            "cuisine_type": "mexican",
            "address": "321 Elm St, Southside",
            "neighborhood": "Southside",
            "phone": "555-0104", 
            "email": "info@tacofiesta.com",
            "price_range": "$",
            "delivery_available": True,
            "pickup_available": True,
            "delivery_fee": Decimal("2.49"),
            "minimum_order": Decimal("15.00"),
            "average_delivery_time": 20,
            "commission_rate": Decimal("0.19")
        }
    ]
    
    restaurant_ids = []
    for restaurant_data in restaurants:
        restaurant = create_restaurant(store, RestaurantRequest(**restaurant_data))
        restaurant_ids.append(restaurant["id"])
    
    # Create sample offers
    now = datetime.utcnow()
    offers = [
        {
            "restaurant_id": restaurant_ids[0],
            "title": "20% Off First Order",
            "description": "New customer discount",
            "offer_type": "percentage",
            "discount_value": Decimal("20.0"),
            "minimum_order_value": Decimal("25.00"),
            "maximum_discount": Decimal("10.00"),
            "valid_from": now - timedelta(days=1),
            "valid_until": now + timedelta(days=30),
            "usage_limit": 100,
            "terms_conditions": "Valid for new customers only"
        },
        {
            "restaurant_id": restaurant_ids[1], 
            "title": "Free Delivery",
            "description": "Free delivery on orders over $30",
            "offer_type": "free_delivery",
            "minimum_order_value": Decimal("30.00"),
            "valid_from": now,
            "valid_until": now + timedelta(days=14),
            "terms_conditions": "Limited time offer"
        },
        {
            "restaurant_id": restaurant_ids[2],
            "title": "$5 Off Large Orders", 
            "description": "Save $5 on orders over $50",
            "offer_type": "fixed_amount",
            "discount_value": Decimal("5.00"),
            "minimum_order_value": Decimal("50.00"),
            "valid_from": now,
            "valid_until": now + timedelta(days=7),
            "usage_limit": 50
        }
    ]
    
    for offer_data in offers:
        create_offer(store, OfferRequest(**offer_data))
    
    # Create sample orders
    orders = [
        {
            "restaurant_id": restaurant_ids[0],
            "customer_email": "john.doe@email.com",
            "customer_name": "John Doe",
            "customer_phone": "555-1001",
            "delivery_type": "delivery",
            "delivery_address": "100 First St, Apt 2B",
            "items": json.dumps([
                {"name": "Chicken Tikka Masala", "price": 16.99, "quantity": 1},
                {"name": "Basmati Rice", "price": 3.99, "quantity": 2}
            ]),
            "loyalty_points_used": 0
        },
        {
            "restaurant_id": restaurant_ids[1],
            "customer_email": "jane.smith@email.com", 
            "customer_name": "Jane Smith",
            "customer_phone": "555-1002",
            "delivery_type": "pickup",
            "items": json.dumps([
                {"name": "Sweet & Sour Pork", "price": 13.50, "quantity": 1},
                {"name": "Fried Rice", "price": 8.99, "quantity": 1}
            ]),
            "loyalty_points_used": 0
        },
        {
            "restaurant_id": restaurant_ids[3],
            "customer_email": "mike.johnson@email.com",
            "customer_name": "Mike Johnson", 
            "customer_phone": "555-1003",
            "delivery_type": "delivery",
            "delivery_address": "200 Second Ave, Unit 5",
            "special_instructions": "Ring doorbell twice",
            "items": json.dumps([
                {"name": "Carnitas Tacos", "price": 12.99, "quantity": 3},
                {"name": "Guacamole", "price": 4.99, "quantity": 1}
            ]),
            "loyalty_points_used": 0
        }
    ]
    
    for order_data in orders:
        create_order(store, OrderRequest(**order_data))