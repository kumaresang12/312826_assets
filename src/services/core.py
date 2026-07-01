"""Core business logic and CRUD operations using in-memory store."""
import uuid
from datetime import datetime
from typing import Any, Optional, Union

from src.schemas import (
    CartItemCreateRequest, CartItemUpdateRequest,
    OrderCreateRequest, UserUpdateRequest,
)
from src.database import get_store

# Collection names
PRODUCTS = "products"
BANNERS = "banners"
CART_ITEMS = "cart_items"
ORDERS = "orders"
ORDER_ITEMS = "order_items"
USERS = "users"
CATEGORIES = "categories"

# Order number counter
_order_counter = 0


def _next_order_number(store: dict[str, Any]) -> str:
    """Generate next order number in ORD-NNNNNN format."""
    global _order_counter
    _order_counter = len(store[ORDERS]) + 1
    return f"ORD-{_order_counter:06d}"


# Product functions
def get_products(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    in_stock: Optional[bool] = None,
    featured: Optional[bool] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get products with filtering, search, and pagination."""
    items = list(store[PRODUCTS].values())
    
    # Search by name or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    # Filter by category
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Filter by price range
    if min_price is not None:
        items = [i for i in items if i.get("price", 0) >= min_price]
    if max_price is not None:
        items = [i for i in items if i.get("price", 0) <= max_price]
    
    # Filter by stock
    if in_stock is not None:
        if in_stock:
            items = [i for i in items if i.get("stock_quantity", 0) > 0]
        else:
            items = [i for i in items if i.get("stock_quantity", 0) == 0]
    
    # Filter by featured
    if featured is not None:
        items = [i for i in items if i.get("is_featured") == featured]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def get_featured_products(store: dict[str, Any], limit: int = 8) -> dict:
    """Get featured products for homepage."""
    items = [p for p in store[PRODUCTS].values() if p.get("is_featured")]
    items.sort(key=lambda i: i.get("created_at", ""), reverse=True)
    return {"items": items[:limit]}


def get_product(store: dict[str, Any], product_id: str) -> Optional[dict]:
    """Get single product by ID."""
    return store[PRODUCTS].get(product_id)


def create_product(store: dict[str, Any], data: dict) -> dict:
    """Create a new product."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store[PRODUCTS][record_id] = record
    return record


# Banner functions
def get_banners(store: dict[str, Any]) -> dict:
    """Get all active banners ordered by display_order."""
    items = [b for b in store[BANNERS].values() if b.get("is_active")]
    items.sort(key=lambda i: i.get("display_order", 0))
    return {"items": items}


def create_banner(store: dict[str, Any], data: dict) -> dict:
    """Create a new banner."""
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        **data,
    }
    store[BANNERS][record_id] = record
    return record


# Cart functions
def get_cart(store: dict[str, Any], session_id: str) -> dict:
    """Get cart contents for a session."""
    items = [
        item for item in store[CART_ITEMS].values()
        if item.get("session_id") == session_id
    ]
    
    cart_items = []
    for item in items:
        product = store[PRODUCTS].get(item.get("product_id"))
        if product:
            subtotal = round(item.get("unit_price", 0) * item.get("quantity", 0), 2)
            cart_items.append({
                "id": item["id"],
                "product_id": item["product_id"],
                "product_name": item.get("product_name", product.get("name", "")),
                "product_image": item.get("product_image", product.get("image_url", "")),
                "unit_price": item.get("unit_price", product.get("price", 0)),
                "quantity": item.get("quantity", 0),
                "selected_size": item.get("selected_size"),
                "selected_color": item.get("selected_color"),
                "subtotal": subtotal,
            })
    
    item_count = sum(i.get("quantity", 0) for i in cart_items)
    subtotal = round(sum(i.get("subtotal", 0) for i in cart_items), 2)
    tax = round(subtotal * 0.08, 2)
    shipping = 0.0 if subtotal >= 50 else 5.99
    total = round(subtotal + tax + shipping, 2)
    
    return {
        "session_id": session_id,
        "items": cart_items,
        "item_count": item_count,
        "subtotal": subtotal,
        "tax": tax,
        "shipping": shipping,
        "total": total,
    }


