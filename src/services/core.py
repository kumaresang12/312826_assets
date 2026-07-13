import uuid
from datetime import datetime
from typing import Any, Optional, Union
from src.schemas import (
    ProductCreate, ProductUpdate, ProductPatch,
    CategoryCreate, CategoryUpdate,
    InventoryUpdate
)

PRODUCTS_COLLECTION = "products"
CATEGORIES_COLLECTION = "categories"
INVENTORY_COLLECTION = "inventory"

# Product functions
def create_product(store: dict[str, Any], data: ProductCreate) -> dict:
    # Check if product name already exists
    existing_products = list(store[PRODUCTS_COLLECTION].values())
    if any(p["name"] == data.name for p in existing_products):
        raise ValueError("Product name must be unique")
    
    # Verify category exists
    if data.category_id not in store[CATEGORIES_COLLECTION]:
        raise ValueError("Category not found")
    
    product_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get category name for response
    category = store[CATEGORIES_COLLECTION][data.category_id]
    
    product = {
        "id": product_id,
        **data.model_dump(),
        "category_name": category["name"],
        "created_at": now,
        "updated_at": now,
    }
    store[PRODUCTS_COLLECTION][product_id] = product
    
    # Create corresponding inventory record
    inventory = {
        "product_id": product_id,
        "quantity_in_stock": 0,
        "low_stock_threshold": 10,
        "updated_at": now,
    }
    store[INVENTORY_COLLECTION][product_id] = inventory
    
    return product

def get_products(store: dict[str, Any], page: int, page_size: int, 
                status: Optional[str] = None, category_id: Optional[str] = None,
                search: Optional[str] = None, sort_by: str = "name", order: str = "asc") -> dict:
    products = list(store[PRODUCTS_COLLECTION].values())
    
    # Add category names
    for product in products:
        category = store[CATEGORIES_COLLECTION].get(product["category_id"])
        product["category_name"] = category["name"] if category else "Unknown"
    
    # Apply filters
    if status:
        products = [p for p in products if p.get("status") == status]
    
    if category_id:
        products = [p for p in products if p.get("category_id") == category_id]
    
    if search:
        search_lower = search.lower()
        products = [p for p in products if search_lower in p.get("name", "").lower()]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        products.sort(key=lambda p: p.get("name", ""), reverse=reverse)
    elif sort_by == "price":
        products.sort(key=lambda p: p.get("price", 0), reverse=reverse)
    elif sort_by == "created_at":
        products.sort(key=lambda p: p.get("created_at", datetime.min), reverse=reverse)
    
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
    product = store[PRODUCTS_COLLECTION].get(product_id)
    if product:
        # Add category name
        category = store[CATEGORIES_COLLECTION].get(product["category_id"])
        product["category_name"] = category["name"] if category else "Unknown"
    return product

def update_product(store: dict[str, Any], product_id: str, data: ProductUpdate) -> Optional[dict]:
    product = store[PRODUCTS_COLLECTION].get(product_id)
    if not product:
        return None
    
    # Check name uniqueness (excluding current product)
    existing_products = [p for p in store[PRODUCTS_COLLECTION].values() if p["id"] != product_id]
    if any(p["name"] == data.name for p in existing_products):
        raise ValueError("Product name must be unique")
    
    # Verify category exists
    if data.category_id not in store[CATEGORIES_COLLECTION]:
        raise ValueError("Category not found")
    
    # Update fields
    for field, value in data.model_dump().items():
        product[field] = value
    
    product["updated_at"] = datetime.utcnow()
    
    # Add category name for response
    category = store[CATEGORIES_COLLECTION][data.category_id]
    product["category_name"] = category["name"]
    
    return product

def patch_product(store: dict[str, Any], product_id: str, data: ProductPatch) -> Optional[dict]:
    product = store[PRODUCTS_COLLECTION].get(product_id)
    if not product:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if name is being updated
    if "name" in update_data:
        existing_products = [p for p in store[PRODUCTS_COLLECTION].values() if p["id"] != product_id]
        if any(p["name"] == update_data["name"] for p in existing_products):
            raise ValueError("Product name must be unique")
    
    # Verify category exists if being updated
    if "category_id" in update_data and update_data["category_id"] not in store[CATEGORIES_COLLECTION]:
        raise ValueError("Category not found")
    
    # Update fields
    for field, value in update_data.items():
        product[field] = value
    
    product["updated_at"] = datetime.utcnow()
    
    # Add category name for response
    category = store[CATEGORIES_COLLECTION].get(product["category_id"])
    product["category_name"] = category["name"] if category else "Unknown"
    
    return product

def delete_product(store: dict[str, Any], product_id: str) -> bool:
    if product_id not in store[PRODUCTS_COLLECTION]:
        return False
    
    # Delete product and cascade to inventory
    del store[PRODUCTS_COLLECTION][product_id]
    if product_id in store[INVENTORY_COLLECTION]:
        del store[INVENTORY_COLLECTION][product_id]
    
    return True

