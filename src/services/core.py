import uuid
from datetime import datetime
from typing import Any, Optional, Dict
from fastapi import HTTPException

from src.schemas import (
    ProductCreate, ProductUpdate, SellerCreate, SellerUpdate,
    OrderCreate, OrderUpdateRequest, StoreCreate, StoreUpdate
)
from src.database import get_store


# Collection keys
_PRODUCTS = "products"
_SELLERS = "sellers"
_ORDERS = "orders"
_ORDER_ITEMS = "order_items"
_STORES = "stores"


def _next_order_number(store: dict[str, Any]) -> str:
    """Generate next order number as ORD-NNNNNN."""
    count = len(store[_ORDERS])
    return f"ORD-{count + 1:06d}"


def _next_store_code(store: dict[str, Any]) -> str:
    """Generate next store code as ST-NNNNN."""
    count = len(store[_STORES])
    return f"ST-{count + 1:05d}"


def _calculate_order_total(items: list[dict]) -> float:
    """Calculate total amount from order items."""
    return sum(item["quantity"] * item["unit_price"] for item in items)


def _validate_seller_exists(store: dict[str, Any], seller_id: str) -> None:
    """Validate that seller exists."""
    if seller_id not in store[_SELLERS]:
        raise HTTPException(status_code=404, detail="Seller not found")


def _validate_store_exists(store: dict[str, Any], store_id: str) -> None:
    """Validate that store exists."""
    if store_id not in store[_STORES]:
        raise HTTPException(status_code=404, detail="Store not found")


def _validate_products_exist(store: dict[str, Any], product_ids: list[str]) -> None:
    """Validate that all products exist."""
    for product_id in product_ids:
        if product_id not in store[_PRODUCTS]:
            raise HTTPException(status_code=404, detail=f"Product {product_id} not found")


def _validate_unique_email(store: dict[str, Any], email: str, exclude_id: str = None) -> None:
    """Validate email uniqueness among sellers."""
    for seller_id, seller in store[_SELLERS].items():
        if seller_id != exclude_id and seller["contact_email"] == email:
            raise HTTPException(status_code=422, detail="Email already in use")


def _validate_unique_sku(store: dict[str, Any], sku: str, exclude_id: str = None) -> None:
    """Validate SKU uniqueness among active products."""
    if not sku:
        return
    for product_id, product in store[_PRODUCTS].items():
        if (product_id != exclude_id and 
            product.get("sku") == sku and 
            product.get("status") == "active"):
            raise HTTPException(status_code=422, detail="SKU already in use")


# Product operations
def create_product(store: dict[str, Any], data: ProductCreate) -> dict:
    """Create a new product."""
    _validate_seller_exists(store, data.seller_id)
    
    # Generate SKU if not provided
    product_data = data.model_dump()
    if not product_data.get("sku"):
        product_data["sku"] = f"PRD-{len(store[_PRODUCTS]) + 1:06d}"
    
    _validate_unique_sku(store, product_data["sku"])
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **product_data,
        "created_at": now,
        "updated_at": now,
    }
    store[_PRODUCTS][record_id] = record
    return record