def add_cart_item(
    store: dict[str, Any],
    data: CartItemCreateRequest,
) -> Union[dict, str, None]:
    """Add item to cart. Returns cart, error string, or None if product not found."""
    product = store[PRODUCTS].get(data.product_id)
    if not product:
        return None
    
    # Validate quantity against stock
    if data.quantity > product.get("stock_quantity", 0):
        return f"Insufficient stock. Only {product.get('stock_quantity', 0)} available."
    
    # Check if same product+size+color already in cart
    existing_item = None
    for item in store[CART_ITEMS].values():
        if (
            item.get("session_id") == data.session_id
            and item.get("product_id") == data.product_id
            and item.get("selected_size") == data.selected_size
            and item.get("selected_color") == data.selected_color
        ):
            existing_item = item
            break
    
    now = datetime.utcnow()
    if existing_item:
        new_qty = existing_item.get("quantity", 0) + data.quantity
        if new_qty > product.get("stock_quantity", 0):
            return f"Insufficient stock. Only {product.get('stock_quantity', 0)} available."
        existing_item["quantity"] = new_qty
        existing_item["updated_at"] = now
    else:
        record_id = str(uuid.uuid4())
        record = {
            "id": record_id,
            "session_id": data.session_id,
            "product_id": data.product_id,
            "product_name": product.get("name", ""),
            "product_image": product.get("image_url", ""),
            "unit_price": product.get("price", 0),
            "quantity": data.quantity,
            "selected_size": data.selected_size,
            "selected_color": data.selected_color,
            "created_at": now,
            "updated_at": now,
        }
        store[CART_ITEMS][record_id] = record
    
    return get_cart(store, data.session_id)


def update_cart_item(
    store: dict[str, Any],
    item_id: str,
    data: CartItemUpdateRequest,
) -> Union[dict, str, None]:
    """Update cart item quantity. Returns cart, error string, or None if not found."""
    item = store[CART_ITEMS].get(item_id)
    if not item:
        return None
    
    product = store[PRODUCTS].get(item.get("product_id"))
    if product and data.quantity > product.get("stock_quantity", 0):
        return f"Insufficient stock. Only {product.get('stock_quantity', 0)} available."
    
    item["quantity"] = data.quantity
    item["updated_at"] = datetime.utcnow()
    
    return get_cart(store, item.get("session_id"))


def remove_cart_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    """Remove item from cart. Returns updated cart or None if not found."""
    item = store[CART_ITEMS].get(item_id)
    if not item:
        return None
    
    session_id = item.get("session_id")
    del store[CART_ITEMS][item_id]
    
    return get_cart(store, session_id)


def clear_cart(store: dict[str, Any], session_id: str) -> None:
    """Clear all items from cart for a session."""
    items_to_remove = [
        item_id for item_id, item in store[CART_ITEMS].items()
        if item.get("session_id") == session_id
    ]
    for item_id in items_to_remove:
        del store[CART_ITEMS][item_id]