# Category functions
def create_category(store: dict[str, Any], data: CategoryCreate) -> dict:
    # Check if category name already exists
    existing_categories = list(store[CATEGORIES_COLLECTION].values())
    if any(c["name"] == data.name for c in existing_categories):
        raise ValueError("Category name must be unique")
    
    category_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    category = {
        "id": category_id,
        **data.model_dump(),
        "product_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[CATEGORIES_COLLECTION][category_id] = category
    
    return category

def get_categories(store: dict[str, Any]) -> list[dict]:
    categories = list(store[CATEGORIES_COLLECTION].values())
    
    # Add product counts
    for category in categories:
        product_count = sum(1 for p in store[PRODUCTS_COLLECTION].values() 
                          if p.get("category_id") == category["id"])
        category["product_count"] = product_count
    
    # Sort by name
    categories.sort(key=lambda c: c.get("name", ""))
    
    return categories

def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    category = store[CATEGORIES_COLLECTION].get(category_id)
    if category:
        # Add product count
        product_count = sum(1 for p in store[PRODUCTS_COLLECTION].values() 
                          if p.get("category_id") == category_id)
        category["product_count"] = product_count
    return category

def update_category(store: dict[str, Any], category_id: str, data: CategoryUpdate) -> Optional[dict]:
    category = store[CATEGORIES_COLLECTION].get(category_id)
    if not category:
        return None
    
    # Check name uniqueness (excluding current category)
    existing_categories = [c for c in store[CATEGORIES_COLLECTION].values() if c["id"] != category_id]
    if any(c["name"] == data.name for c in existing_categories):
        raise ValueError("Category name must be unique")
    
    # Update fields
    for field, value in data.model_dump().items():
        category[field] = value
    
    category["updated_at"] = datetime.utcnow()
    
    # Add product count for response
    product_count = sum(1 for p in store[PRODUCTS_COLLECTION].values() 
                      if p.get("category_id") == category_id)
    category["product_count"] = product_count
    
    return category

def delete_category(store: dict[str, Any], category_id: str) -> Union[bool, str]:
    if category_id not in store[CATEGORIES_COLLECTION]:
        return "not_found"
    
    # Check if any products reference this category
    products_in_category = [p for p in store[PRODUCTS_COLLECTION].values() 
                          if p.get("category_id") == category_id]
    if products_in_category:
        return "conflict"
    
    del store[CATEGORIES_COLLECTION][category_id]
    return True

# Inventory functions
def get_inventory_items(store: dict[str, Any], low_stock_only: bool = False, 
                       product_id: Optional[str] = None) -> list[dict]:
    inventory_items = list(store[INVENTORY_COLLECTION].values())
    
    # Add product names and compute is_low_stock
    result = []
    for item in inventory_items:
        product = store[PRODUCTS_COLLECTION].get(item["product_id"])
        if not product:
            continue  # Skip orphaned inventory records
        
        inventory_response = {
            "product_id": item["product_id"],
            "product_name": product["name"],
            "quantity_in_stock": item["quantity_in_stock"],
            "low_stock_threshold": item["low_stock_threshold"],
            "is_low_stock": item["quantity_in_stock"] < item["low_stock_threshold"],
            "updated_at": item["updated_at"],
        }
        
        # Apply filters
        if product_id and item["product_id"] != product_id:
            continue
        
        if low_stock_only and not inventory_response["is_low_stock"]:
            continue
        
        result.append(inventory_response)
    
    return result

def update_inventory(store: dict[str, Any], product_id: str, data: InventoryUpdate) -> Optional[dict]:
    # Verify product exists
    product = store[PRODUCTS_COLLECTION].get(product_id)
    if not product:
        return None
    
    # Get or create inventory record
    inventory = store[INVENTORY_COLLECTION].get(product_id)
    if not inventory:
        inventory = {"product_id": product_id}
        store[INVENTORY_COLLECTION][product_id] = inventory
    
    # Update inventory fields
    inventory["quantity_in_stock"] = data.quantity_in_stock
    inventory["low_stock_threshold"] = data.low_stock_threshold
    inventory["updated_at"] = datetime.utcnow()
    
    # Return response format
    return {
        "product_id": product_id,
        "product_name": product["name"],
        "quantity_in_stock": inventory["quantity_in_stock"],
        "low_stock_threshold": inventory["low_stock_threshold"],
        "is_low_stock": inventory["quantity_in_stock"] < inventory["low_stock_threshold"],
        "updated_at": inventory["updated_at"],
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    if store[CATEGORIES_COLLECTION]:
        return  # Already seeded
    
    # Create sample categories
    categories_data = [
        {"name": "Electronics", "description": "Electronic devices and accessories"},
        {"name": "Clothing", "description": "Apparel and fashion items"},
        {"name": "Home & Garden", "description": "Home improvement and garden supplies"},
        {"name": "Sports & Outdoors", "description": "Athletic and outdoor recreation equipment"},
    ]
    
    category_ids = []
    for cat_data in categories_data:
        category = create_category(store, CategoryCreate(**cat_data))
        category_ids.append(category["id"])
    
    # Create sample products
    products_data = [
        {
            "name": "Wireless Bluetooth Headphones",
            "description": "High-quality wireless headphones with noise cancellation",
            "price": 199.99,
            "status": "active",
            "category_id": category_ids[0]  # Electronics
        },
        {
            "name": "Cotton T-Shirt",
            "description": "Comfortable 100% cotton t-shirt in various colors",
            "price": 24.99,
            "status": "active",
            "category_id": category_ids[1]  # Clothing
        },
        {
            "name": "Garden Hose",
            "description": "50-foot expandable garden hose with spray nozzle",
            "price": 39.95,
            "status": "active",
            "category_id": category_ids[2]  # Home & Garden
        },
        {
            "name": "Running Shoes",
            "description": "Lightweight running shoes with advanced cushioning",
            "price": 129.99,
            "status": "active",
            "category_id": category_ids[3]  # Sports & Outdoors
        },
        {
            "name": "Smartphone Case",
            "description": "Protective case for latest smartphone models",
            "price": 15.99,
            "status": "inactive",
            "category_id": category_ids[0]  # Electronics
        },
    ]
    
    for prod_data in products_data:
        create_product(store, ProductCreate(**prod_data))