import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, List
from decimal import Decimal
from src.schemas import (
    ProductCreate, ProductUpdate,
    CategoryCreate, CategoryUpdate,
    InventoryUpdate,
    WarehouseCreate, WarehouseUpdate
)

# Collection names
PRODUCTS_COLLECTION = "products"
CATEGORIES_COLLECTION = "categories"
INVENTORY_COLLECTION = "inventory"
WAREHOUSES_COLLECTION = "warehouses"
SYNC_STATUS_COLLECTION = "sync_status"

# Product CRUD operations
def create_product(store: dict[str, Any], data: ProductCreate) -> dict:
    # Validate category exists
    if data.category_id not in store[CATEGORIES_COLLECTION]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Category not found")
    
    # Check SKU uniqueness
    for product in store[PRODUCTS_COLLECTION].values():
        if product.get("sku") == data.sku:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="SKU already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "price": float(data.price),
        "weight": float(data.weight) if data.weight else None,
        "shopify_product_id": None,
        "created_at": now,
        "updated_at": now,
    }
    store[PRODUCTS_COLLECTION][record_id] = record
    
    # Create inventory records for all warehouses
    for warehouse_id in store[WAREHOUSES_COLLECTION].keys():
        create_inventory_record(store, record_id, warehouse_id)
    
    return record

def get_product(store: dict[str, Any], product_id: str) -> Optional[dict]:
    return store[PRODUCTS_COLLECTION].get(product_id)