def get_products(store: dict[str, Any], search: str = None, filters: dict = None,
                sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    """Get paginated list of products with filtering."""
    items = list(store[_PRODUCTS].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if search_lower in str(i.get("name", "")).lower() or
               search_lower in str(i.get("description", "")).lower()
        ]
    
    # Filters
    if filters:
        if filters.get("category"):
            items = [i for i in items if i.get("category") == filters["category"]]
        if filters.get("status"):
            items = [i for i in items if i.get("status") == filters["status"]]
        if filters.get("seller_id"):
            items = [i for i in items if i.get("seller_id") == filters["seller_id"]]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "products": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


def get_product(store: dict[str, Any], product_id: str) -> Optional[dict]:
    """Get a single product by ID."""
    return store[_PRODUCTS].get(product_id)


def update_product(store: dict[str, Any], product_id: str, data: ProductUpdate) -> Optional[dict]:
    """Update a product."""
    record = store[_PRODUCTS].get(product_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate seller if being changed
    if "seller_id" in update_data:
        _validate_seller_exists(store, update_data["seller_id"])
    
    # Validate SKU uniqueness if being changed
    if "sku" in update_data:
        _validate_unique_sku(store, update_data["sku"], exclude_id=product_id)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_product(store: dict[str, Any], product_id: str) -> bool:
    """Delete a product."""
    if product_id not in store[_PRODUCTS]:
        return False
    del store[_PRODUCTS][product_id]
    return True


# Seller operations
def create_seller(store: dict[str, Any], data: SellerCreate) -> dict:
    """Create a new seller."""
    _validate_unique_email(store, data.contact_email)
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "verification_status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    store[_SELLERS][record_id] = record
    return record


def get_sellers(store: dict[str, Any], search: str = None, filters: dict = None,
               sort_by: str = "created_at", order: str = "desc",
               page: int = 1, page_size: int = 20) -> dict:
    """Get paginated list of sellers with filtering."""
    items = list(store[_SELLERS].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if search_lower in str(i.get("business_name", "")).lower() or
               search_lower in str(i.get("contact_email", "")).lower()
        ]
    
    # Filters
    if filters:
        if filters.get("status"):
            items = [i for i in items if i.get("status") == filters["status"]]
        if filters.get("verification_status"):
            items = [i for i in items if i.get("verification_status") == filters["verification_status"]]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "sellers": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


def get_seller(store: dict[str, Any], seller_id: str) -> Optional[dict]:
    """Get a single seller by ID."""
    return store[_SELLERS].get(seller_id)


def update_seller(store: dict[str, Any], seller_id: str, data: SellerUpdate) -> Optional[dict]:
    """Update a seller."""
    record = store[_SELLERS].get(seller_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate email uniqueness if being changed
    if "contact_email" in update_data:
        _validate_unique_email(store, update_data["contact_email"], exclude_id=seller_id)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


# Order operations
def create_order(store: dict[str, Any], data: OrderCreate) -> dict:
    """Create a new order."""
    # Validate products exist
    product_ids = [item.product_id for item in data.items]
    _validate_products_exist(store, product_ids)
    
    # Validate store for BOPIS/ship_from_store
    if data.fulfillment_type in ["bopis", "ship_from_store"]:
        if not data.store_id:
            raise HTTPException(status_code=422, detail="Store ID required for BOPIS/ship from store")
        _validate_store_exists(store, data.store_id)
    
    # Create order items
    items_data = [item.model_dump() for item in data.items]
    total_amount = _calculate_order_total(items_data)
    
    record_id = str(uuid.uuid4())
    order_number = _next_order_number(store)
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "order_number": order_number,
        **data.model_dump(exclude={"items"}),
        "status": "pending",
        "total_amount": total_amount,
        "items": items_data,
        "created_at": now,
        "updated_at": now,
    }
    store[_ORDERS][record_id] = record
    return record


def get_orders(store: dict[str, Any], search: str = None, filters: dict = None,
              sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    """Get paginated list of orders with filtering."""
    items = list(store[_ORDERS].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if search_lower in str(i.get("order_number", "")).lower() or
               search_lower in str(i.get("customer_email", "")).lower()
        ]
    
    # Filters
    if filters:
        if filters.get("status"):
            items = [i for i in items if i.get("status") == filters["status"]]
        if filters.get("fulfillment_type"):
            items = [i for i in items if i.get("fulfillment_type") == filters["fulfillment_type"]]
        if filters.get("customer_id"):
            items = [i for i in items if i.get("customer_id") == filters["customer_id"]]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    """Get a single order by ID."""
    return store[_ORDERS].get(order_id)


def update_order(store: dict[str, Any], order_id: str, data: OrderUpdateRequest) -> Optional[dict]:
    """Update an order (status updates only)."""
    record = store[_ORDERS].get(order_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate status transitions
    current_status = record.get("status")
    new_status = update_data.get("status")
    
    if new_status and current_status:
        valid_transitions = {
            "pending": ["confirmed", "cancelled"],
            "confirmed": ["shipped", "cancelled"],
            "shipped": ["delivered"],
            "delivered": [],
            "cancelled": []
        }
        
        if new_status not in valid_transitions.get(current_status, []):
            raise HTTPException(
                status_code=422, 
                detail=f"Invalid status transition from {current_status} to {new_status}"
            )
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


# Store operations
def create_store(store: dict[str, Any], data: StoreCreate) -> dict:
    """Create a new store."""
    record_id = str(uuid.uuid4())
    store_code = _next_store_code(store)
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "store_code": store_code,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_STORES][record_id] = record
    return record


def get_stores(store: dict[str, Any], search: str = None, filters: dict = None,
              sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    """Get paginated list of stores with filtering."""
    items = list(store[_STORES].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if search_lower in str(i.get("name", "")).lower() or
               search_lower in str(i.get("city", "")).lower() or
               search_lower in str(i.get("state", "")).lower()
        ]
    
    # Filters
    if filters:
        if filters.get("status"):
            items = [i for i in items if i.get("status") == filters["status"]]
        if "bopis_enabled" in filters:
            items = [i for i in items if i.get("bopis_enabled") == filters["bopis_enabled"]]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "stores": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


def get_store_by_id(store: dict[str, Any], store_id: str) -> Optional[dict]:
    """Get a single store by ID."""
    return store[_STORES].get(store_id)


def update_store(store: dict[str, Any], store_id: str, data: StoreUpdate) -> Optional[dict]:
    """Update a store."""
    record = store[_STORES].get(store_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Only seed if stores are empty
    if store[_STORES]:
        return
    
    from datetime import timedelta
    
    # Create sample sellers first
    seller_data = [
        {
            "business_name": "TechGadgets Inc",
            "contact_email": "contact@techgadgets.com",
            "contact_phone": "+1-555-0101",
            "business_type": "corporation",
            "tax_id": "12-3456789",
            "address": "123 Tech Street, Silicon Valley, CA 94000",
            "commission_rate": 0.12,
            "status": "active"
        },
        {
            "business_name": "Fashion Forward LLC",
            "contact_email": "hello@fashionforward.com",
            "contact_phone": "+1-555-0202",
            "business_type": "llc",
            "tax_id": "98-7654321",
            "address": "456 Fashion Ave, New York, NY 10001",
            "commission_rate": 0.15,
            "status": "active"
        },
        {
            "business_name": "Home Essentials Co",
            "contact_email": "info@homeessentials.com",
            "business_type": "corporation",
            "status": "pending"
        }
    ]
    
    sellers = []
    for data in seller_data:
        seller = create_seller(store, SellerCreate(**data))
        sellers.append(seller)
    
    # Create sample stores
    store_data = [
        {
            "name": "Downtown Flagship",
            "address": "100 Main Street, Downtown",
            "city": "Metropolitan City",
            "state": "CA",
            "zip_code": "90210",
            "phone": "+1-555-1001",
            "manager_email": "manager.downtown@company.com",
            "bopis_enabled": True,
            "ship_from_store_enabled": True,
            "status": "active"
        },
        {
            "name": "Mall Location",
            "address": "5000 Shopping Center Dr, Suite 200",
            "city": "Suburbia",
            "state": "CA", 
            "zip_code": "90211",
            "phone": "+1-555-1002",
            "manager_email": "manager.mall@company.com",
            "bopis_enabled": True,
            "ship_from_store_enabled": False,
            "status": "active"
        },
        {
            "name": "Outlet Store",
            "address": "2500 Outlet Blvd",
            "city": "Factory Town",
            "state": "NV",
            "zip_code": "89101",
            "phone": "+1-555-1003",
            "manager_email": "manager.outlet@company.com",
            "bopis_enabled": False,
            "ship_from_store_enabled": True,
            "status": "maintenance"
        }
    ]
    
    stores = []
    for data in store_data:
        store_record = create_store(store, StoreCreate(**data))
        stores.append(store_record)
    
    # Create sample products
    product_data = [
        {
            "name": "Wireless Bluetooth Headphones",
            "description": "Premium noise-canceling wireless headphones with 30-hour battery life",
            "price": 199.99,
            "category": "Electronics",
            "sku": "WBH-2024-001",
            "status": "active",
            "seller_id": sellers[0]["id"],
            "inventory_quantity": 50
        },
        {
            "name": "Smartphone Screen Protector",
            "description": "Tempered glass screen protector compatible with most phone models",
            "price": 24.99,
            "category": "Electronics",
            "status": "active",
            "seller_id": sellers[0]["id"],
            "inventory_quantity": 200
        },
        {
            "name": "Designer Leather Handbag",
            "description": "Genuine leather handbag with multiple compartments and adjustable strap",
            "price": 299.99,
            "category": "Fashion",
            "sku": "DLH-2024-001",
            "status": "active",
            "seller_id": sellers[1]["id"],
            "inventory_quantity": 25
        },
        {
            "name": "Ceramic Coffee Mug Set",
            "description": "Set of 4 handcrafted ceramic mugs, dishwasher and microwave safe",
            "price": 49.99,
            "category": "Home & Kitchen",
            "status": "active",
            "seller_id": sellers[2]["id"],
            "inventory_quantity": 100
        },
        {
            "name": "Draft Product Example",
            "description": "This product is still being prepared for launch",
            "price": 99.99,
            "category": "Miscellaneous",
            "status": "draft",
            "seller_id": sellers[0]["id"],
            "inventory_quantity": 0
        }
    ]
    
    products = []
    for data in product_data:
        product = create_product(store, ProductCreate(**data))
        products.append(product)
    
    # Create sample orders
    order_data = [
        {
            "customer_email": "customer1@email.com",
            "customer_name": "John Smith",
            "customer_phone": "+1-555-2001",
            "shipping_address": "789 Customer Lane, Residential City, CA 90220",
            "fulfillment_type": "standard",
            "items": [
                {"product_id": products[0]["id"], "quantity": 1, "unit_price": 199.99},
                {"product_id": products[1]["id"], "quantity": 2, "unit_price": 24.99}
            ]
        },
        {
            "customer_email": "customer2@email.com", 
            "customer_name": "Jane Doe",
            "customer_phone": "+1-555-2002",
            "fulfillment_type": "bopis",
            "store_id": stores[0]["id"],
            "items": [
                {"product_id": products[2]["id"], "quantity": 1, "unit_price": 299.99}
            ]
        },
        {
            "customer_email": "customer3@email.com",
            "customer_name": "Bob Johnson", 
            "shipping_address": "321 Oak Street, Another City, CA 90230",
            "fulfillment_type": "express",
            "items": [
                {"product_id": products[3]["id"], "quantity": 2, "unit_price": 49.99}
            ]
        }
    ]
    
    for data in order_data:
        create_order(store, OrderCreate(**data))