import uuid
from datetime import datetime, timedelta
from decimal import Decimal
from typing import Any, Optional, Dict
from fastapi import HTTPException
from src.schemas import (
    CreateOrderRequest, UpdateOrderRequest, OrderItemResponse,
    CreateProductRequest, UpdateProductRequest
)
from src.database import get_store

# Collection names
ORDERS_COLLECTION = "orders"
ORDER_ITEMS_COLLECTION = "order_items"
PRODUCTS_COLLECTION = "products"
ORDER_EVENTS_COLLECTION = "order_events"
NOTIFICATIONS_COLLECTION = "notifications"

def _next_order_number(store: dict[str, Any]) -> str:
    """Generate next order number as ORD-{sequential}"""
    count = len(store[ORDERS_COLLECTION])
    return f"ORD-{count + 1:03d}"

def _next_product_sku(store: dict[str, Any]) -> str:
    """Generate next product SKU as PRD-{sequential}"""
    count = len(store[PRODUCTS_COLLECTION])
    return f"PRD-{count + 1:03d}"

def create_order_event(store: dict[str, Any], order_id: str, event_type: str, status: str = "SUCCESS", details: Optional[Dict] = None) -> dict:
    """Create an order event"""
    event_id = str(uuid.uuid4())
    now = datetime.utcnow()
    event = {
        "id": event_id,
        "order_id": order_id,
        "event_type": event_type,
        "status": status,
        "details": details or {},
        "created_at": now
    }
    store[ORDER_EVENTS_COLLECTION][event_id] = event
    return event

def create_notification(store: dict[str, Any], order_id: str, notification_type: str, recipient: str, subject: str, message: str = None) -> dict:
    """Create a notification"""
    notification_id = str(uuid.uuid4())
    now = datetime.utcnow()
    notification = {
        "id": notification_id,
        "order_id": order_id,
        "type": notification_type,
        "recipient": recipient,
        "subject": subject,
        "message": message or "",
        "status": "SENT",
        "sent_at": now,
        "delivered_at": None,
        "error_message": None,
        "created_at": now,
        "updated_at": now
    }
    store[NOTIFICATIONS_COLLECTION][notification_id] = notification
    return notification

# Order functions
def create_order(store: dict[str, Any], data: CreateOrderRequest) -> dict:
    """Create a new order and initiate orchestration"""
    order_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Validate products exist and calculate total
    order_items = []
    total_amount = Decimal('0')
    
    for item_data in data.items:
        product = store[PRODUCTS_COLLECTION].get(item_data.product_id)
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item_data.product_id} not found")
        
        # Create order item
        item_id = str(uuid.uuid4())
        unit_price = Decimal(str(product["price"]))
        total_price = unit_price * item_data.quantity
        
        order_item = {
            "id": item_id,
            "order_id": order_id,
            "product_id": item_data.product_id,
            "quantity": item_data.quantity,
            "unit_price": unit_price,
            "total_price": total_price,
            "created_at": now,
            "updated_at": now
        }
        
        store[ORDER_ITEMS_COLLECTION][item_id] = order_item
        order_items.append(order_item)
        total_amount += total_price
    
    # Create order
    order = {
        "id": order_id,
        "order_number": _next_order_number(store),
        "status": "PENDING_PAYMENT",
        "customer_email": data.customer_email,
        "customer_phone": data.customer_phone,
        "shipping_address": data.shipping_address.model_dump(),
        "billing_address": data.billing_address.model_dump() if data.billing_address else None,
        "total_amount": total_amount,
        "payment_id": None,
        "tracking_number": None,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now
    }
    
    store[ORDERS_COLLECTION][order_id] = order
    
    # Create order event
    create_order_event(store, order_id, "ORDER_CREATED", "SUCCESS", {"total_amount": float(total_amount)})
    
    # Create welcome notification
    create_notification(
        store, order_id, "EMAIL", data.customer_email,
        f"Order {order['order_number']} Created",
        f"Your order has been created and is pending payment."
    )
    
    # Populate items for response
    order_items_response = []
    for item in order_items:
        product = store[PRODUCTS_COLLECTION][item["product_id"]]
        order_items_response.append({
            "product_id": item["product_id"],
            "product_name": product["name"],
            "quantity": item["quantity"],
            "unit_price": item["unit_price"],
            "total_price": item["total_price"]
        })
    
    order["items"] = order_items_response
    return order