# Order functions
def get_orders(
    store: dict[str, Any],
    user_id: str,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    """Get orders for a user with optional status filter and pagination."""
    items = [o for o in store[ORDERS].values() if o.get("user_id") == user_id]
    
    if status:
        items = [o for o in items if o.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", ""), reverse=True)
    
    # Attach order items
    for order in items:
        order["items"] = [
            oi for oi in store[ORDER_ITEMS].values()
            if oi.get("order_id") == order["id"]
        ]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def create_order(
    store: dict[str, Any],
    data: OrderCreateRequest,
) -> Union[dict, str, None]:
    """Create order from cart. Returns order, error string, or None if cart empty."""
    # Get cart items
    cart_items = [
        item for item in store[CART_ITEMS].values()
        if item.get("session_id") == data.session_id
    ]
    
    if not cart_items:
        return None
    
    # Validate all products and stock
    for item in cart_items:
        product = store[PRODUCTS].get(item.get("product_id"))
        if not product:
            return f"Product {item.get('product_id')} not found"
        if item.get("quantity", 0) > product.get("stock_quantity", 0):
            return f"Insufficient stock for {product.get('name')}. Only {product.get('stock_quantity', 0)} available."
    
    # Calculate totals
    subtotal = 0.0
    order_items_data = []
    for item in cart_items:
        product = store[PRODUCTS].get(item.get("product_id"))
        item_subtotal = round(item.get("unit_price", product.get("price", 0)) * item.get("quantity", 0), 2)
        subtotal += item_subtotal
        order_items_data.append({
            "product_id": item.get("product_id"),
            "product_name": item.get("product_name", product.get("name", "")),
            "product_image": item.get("product_image", product.get("image_url", "")),
            "unit_price": item.get("unit_price", product.get("price", 0)),
            "quantity": item.get("quantity", 0),
            "selected_size": item.get("selected_size"),
            "selected_color": item.get("selected_color"),
            "subtotal": item_subtotal,
        })
    
    subtotal = round(subtotal, 2)
    tax = round(subtotal * 0.08, 2)
    shipping = 0.0 if subtotal >= 50 else 5.99
    total = round(subtotal + tax + shipping, 2)
    
    now = datetime.utcnow()
    order_id = str(uuid.uuid4())
    order_number = _next_order_number(store)
    
    order = {
        "id": order_id,
        "order_number": order_number,
        "user_id": data.user_id,
        "status": "pending",
        "subtotal": subtotal,
        "tax": tax,
        "shipping": shipping,
        "total": total,
        "shipping_address": data.shipping_address.model_dump(),
        "billing_address": data.billing_address.model_dump(),
        "payment_method": data.payment_method,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[ORDERS][order_id] = order
    
    # Create order items and decrement stock
    created_order_items = []
    for oi_data in order_items_data:
        oi_id = str(uuid.uuid4())
        order_item = {
            "id": oi_id,
            "order_id": order_id,
            **oi_data,
        }
        store[ORDER_ITEMS][oi_id] = order_item
        created_order_items.append(order_item)
        
        # Decrement product stock
        product = store[PRODUCTS].get(oi_data["product_id"])
        if product:
            product["stock_quantity"] = max(0, product.get("stock_quantity", 0) - oi_data["quantity"])
            product["updated_at"] = now
    
    # Clear cart
    clear_cart(store, data.session_id)
    
    # Return order with items
    order["items"] = created_order_items
    return order


def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    """Get order by ID with items."""
    order = store[ORDERS].get(order_id)
    if not order:
        return None
    
    order_copy = dict(order)
    order_copy["items"] = [
        oi for oi in store[ORDER_ITEMS].values()
        if oi.get("order_id") == order_id
    ]
    return order_copy


def cancel_order(store: dict[str, Any], order_id: str) -> Union[dict, str, None]:
    """Cancel an order. Returns order, error string, or None if not found."""
    order = store[ORDERS].get(order_id)
    if not order:
        return None
    
    if order.get("status") not in ("pending", "confirmed"):
        return f"Cannot cancel order with status '{order.get('status')}'. Only pending or confirmed orders can be cancelled."
    
    now = datetime.utcnow()
    
    # Restore stock
    order_items = [
        oi for oi in store[ORDER_ITEMS].values()
        if oi.get("order_id") == order_id
    ]
    for oi in order_items:
        product = store[PRODUCTS].get(oi.get("product_id"))
        if product:
            product["stock_quantity"] = product.get("stock_quantity", 0) + oi.get("quantity", 0)
            product["updated_at"] = now
    
    order["status"] = "cancelled"
    order["updated_at"] = now
    
    order_copy = dict(order)
    order_copy["items"] = order_items
    return order_copy


# User functions
def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user by ID."""
    return store[USERS].get(user_id)


def create_user(store: dict[str, Any], data: dict) -> dict:
    """Create a new user."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS][record_id] = record
    return record


def update_user(
    store: dict[str, Any],
    user_id: str,
    data: UserUpdateRequest,
) -> Optional[dict]:
    """Update user profile. Returns user or None if not found."""
    user = store[USERS].get(user_id)
    if not user:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Convert nested models to dicts
    if "default_shipping_address" in update_data and update_data["default_shipping_address"]:
        if hasattr(update_data["default_shipping_address"], "model_dump"):
            update_data["default_shipping_address"] = update_data["default_shipping_address"].model_dump()
    if "default_billing_address" in update_data and update_data["default_billing_address"]:
        if hasattr(update_data["default_billing_address"], "model_dump"):
            update_data["default_billing_address"] = update_data["default_billing_address"].model_dump()
    
    for field, value in update_data.items():
        user[field] = value
    
    user["updated_at"] = datetime.utcnow()
    return user


# Category functions
def get_categories(store: dict[str, Any]) -> dict:
    """Get all categories with product counts."""
    categories = []
    for cat in store[CATEGORIES].values():
        cat_copy = dict(cat)
        # Count products in this category
        cat_slug = cat.get("slug", "")
        product_count = sum(
            1 for p in store[PRODUCTS].values()
            if p.get("category") == cat_slug
        )
        cat_copy["product_count"] = product_count
        categories.append(cat_copy)
    
    return {"items": categories}


def create_category(store: dict[str, Any], data: dict) -> dict:
    """Create a new category."""
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        **data,
    }
    store[CATEGORIES][record_id] = record
    return record


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[PRODUCTS]:
        return  # Already seeded
    
    # Seed categories
    categories_data = [
        {"name": "Electronics", "slug": "electronics", "image_url": "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400"},
        {"name": "Clothing", "slug": "clothing", "image_url": "https://images.unsplash.com/photo-1445205170230-053b83016050?w=400"},
        {"name": "Home", "slug": "home", "image_url": "https://images.unsplash.com/photo-1484101403633-562f891dc89a?w=400"},
        {"name": "Sports", "slug": "sports", "image_url": "https://images.unsplash.com/photo-1461896836934- voices56489e5?w=400"},
        {"name": "Beauty", "slug": "beauty", "image_url": "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400"},
    ]
    for cat_data in categories_data:
        create_category(store, cat_data)
    
    # Seed products
    products_data = [
        {
            "name": "Wireless Bluetooth Headphones",
            "description": "Premium noise-cancelling wireless headphones with 30-hour battery life and crystal-clear sound quality.",
            "price": 149.99,
            "original_price": 199.99,
            "category": "electronics",
            "image_url": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400",
            "images": ["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400"],
            "sizes": None,
            "colors": ["Black", "White", "Navy Blue"],
            "stock_quantity": 50,
            "is_featured": True,
            "rating": 4.5,
            "review_count": 128,
        },
        {
            "name": "Smart Watch Pro",
            "description": "Advanced fitness tracking smartwatch with heart rate monitoring, GPS, and water resistance up to 50 meters.",
            "price": 299.99,
            "original_price": None,
            "category": "electronics",
            "image_url": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400",
            "images": ["https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400"],
            "sizes": None,
            "colors": ["Black", "Silver", "Rose Gold"],
            "stock_quantity": 35,
            "is_featured": True,
            "rating": 4.8,
            "review_count": 256,
        },
        {
            "name": "Men's Classic Cotton T-Shirt",
            "description": "Soft, breathable 100% organic cotton t-shirt. Perfect for everyday wear with a relaxed fit.",
            "price": 29.99,
            "original_price": 39.99,
            "category": "clothing",
            "image_url": "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400",
            "images": ["https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400"],
            "sizes": ["S", "M", "L", "XL", "XXL"],
            "colors": ["White", "Black", "Navy", "Gray"],
            "stock_quantity": 200,
            "is_featured": False,
            "rating": 4.3,
            "review_count": 89,
        },
        {
            "name": "Women's Running Shoes",
            "description": "Lightweight and responsive running shoes with cushioned midsole and breathable mesh upper.",
            "price": 119.99,
            "original_price": 149.99,
            "category": "sports",
            "image_url": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400",
            "images": ["https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400"],
            "sizes": ["S", "M", "L", "XL"],
            "colors": ["Pink", "Black", "White"],
            "stock_quantity": 75,
            "is_featured": True,
            "rating": 4.6,
            "review_count": 312,
        },
        {
            "name": "Luxury Skincare Set",
            "description": "Complete skincare routine with cleanser, toner, serum, and moisturizer. Suitable for all skin types.",
            "price": 89.99,
            "original_price": 129.99,
            "category": "beauty",
            "image_url": "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=400",
            "images": ["https://images.unsplash.com/photo-1556228720-195a672e8a03?w=400"],
            "sizes": None,
            "colors": None,
            "stock_quantity": 40,
            "is_featured": True,
            "rating": 4.7,
            "review_count": 178,
        },
        {
            "name": "Modern Table Lamp",
            "description": "Minimalist LED table lamp with adjustable brightness and USB charging port. Perfect for home office.",
            "price": 59.99,
            "original_price": None,
            "category": "home",
            "image_url": "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=400",
            "images": ["https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=400"],
            "sizes": None,
            "colors": ["White", "Black", "Wood"],
            "stock_quantity": 60,
            "is_featured": False,
            "rating": 4.2,
            "review_count": 67,
        },
        {
            "name": "Yoga Mat Premium",
            "description": "Extra thick, non-slip yoga mat with carrying strap. Eco-friendly TPE material.",
            "price": 45.99,
            "original_price": 59.99,
            "category": "sports",
            "image_url": "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=400",
            "images": ["https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=400"],
            "sizes": None,
            "colors": ["Purple", "Blue", "Green", "Pink"],
            "stock_quantity": 100,
            "is_featured": True,
            "rating": 4.4,
            "review_count": 203,
        },
        {
            "name": "Portable Bluetooth Speaker",
            "description": "Waterproof portable speaker with 360-degree sound and 20-hour battery life.",
            "price": 79.99,
            "original_price": 99.99,
            "category": "electronics",
            "image_url": "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400",
            "images": ["https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400"],
            "sizes": None,
            "colors": ["Black", "Red", "Blue"],
            "stock_quantity": 80,
            "is_featured": True,
            "rating": 4.5,
            "review_count": 145,
        },
    ]
    for prod_data in products_data:
        create_product(store, prod_data)
    
    # Seed banners
    banners_data = [
        {
            "title": "Summer Sale",
            "subtitle": "Up to 50% off on selected items",
            "image_url": "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1200",
            "link_url": "/products?featured=true",
            "is_active": True,
            "display_order": 0,
        },
        {
            "title": "New Arrivals",
            "subtitle": "Check out our latest collection",
            "image_url": "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200",
            "link_url": "/products?sort_by=created_at&order=desc",
            "is_active": True,
            "display_order": 1,
        },
        {
            "title": "Free Shipping",
            "subtitle": "On orders over $50",
            "image_url": "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1200",
            "link_url": "/products",
            "is_active": True,
            "display_order": 2,
        },
    ]
    for banner_data in banners_data:
        create_banner(store, banner_data)
    
    # Seed users
    users_data = [
        {
            "email": "john.doe@example.com",
            "first_name": "John",
            "last_name": "Doe",
            "phone": "+1-555-123-4567",
            "default_shipping_address": {
                "full_name": "John Doe",
                "street": "123 Main Street",
                "city": "New York",
                "state": "NY",
                "postal_code": "10001",
                "country": "USA",
                "phone": "+1-555-123-4567",
            },
            "default_billing_address": {
                "full_name": "John Doe",
                "street": "123 Main Street",
                "city": "New York",
                "state": "NY",
                "postal_code": "10001",
                "country": "USA",
                "phone": "+1-555-123-4567",
            },
        },
        {
            "email": "jane.smith@example.com",
            "first_name": "Jane",
            "last_name": "Smith",
            "phone": "+1-555-987-6543",
            "default_shipping_address": None,
            "default_billing_address": None,
        },
        {
            "email": "mike.wilson@example.com",
            "first_name": "Mike",
            "last_name": "Wilson",
            "phone": None,
            "default_shipping_address": {
                "full_name": "Mike Wilson",
                "street": "456 Oak Avenue",
                "city": "Los Angeles",
                "state": "CA",
                "postal_code": "90001",
                "country": "USA",
                "phone": None,
            },
            "default_billing_address": None,
        },
    ]
    for user_data in users_data:
        create_user(store, user_data)