def get_products(store: dict[str, Any], search: str = None, category_id: str = None, 
                status: str = None, sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PRODUCTS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or 
                search_lower in str(i.get("description", "")).lower()]
    
    # Category filter
    if category_id:
        items = [i for i in items if i.get("category_id") == category_id]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", ""), reverse=reverse)
    elif sort_by == "price":
        items.sort(key=lambda i: i.get("price", 0), reverse=reverse)
    else:  # created_at
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "products": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_count": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_product(store: dict[str, Any], product_id: str, data: ProductUpdate) -> Optional[dict]:
    record = store[PRODUCTS_COLLECTION].get(product_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate category if provided
    if "category_id" in update_data and update_data["category_id"] not in store[CATEGORIES_COLLECTION]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Category not found")
    
    for field, value in update_data.items():
        if field in ["price", "weight"] and value is not None:
            record[field] = float(value)
        else:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_product(store: dict[str, Any], product_id: str) -> bool:
    if product_id not in store[PRODUCTS_COLLECTION]:
        return False
    
    # Delete associated inventory records
    inventory_to_delete = [
        inv_id for inv_id, inv in store[INVENTORY_COLLECTION].items()
        if inv.get("product_id") == product_id
    ]
    for inv_id in inventory_to_delete:
        del store[INVENTORY_COLLECTION][inv_id]
    
    del store[PRODUCTS_COLLECTION][product_id]
    return True

# Category CRUD operations
def create_category(store: dict[str, Any], data: CategoryCreate) -> dict:
    # Validate parent category exists if provided
    if data.parent_id and data.parent_id not in store[CATEGORIES_COLLECTION]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Parent category not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[CATEGORIES_COLLECTION][record_id] = record
    return record

def get_categories(store: dict[str, Any]) -> List[dict]:
    items = list(store[CATEGORIES_COLLECTION].values())
    items.sort(key=lambda i: i.get("name", ""))
    return items

def update_category(store: dict[str, Any], category_id: str, data: CategoryUpdate) -> Optional[dict]:
    record = store[CATEGORIES_COLLECTION].get(category_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate parent category if provided
    if "parent_id" in update_data and update_data["parent_id"]:
        if update_data["parent_id"] not in store[CATEGORIES_COLLECTION]:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Parent category not found")
        
        # Prevent circular references
        if update_data["parent_id"] == category_id:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="Category cannot be its own parent")
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_category(store: dict[str, Any], category_id: str) -> bool:
    if category_id not in store[CATEGORIES_COLLECTION]:
        return False
    
    # Check if any products use this category
    products_in_category = [p for p in store[PRODUCTS_COLLECTION].values() if p.get("category_id") == category_id]
    if products_in_category:
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Cannot delete category with associated products")
    
    # Check if any categories have this as parent
    child_categories = [c for c in store[CATEGORIES_COLLECTION].values() if c.get("parent_id") == category_id]
    if child_categories:
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Cannot delete category with child categories")
    
    del store[CATEGORIES_COLLECTION][category_id]
    return True

# Inventory operations
def create_inventory_record(store: dict[str, Any], product_id: str, warehouse_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "product_id": product_id,
        "warehouse_id": warehouse_id,
        "quantity": 0,
        "reserved_quantity": 0,
        "low_stock_threshold": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[INVENTORY_COLLECTION][record_id] = record
    return record

def get_inventory(store: dict[str, Any], product_id: str = None, warehouse_id: str = None, 
                 low_stock: bool = None) -> List[dict]:
    items = list(store[INVENTORY_COLLECTION].values())
    
    # Product filter
    if product_id:
        items = [i for i in items if i.get("product_id") == product_id]
    
    # Warehouse filter
    if warehouse_id:
        items = [i for i in items if i.get("warehouse_id") == warehouse_id]
    
    # Low stock filter
    if low_stock is not None:
        if low_stock:
            items = [i for i in items if i.get("quantity", 0) <= i.get("low_stock_threshold", 0)]
        else:
            items = [i for i in items if i.get("quantity", 0) > i.get("low_stock_threshold", 0)]
    
    # Calculate available quantity for each item
    for item in items:
        item["available_quantity"] = max(0, item.get("quantity", 0) - item.get("reserved_quantity", 0))
    
    return items

def update_inventory(store: dict[str, Any], inventory_id: str, data: InventoryUpdate) -> Optional[dict]:
    record = store[INVENTORY_COLLECTION].get(inventory_id)
    if not record:
        return None
    
    # Update fields
    record["quantity"] = data.quantity
    if data.low_stock_threshold is not None:
        record["low_stock_threshold"] = data.low_stock_threshold
    
    # Ensure reserved quantity doesn't exceed total quantity
    if record.get("reserved_quantity", 0) > data.quantity:
        record["reserved_quantity"] = data.quantity
    
    record["updated_at"] = datetime.utcnow()
    record["available_quantity"] = max(0, record["quantity"] - record.get("reserved_quantity", 0))
    
    return record

# Warehouse CRUD operations
def create_warehouse(store: dict[str, Any], data: WarehouseCreate) -> dict:
    # Check code uniqueness
    for warehouse in store[WAREHOUSES_COLLECTION].values():
        if warehouse.get("code") == data.code:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="Warehouse code already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_active": data.is_active if data.is_active is not None else True,
        "created_at": now,
        "updated_at": now,
    }
    store[WAREHOUSES_COLLECTION][record_id] = record
    
    # Create inventory records for all existing products
    for product_id in store[PRODUCTS_COLLECTION].keys():
        create_inventory_record(store, product_id, record_id)
    
    return record

def get_warehouses(store: dict[str, Any]) -> List[dict]:
    items = list(store[WAREHOUSES_COLLECTION].values())
    items.sort(key=lambda i: i.get("name", ""))
    return items

def update_warehouse(store: dict[str, Any], warehouse_id: str, data: WarehouseUpdate) -> Optional[dict]:
    record = store[WAREHOUSES_COLLECTION].get(warehouse_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_warehouse(store: dict[str, Any], warehouse_id: str) -> bool:
    if warehouse_id not in store[WAREHOUSES_COLLECTION]:
        return False
    
    # Check if any inventory records exist
    inventory_records = [inv for inv in store[INVENTORY_COLLECTION].values() 
                        if inv.get("warehouse_id") == warehouse_id]
    if inventory_records:
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Cannot delete warehouse with inventory records")
    
    del store[WAREHOUSES_COLLECTION][warehouse_id]
    return True

# Sync operations
def get_sync_status(store: dict[str, Any]) -> dict:
    sync_data = store[SYNC_STATUS_COLLECTION].get("main")
    if not sync_data:
        # Initialize with default values
        now = datetime.utcnow()
        sync_data = {
            "last_sync": None,
            "sync_status": "idle",
            "next_scheduled_sync": now + timedelta(hours=1),
            "products_synced": 0,
            "errors_count": 0,
            "last_error": None
        }
        store[SYNC_STATUS_COLLECTION]["main"] = sync_data
    
    return sync_data

def trigger_sync(store: dict[str, Any]) -> None:
    sync_data = get_sync_status(store)
    sync_data["sync_status"] = "running"
    sync_data["next_scheduled_sync"] = datetime.utcnow() + timedelta(hours=1)
    store[SYNC_STATUS_COLLECTION]["main"] = sync_data

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    # Only seed if collections are empty
    if store[CATEGORIES_COLLECTION] or store[PRODUCTS_COLLECTION]:
        return
    
    # Create categories
    now = datetime.utcnow()
    
    electronics_id = str(uuid.uuid4())
    clothing_id = str(uuid.uuid4())
    books_id = str(uuid.uuid4())
    
    store[CATEGORIES_COLLECTION][electronics_id] = {
        "id": electronics_id,
        "name": "Electronics",
        "description": "Electronic devices and accessories",
        "parent_id": None,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }
    
    store[CATEGORIES_COLLECTION][clothing_id] = {
        "id": clothing_id,
        "name": "Clothing",
        "description": "Apparel and fashion items",
        "parent_id": None,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=25),
    }
    
    store[CATEGORIES_COLLECTION][books_id] = {
        "id": books_id,
        "name": "Books",
        "description": "Books and educational materials",
        "parent_id": None,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=20),
    }
    
    # Create warehouses
    main_warehouse_id = str(uuid.uuid4())
    secondary_warehouse_id = str(uuid.uuid4())
    
    store[WAREHOUSES_COLLECTION][main_warehouse_id] = {
        "id": main_warehouse_id,
        "name": "Main Warehouse",
        "code": "MAIN",
        "address": "123 Industrial Blvd",
        "city": "Los Angeles",
        "state": "CA",
        "zip_code": "90210",
        "is_active": True,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=90),
    }
    
    store[WAREHOUSES_COLLECTION][secondary_warehouse_id] = {
        "id": secondary_warehouse_id,
        "name": "East Coast Warehouse",
        "code": "EAST",
        "address": "456 Storage Ave",
        "city": "New York",
        "state": "NY",
        "zip_code": "10001",
        "is_active": True,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=60),
    }
    
    # Create products
    laptop_id = str(uuid.uuid4())
    tshirt_id = str(uuid.uuid4())
    book_id = str(uuid.uuid4())
    
    store[PRODUCTS_COLLECTION][laptop_id] = {
        "id": laptop_id,
        "name": "MacBook Pro 14-inch",
        "description": "Apple MacBook Pro with M2 chip",
        "sku": "MBP-14-M2-512",
        "price": 1999.99,
        "category_id": electronics_id,
        "status": "active",
        "weight": 3.5,
        "dimensions": "31.26 x 22.12 x 1.55 cm",
        "image_url": "https://example.com/macbook.jpg",
        "shopify_product_id": None,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=10),
    }
    
    store[PRODUCTS_COLLECTION][tshirt_id] = {
        "id": tshirt_id,
        "name": "Cotton T-Shirt",
        "description": "100% cotton casual t-shirt",
        "sku": "TSHIRT-COT-BLU-M",
        "price": 24.99,
        "category_id": clothing_id,
        "status": "active",
        "weight": 0.2,
        "dimensions": "Medium",
        "image_url": "https://example.com/tshirt.jpg",
        "shopify_product_id": None,
        "created_at": now - timedelta(days=12),
        "updated_at": now - timedelta(days=5),
    }
    
    store[PRODUCTS_COLLECTION][book_id] = {
        "id": book_id,
        "name": "Python Programming Guide",
        "description": "Comprehensive guide to Python programming",
        "sku": "BOOK-PYT-PROG-001",
        "price": 39.99,
        "category_id": books_id,
        "status": "draft",
        "weight": 0.8,
        "dimensions": "23 x 15 x 3 cm",
        "image_url": "https://example.com/python-book.jpg",
        "shopify_product_id": None,
        "created_at": now - timedelta(days=8),
        "updated_at": now - timedelta(days=3),
    }
    
    # Create inventory records
    inventory_records = [
        (laptop_id, main_warehouse_id, 15, 2, 5),
        (laptop_id, secondary_warehouse_id, 8, 1, 3),
        (tshirt_id, main_warehouse_id, 150, 10, 20),
        (tshirt_id, secondary_warehouse_id, 75, 5, 15),
        (book_id, main_warehouse_id, 50, 0, 10),
        (book_id, secondary_warehouse_id, 25, 0, 5),
    ]
    
    for product_id, warehouse_id, quantity, reserved, threshold in inventory_records:
        inventory_id = str(uuid.uuid4())
        store[INVENTORY_COLLECTION][inventory_id] = {
            "id": inventory_id,
            "product_id": product_id,
            "warehouse_id": warehouse_id,
            "quantity": quantity,
            "reserved_quantity": reserved,
            "low_stock_threshold": threshold,
            "created_at": now - timedelta(days=7),
            "updated_at": now - timedelta(days=2),
        }
    
    # Create sync status
    store[SYNC_STATUS_COLLECTION]["main"] = {
        "last_sync": now - timedelta(hours=2),
        "sync_status": "idle",
        "next_scheduled_sync": now + timedelta(hours=1),
        "products_synced": 3,
        "errors_count": 0,
        "last_error": None
    }