def get_orders(store: dict[str, Any], status: str = None, customer_email: str = None, 
               created_after: datetime = None, created_before: datetime = None,
               page: int = 1, page_size: int = 20, sort_by: str = "created_at", order: str = "desc") -> dict:
    """Get orders with filtering and pagination"""
    orders = list(store[ORDERS_COLLECTION].values())
    
    # Apply filters
    if status:
        orders = [o for o in orders if o.get("status") == status]
    
    if customer_email:
        orders = [o for o in orders if customer_email.lower() in o.get("customer_email", "").lower()]
    
    if created_after:
        orders = [o for o in orders if o.get("created_at") >= created_after]
    
    if created_before:
        orders = [o for o in orders if o.get("created_at") <= created_before]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        orders.sort(key=lambda o: o.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "total_amount":
        orders.sort(key=lambda o: o.get("total_amount") or 0, reverse=reverse)
    elif sort_by == "status":
        orders.sort(key=lambda o: o.get("status") or "", reverse=reverse)
    
    # Paginate
    total = len(orders)
    start = (page - 1) * page_size
    paginated = orders[start:start + page_size]
    
    # Populate items for each order
    for order in paginated:
        order_items = [item for item in store[ORDER_ITEMS_COLLECTION].values() if item["order_id"] == order["id"]]
        order_items_response = []
        for item in order_items:
            product = store[PRODUCTS_COLLECTION].get(item["product_id"])
            if product:
                order_items_response.append({
                    "product_id": item["product_id"],
                    "product_name": product["name"],
                    "quantity": item["quantity"],
                    "unit_price": item["unit_price"],
                    "total_price": item["total_price"]
                })
        order["items"] = order_items_response
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    """Get order by ID with populated items"""
    order = store[ORDERS_COLLECTION].get(order_id)
    if not order:
        return None
    
    # Get order items
    order_items = [item for item in store[ORDER_ITEMS_COLLECTION].values() if item["order_id"] == order_id]
    order_items_response = []
    for item in order_items:
        product = store[PRODUCTS_COLLECTION].get(item["product_id"])
        if product:
            order_items_response.append({
                "product_id": item["product_id"],
                "product_name": product["name"],
                "quantity": item["quantity"],
                "unit_price": item["unit_price"],
                "total_price": item["total_price"]
            })
    
    order_copy = order.copy()
    order_copy["items"] = order_items_response
    return order_copy

def update_order(store: dict[str, Any], order_id: str, data: UpdateOrderRequest) -> Optional[dict]:
    """Update order status or cancel order"""
    order = store[ORDERS_COLLECTION].get(order_id)
    if not order:
        return None
    
    # Check if order can be updated
    current_status = order.get("status")
    if current_status in ["COMPLETED", "PAYMENT_FAILED", "CANCELLED"]:
        raise HTTPException(status_code=422, detail="Cannot update order in terminal status")
    
    now = datetime.utcnow()
    
    # Update fields
    if data.status == "CANCELLED":
        order["status"] = "CANCELLED"
        create_order_event(store, order_id, "ORDER_CANCELLED", "SUCCESS")
        create_notification(
            store, order_id, "EMAIL", order["customer_email"],
            f"Order {order['order_number']} Cancelled",
            "Your order has been cancelled."
        )
    
    if data.notes is not None:
        order["notes"] = data.notes
    
    order["updated_at"] = now
    
    return get_order(store, order_id)

def get_order_events(store: dict[str, Any], order_id: str) -> list[dict]:
    """Get order event history"""
    events = [event for event in store[ORDER_EVENTS_COLLECTION].values() if event["order_id"] == order_id]
    events.sort(key=lambda e: e["created_at"])
    return events

# Product functions
def create_product(store: dict[str, Any], data: CreateProductRequest) -> dict:
    """Create a new product"""
    product_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    product = {
        "id": product_id,
        "name": data.name,
        "description": data.description,
        "price": data.price,
        "category": data.category,
        "stock_quantity": data.stock_quantity,
        "sku": data.sku if data.sku else _next_product_sku(store),
        "created_at": now,
        "updated_at": now
    }
    
    store[PRODUCTS_COLLECTION][product_id] = product
    return product

def get_products(store: dict[str, Any], category: str = None, in_stock: bool = None,
                page: int = 1, page_size: int = 20) -> dict:
    """Get products with filtering and pagination"""
    products = list(store[PRODUCTS_COLLECTION].values())
    
    # Apply filters
    if category:
        products = [p for p in products if category.lower() in p.get("category", "").lower()]
    
    if in_stock is not None:
        if in_stock:
            products = [p for p in products if p.get("stock_quantity", 0) > 0]
        else:
            products = [p for p in products if p.get("stock_quantity", 0) == 0]
    
    # Sort by name
    products.sort(key=lambda p: p.get("name", ""))
    
    # Paginate
    total = len(products)
    start = (page - 1) * page_size
    paginated = products[start:start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_product(store: dict[str, Any], product_id: str) -> Optional[dict]:
    """Get product by ID"""
    return store[PRODUCTS_COLLECTION].get(product_id)

def update_product(store: dict[str, Any], product_id: str, data: UpdateProductRequest) -> Optional[dict]:
    """Update product details"""
    product = store[PRODUCTS_COLLECTION].get(product_id)
    if not product:
        return None
    
    # Update fields (SKU is immutable)
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "sku" and value is not None:
            product[field] = value
    
    product["updated_at"] = datetime.utcnow()
    return product

def delete_product(store: dict[str, Any], product_id: str) -> bool:
    """Delete product if not referenced in any order"""
    if product_id not in store[PRODUCTS_COLLECTION]:
        return False
    
    # Check if product is referenced in any order items
    for item in store[ORDER_ITEMS_COLLECTION].values():
        if item["product_id"] == product_id:
            raise HTTPException(status_code=422, detail="Cannot delete product referenced in orders")
    
    del store[PRODUCTS_COLLECTION][product_id]
    return True

# Notification functions
def get_notifications(store: dict[str, Any], order_id: str = None, notification_type: str = None,
                     status: str = None, page: int = 1, page_size: int = 20) -> dict:
    """Get notifications with filtering and pagination"""
    notifications = list(store[NOTIFICATIONS_COLLECTION].values())
    
    # Apply filters
    if order_id:
        notifications = [n for n in notifications if n.get("order_id") == order_id]
    
    if notification_type:
        notifications = [n for n in notifications if n.get("type") == notification_type]
    
    if status:
        notifications = [n for n in notifications if n.get("status") == status]
    
    # Sort by created_at desc
    notifications.sort(key=lambda n: n.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(notifications)
    start = (page - 1) * page_size
    paginated = notifications[start:start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_notification(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    """Get notification by ID"""
    return store[NOTIFICATIONS_COLLECTION].get(notification_id)

def seed_data() -> None:
    """Populate the store with sample data only if it is empty"""
    store = get_store()
    
    # Seed products first
    if not store[PRODUCTS_COLLECTION]:
        products_data = [
            {
                "name": "Wireless Bluetooth Headphones",
                "description": "High-quality wireless headphones with noise cancellation",
                "price": Decimal("99.99"),
                "category": "Electronics",
                "stock_quantity": 50
            },
            {
                "name": "Organic Cotton T-Shirt",
                "description": "Comfortable organic cotton t-shirt in various sizes",
                "price": Decimal("24.99"),
                "category": "Clothing",
                "stock_quantity": 100
            },
            {
                "name": "Stainless Steel Water Bottle",
                "description": "Insulated stainless steel water bottle, 32oz",
                "price": Decimal("29.99"),
                "category": "Home & Garden",
                "stock_quantity": 75
            },
            {
                "name": "Yoga Mat Premium",
                "description": "Non-slip premium yoga mat with carrying strap",
                "price": Decimal("49.99"),
                "category": "Sports & Fitness",
                "stock_quantity": 30
            },
            {
                "name": "Coffee Beans - Medium Roast",
                "description": "Premium arabica coffee beans, medium roast, 1lb bag",
                "price": Decimal("19.99"),
                "category": "Food & Beverage",
                "stock_quantity": 200
            }
        ]
        
        for product_data in products_data:
            from src.schemas import CreateProductRequest
            create_product(store, CreateProductRequest(**product_data))
    
    # Seed some orders
    if not store[ORDERS_COLLECTION]:
        from src.schemas import CreateOrderRequest, Address, OrderItem
        
        # Get first two products for orders
        products = list(store[PRODUCTS_COLLECTION].values())
        if len(products) >= 2:
            orders_data = [
                {
                    "customer_email": "john.doe@example.com",
                    "customer_phone": "+1-555-0123",
                    "shipping_address": {
                        "street": "123 Main Street",
                        "city": "San Francisco",
                        "state": "CA",
                        "postal_code": "94105",
                        "country": "USA"
                    },
                    "items": [
                        {"product_id": products[0]["id"], "quantity": 1},
                        {"product_id": products[1]["id"], "quantity": 2}
                    ],
                    "notes": "Please deliver after 5 PM"
                },
                {
                    "customer_email": "jane.smith@example.com",
                    "customer_phone": "+1-555-0456",
                    "shipping_address": {
                        "street": "456 Oak Avenue",
                        "city": "New York",
                        "state": "NY",
                        "postal_code": "10001",
                        "country": "USA"
                    },
                    "items": [
                        {"product_id": products[2]["id"], "quantity": 1}
                    ]
                },
                {
                    "customer_email": "mike.johnson@example.com",
                    "customer_phone": "+1-555-0789",
                    "shipping_address": {
                        "street": "789 Pine Road",
                        "city": "Los Angeles",
                        "state": "CA",
                        "postal_code": "90210",
                        "country": "USA"
                    },
                    "items": [
                        {"product_id": products[3]["id"], "quantity": 1},
                        {"product_id": products[4]["id"], "quantity": 3}
                    ],
                    "notes": "Birthday gift - please wrap nicely"
                }
            ]
            
            for order_data in orders_data:
                address = Address(**order_data["shipping_address"])
                items = [OrderItem(**item) for item in order_data["items"]]
                order_request = CreateOrderRequest(
                    customer_email=order_data["customer_email"],
                    customer_phone=order_data["customer_phone"],
                    shipping_address=address,
                    items=items,
                    notes=order_data.get("notes")
                )
                create_order(store, order_request)