"""Core business logic using in-memory store."""
import uuid
import hashlib
import secrets
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    UserRegisterRequest,
    UserLoginRequest,
    UserProfileUpdateRequest,
    AddressCreateRequest,
    AddressUpdateRequest,
    CategoryCreateRequest,
    CategoryUpdateRequest,
    ProductCreateRequest,
    ProductUpdateRequest,
    CartItemAddRequest,
    CartItemUpdateRequest,
    CheckoutSessionRequest,
    OrderUpdateRequest,
)
from src.database import get_store


def _hash_password(password: str) -> str:
    """Hash a password using SHA-256."""
    return hashlib.sha256(password.encode()).hexdigest()


def _generate_token() -> str:
    """Generate a secure random token."""
    return secrets.token_urlsafe(32)


def _now() -> datetime:
    """Get current UTC datetime."""
    return datetime.utcnow()


def _next_order_number(store: dict[str, Any]) -> str:
    """Generate next order number as AJU-NNNNNN."""
    count = len(store["orders"])
    return f"AJU-{count + 1:06d}"


# User Functions
def register_user(store: dict[str, Any], data: UserRegisterRequest) -> dict:
    """Register a new user."""
    # Check email uniqueness
    for user in store["users"].values():
        if user["email"].lower() == data.email.lower():
            return {"error": "Email already registered"}
    
    user_id = str(uuid.uuid4())
    now = _now()
    
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "role": "customer",
        "created_at": now,
        "updated_at": now,
    }
    store["users"][user_id] = user
    
    access_token = _generate_token()
    refresh_token = _generate_token()
    
    store["refresh_tokens"][refresh_token] = {
        "user_id": user_id,
        "created_at": now,
    }
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "Bearer",
        "expires_in": 900,
        "user": {
            "id": user["id"],
            "email": user["email"],
            "first_name": user["first_name"],
            "last_name": user["last_name"],
            "role": user["role"],
            "created_at": user["created_at"],
            "updated_at": user["updated_at"],
        },
    }


def login_user(store: dict[str, Any], data: UserLoginRequest) -> dict:
    """Login user."""
    password_hash = _hash_password(data.password)
    
    for user in store["users"].values():
        if user["email"].lower() == data.email.lower() and user["password_hash"] == password_hash:
            access_token = _generate_token()
            refresh_token = _generate_token()
            now = _now()
            
            store["refresh_tokens"][refresh_token] = {
                "user_id": user["id"],
                "created_at": now,
            }
            
            return {
                "access_token": access_token,
                "refresh_token": refresh_token,
                "token_type": "Bearer",
                "expires_in": 900,
                "user": {
                    "id": user["id"],
                    "email": user["email"],
                    "first_name": user["first_name"],
                    "last_name": user["last_name"],
                    "role": user["role"],
                    "created_at": user["created_at"],
                    "updated_at": user["updated_at"],
                },
            }
    
    return {"error": "Invalid email or password"}


def request_password_reset(store: dict[str, Any], email: str) -> None:
    """Request password reset email."""
    for user in store["users"].values():
        if user["email"].lower() == email.lower():
            token = _generate_token()
            store["password_reset_tokens"][token] = {
                "user_id": user["id"],
                "created_at": _now(),
            }
            break


def get_user_profile(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user profile."""
    user = store["users"].get(user_id)
    if not user:
        return None
    return {
        "id": user["id"],
        "email": user["email"],
        "first_name": user["first_name"],
        "last_name": user["last_name"],
        "role": user["role"],
        "created_at": user["created_at"],
        "updated_at": user["updated_at"],
    }


def update_user_profile(store: dict[str, Any], user_id: str, data: UserProfileUpdateRequest) -> Optional[dict]:
    """Update user profile."""
    user = store["users"].get(user_id)
    if not user:
        return None
    
    if data.new_password:
        if not data.current_password:
            return {"error": "Current password required to change password"}
        if user["password_hash"] != _hash_password(data.current_password):
            return {"error": "Current password is incorrect"}
        user["password_hash"] = _hash_password(data.new_password)
    
    if data.first_name is not None:
        user["first_name"] = data.first_name
    if data.last_name is not None:
        user["last_name"] = data.last_name
    
    user["updated_at"] = _now()
    
    return {
        "id": user["id"],
        "email": user["email"],
        "first_name": user["first_name"],
        "last_name": user["last_name"],
        "role": user["role"],
        "created_at": user["created_at"],
        "updated_at": user["updated_at"],
    }


# Address Functions
def list_user_addresses(store: dict[str, Any], user_id: str) -> list:
    """List user's addresses."""
    return [addr for addr in store["addresses"].values() if addr["user_id"] == user_id]


def create_user_address(store: dict[str, Any], user_id: str, data: AddressCreateRequest) -> dict:
    """Create a new address."""
    address_id = str(uuid.uuid4())
    now = _now()
    
    if data.is_default:
        for addr in store["addresses"].values():
            if addr["user_id"] == user_id:
                addr["is_default"] = False
    
    address = {
        "id": address_id,
        "user_id": user_id,
        "label": data.label,
        "address_line1": data.address_line1,
        "address_line2": data.address_line2,
        "city": data.city,
        "state": data.state,
        "postal_code": data.postal_code,
        "country": data.country,
        "is_default": data.is_default,
        "created_at": now,
        "updated_at": now,
    }
    store["addresses"][address_id] = address
    return address


def update_user_address(store: dict[str, Any], user_id: str, address_id: str, data: AddressUpdateRequest) -> Optional[dict]:
    """Update an address."""
    address = store["addresses"].get(address_id)
    if not address or address["user_id"] != user_id:
        return None
    
    if data.is_default:
        for addr in store["addresses"].values():
            if addr["user_id"] == user_id:
                addr["is_default"] = False
    
    for field, value in data.model_dump(exclude_unset=True).items():
        address[field] = value
    
    address["updated_at"] = _now()
    return address


def delete_user_address(store: dict[str, Any], user_id: str, address_id: str) -> bool:
    """Delete an address."""
    address = store["addresses"].get(address_id)
    if not address or address["user_id"] != user_id:
        return False
    del store["addresses"][address_id]
    return True


# Category Functions
def list_categories(store: dict[str, Any], parent_id: Optional[str] = None) -> list:
    """List categories."""
    categories = list(store["categories"].values())
    if parent_id is not None:
        categories = [c for c in categories if c.get("parent_id") == parent_id]
    elif parent_id is None:
        pass
    return categories


def create_category(store: dict[str, Any], data: CategoryCreateRequest) -> dict:
    """Create a new category."""
    for cat in store["categories"].values():
        if cat["slug"] == data.slug:
            return {"error": "Category slug already exists"}
    
    if data.parent_id:
        if data.parent_id not in store["categories"]:
            return {"error": "Parent category not found"}
    
    category_id = str(uuid.uuid4())
    now = _now()
    
    category = {
        "id": category_id,
        "name": data.name,
        "slug": data.slug,
        "description": data.description,
        "parent_id": data.parent_id,
        "image_url": data.image_url,
        "created_at": now,
        "updated_at": now,
    }
    store["categories"][category_id] = category
    return category


def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    """Get category by ID."""
    return store["categories"].get(category_id)


def update_category(store: dict[str, Any], category_id: str, data: CategoryUpdateRequest) -> Optional[dict]:
    """Update category."""
    category = store["categories"].get(category_id)
    if not category:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "slug" in update_data:
        for cat in store["categories"].values():
            if cat["slug"] == update_data["slug"] and cat["id"] != category_id:
                return {"error": "Category slug already exists"}
    
    if "parent_id" in update_data and update_data["parent_id"]:
        if update_data["parent_id"] not in store["categories"]:
            return {"error": "Parent category not found"}
        if update_data["parent_id"] == category_id:
            return {"error": "Category cannot be its own parent"}
    
    for field, value in update_data.items():
        category[field] = value
    
    category["updated_at"] = _now()
    return category


def delete_category(store: dict[str, Any], category_id: str) -> bool:
    """Delete category."""
    if category_id not in store["categories"]:
        return False
    
    for product in store["products"].values():
        if product["category_id"] == category_id:
            return False
    
    for cat in store["categories"].values():
        if cat.get("parent_id") == category_id:
            return False
    
    del store["categories"][category_id]
    return True


# Product Functions
def list_products(
    store: dict[str, Any],
    search: Optional[str] = None,
    category_id: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    min_rating: Optional[float] = None,
    in_stock: Optional[bool] = None,
    sort_by: Optional[str] = None,
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List products with filtering, sorting, and pagination."""
    items = [p for p in store["products"].values() if p.get("is_active", True)]
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in (i.get("description") or "").lower()
        ]
    
    if category_id:
        items = [i for i in items if i.get("category_id") == category_id]
    
    if min_price is not None:
        items = [i for i in items if i.get("price", 0) >= min_price]
    
    if max_price is not None:
        items = [i for i in items if i.get("price", 0) <= max_price]
    
    if min_rating is not None:
        items = [i for i in items if i.get("rating", 0) >= min_rating]
    
    if in_stock:
        items = [i for i in items if i.get("stock_quantity", 0) > 0]
    
    if sort_by:
        reverse = order == "desc"
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for p in paginated:
        category = store["categories"].get(p.get("category_id"))
        category_name = category["name"] if category else "Unknown"
        result_items.append({
            **p,
            "category_name": category_name,
        })
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def create_product(store: dict[str, Any], data: ProductCreateRequest) -> dict:
    """Create a new product."""
    if data.category_id not in store["categories"]:
        return {"error": "Category not found"}
    
    for prod in store["products"].values():
        if prod["slug"] == data.slug:
            return {"error": "Product slug already exists"}
    
    if data.sku:
        for prod in store["products"].values():
            if prod.get("sku") == data.sku:
                return {"error": "SKU already exists"}
    
    product_id = str(uuid.uuid4())
    now = _now()
    
    category = store["categories"].get(data.category_id)
    category_name = category["name"] if category else "Unknown"
    
    product = {
        "id": product_id,
        "name": data.name,
        "slug": data.slug,
        "description": data.description,
        "specifications": data.specifications,
        "price": data.price,
        "compare_at_price": data.compare_at_price,
        "category_id": data.category_id,
        "category_name": category_name,
        "stock_quantity": data.stock_quantity,
        "sku": data.sku,
        "images": data.images or [],
        "rating": 0,
        "review_count": 0,
        "is_active": data.is_active,
        "seller_id": None,
        "created_at": now,
        "updated_at": now,
    }
    store["products"][product_id] = product
    return product


def get_product(store: dict[str, Any], product_id: str) -> Optional[dict]:
    """Get product by ID."""
    product = store["products"].get(product_id)
    if not product:
        return None
    
    category = store["categories"].get(product.get("category_id"))
    category_name = category["name"] if category else "Unknown"
    
    return {
        **product,
        "category_name": category_name,
    }


def update_product(store: dict[str, Any], product_id: str, data: ProductUpdateRequest) -> Optional[dict]:
    """Update product."""
    product = store["products"].get(product_id)
    if not product:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "slug" in update_data:
        for prod in store["products"].values():
            if prod["slug"] == update_data["slug"] and prod["id"] != product_id:
                return {"error": "Product slug already exists"}
    
    if "category_id" in update_data:
        if update_data["category_id"] not in store["categories"]:
            return {"error": "Category not found"}
    
    for field, value in update_data.items():
        product[field] = value
    
    if "category_id" in update_data:
        category = store["categories"].get(update_data["category_id"])
        product["category_name"] = category["name"] if category else "Unknown"
    
    product["updated_at"] = _now()
    
    category = store["categories"].get(product.get("category_id"))
    return {
        **product,
        "category_name": category["name"] if category else "Unknown",
    }


def delete_product(store: dict[str, Any], product_id: str) -> bool:
    """Delete product."""
    if product_id not in store["products"]:
        return False
    
    product = store["products"][product_id]
    product["is_active"] = False
    product["updated_at"] = _now()
    return True


def get_search_suggestions(store: dict[str, Any], query: str) -> list:
    """Get autocomplete suggestions for product search."""
    query_lower = query.lower()
    suggestions = []
    
    for product in store["products"].values():
        if product.get("is_active", True):
            name = product.get("name", "")
            if name.lower().startswith(query_lower):
                suggestions.append(name)
    
    return suggestions[:10]


# Cart Functions
def _get_or_create_cart(store: dict[str, Any], user_id: str) -> dict:
    """Get or create a cart for the user."""
    for cart in store["carts"].values():
        if cart.get("user_id") == user_id:
            return cart
    
    cart_id = str(uuid.uuid4())
    now = _now()
    cart = {
        "id": cart_id,
        "user_id": user_id,
        "session_id": None,
        "created_at": now,
        "updated_at": now,
    }
    store["carts"][cart_id] = cart
    return cart


def _calculate_cart_totals(store: dict[str, Any], cart_id: str) -> dict:
    """Calculate cart totals."""
    cart_items = [item for item in store["cart_items"].values() if item["cart_id"] == cart_id]
    
    items = []
    subtotal = 0
    item_count = 0
    
    for item in cart_items:
        product = store["products"].get(item["product_id"])
        if product:
            item_subtotal = product["price"] * item["quantity"]
            subtotal += item_subtotal
            item_count += item["quantity"]
            
            items.append({
                "id": item["id"],
                "product_id": item["product_id"],
                "product_name": product["name"],
                "product_image": product["images"][0] if product.get("images") else None,
                "unit_price": product["price"],
                "quantity": item["quantity"],
                "subtotal": item_subtotal,
                "stock_available": product.get("stock_quantity", 0),
            })
    
    tax_estimate = subtotal * 0.08
    shipping_estimate = 0 if subtotal > 50 else 5.99
    total = subtotal + tax_estimate + shipping_estimate
    
    cart = store["carts"].get(cart_id, {})
    
    return {
        "id": cart.get("id", cart_id),
        "items": items,
        "item_count": item_count,
        "subtotal": round(subtotal, 2),
        "tax_estimate": round(tax_estimate, 2),
        "shipping_estimate": round(shipping_estimate, 2),
        "total": round(total, 2),
    }


def get_cart(store: dict[str, Any], user_id: str) -> dict:
    """Get current user's cart."""
    cart = _get_or_create_cart(store, user_id)
    return _calculate_cart_totals(store, cart["id"])


def add_cart_item(store: dict[str, Any], user_id: str, data: CartItemAddRequest) -> dict:
    """Add item to cart."""
    product = store["products"].get(data.product_id)
    if not product:
        return {"error": "Product not found"}
    
    if not product.get("is_active", True):
        return {"error": "Product is not available"}
    
    if product.get("stock_quantity", 0) < data.quantity:
        return {"error": "Insufficient stock"}
    
    cart = _get_or_create_cart(store, user_id)
    
    existing_item = None
    for item in store["cart_items"].values():
        if item["cart_id"] == cart["id"] and item["product_id"] == data.product_id:
            existing_item = item
            break
    
    if existing_item:
        new_quantity = existing_item["quantity"] + data.quantity
        if new_quantity > 99:
            return {"error": "Maximum quantity per item is 99"}
        if product.get("stock_quantity", 0) < new_quantity:
            return {"error": "Insufficient stock"}
        existing_item["quantity"] = new_quantity
        existing_item["updated_at"] = _now()
    else:
        item_id = str(uuid.uuid4())
        now = _now()
        cart_item = {
            "id": item_id,
            "cart_id": cart["id"],
            "product_id": data.product_id,
            "quantity": data.quantity,
            "created_at": now,
            "updated_at": now,
        }
        store["cart_items"][item_id] = cart_item
    
    cart["updated_at"] = _now()
    
    return _calculate_cart_totals(store, cart["id"])


def update_cart_item(store: dict[str, Any], user_id: str, item_id: str, data: CartItemUpdateRequest) -> Optional[dict]:
    """Update cart item quantity."""
    cart = _get_or_create_cart(store, user_id)
    
    item = store["cart_items"].get(item_id)
    if not item or item["cart_id"] != cart["id"]:
        return None
    
    product = store["products"].get(item["product_id"])
    if not product:
        return {"error": "Product not found"}
    
    if product.get("stock_quantity", 0) < data.quantity:
        return {"error": "Insufficient stock"}
    
    item["quantity"] = data.quantity
    item["updated_at"] = _now()
    cart["updated_at"] = _now()
    
    return _calculate_cart_totals(store, cart["id"])


def remove_cart_item(store: dict[str, Any], user_id: str, item_id: str) -> bool:
    """Remove item from cart."""
    cart = _get_or_create_cart(store, user_id)
    
    item = store["cart_items"].get(item_id)
    if not item or item["cart_id"] != cart["id"]:
        return False
    
    del store["cart_items"][item_id]
    cart["updated_at"] = _now()
    return True


def clear_cart(store: dict[str, Any], user_id: str) -> None:
    """Clear all items from cart."""
    cart = _get_or_create_cart(store, user_id)
    
    items_to_delete = [
        item_id for item_id, item in store["cart_items"].items()
        if item["cart_id"] == cart["id"]
    ]
    
    for item_id in items_to_delete:
        del store["cart_items"][item_id]
    
    cart["updated_at"] = _now()


# Checkout Functions
def create_checkout_session(store: dict[str, Any], user_id: str, data: CheckoutSessionRequest) -> dict:
    """Create Stripe checkout session."""
    cart = _get_or_create_cart(store, user_id)
    cart_data = _calculate_cart_totals(store, cart["id"])
    
    if not cart_data["items"]:
        return {"error": "Cart is empty"}
    
    shipping_address = store["addresses"].get(data.shipping_address_id)
    if not shipping_address:
        return {"error": "Shipping address not found"}
    
    billing_address = None
    if data.billing_address_id:
        billing_address = store["addresses"].get(data.billing_address_id)
        if not billing_address:
            return {"error": "Billing address not found"}
    
    for item in cart_data["items"]:
        product = store["products"].get(item["product_id"])
        if not product:
            return {"error": f"Product {item['product_name']} not found"}
        if product.get("stock_quantity", 0) < item["quantity"]:
            return {"error": f"Insufficient stock for {item['product_name']}"}
    
    order_id = str(uuid.uuid4())
    order_number = _next_order_number(store)
    now = _now()
    
    user = store["users"].get(user_id)
    customer_email = data.email or (user["email"] if user else "guest@example.com")
    
    order = {
        "id": order_id,
        "order_number": order_number,
        "user_id": user_id if user else None,
        "customer_email": customer_email,
        "status": "pending",
        "subtotal": cart_data["subtotal"],
        "tax_amount": cart_data["tax_estimate"],
        "shipping_amount": cart_data["shipping_estimate"],
        "total_amount": cart_data["total"],
        "shipping_address_snapshot": {**shipping_address},
        "billing_address_snapshot": {**billing_address} if billing_address else None,
        "tracking_number": None,
        "stripe_session_id": f"cs_{secrets.token_hex(16)}",
        "paid_at": None,
        "shipped_at": None,
        "delivered_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["orders"][order_id] = order
    
    for item in cart_data["items"]:
        product = store["products"].get(item["product_id"])
        order_item_id = str(uuid.uuid4())
        order_item = {
            "id": order_item_id,
            "order_id": order_id,
            "product_id": item["product_id"],
            "product_name_snapshot": item["product_name"],
            "product_image_snapshot": item["product_image"],
            "sku_snapshot": product.get("sku") if product else None,
            "unit_price": item["unit_price"],
            "quantity": item["quantity"],
            "subtotal": item["subtotal"],
            "created_at": now,
        }
        store["order_items"][order_item_id] = order_item
        
        if product:
            product["stock_quantity"] = max(0, product.get("stock_quantity", 0) - item["quantity"])
    
    clear_cart(store, user_id)
    
    return {
        "session_id": order["stripe_session_id"],
        "checkout_url": f"https://checkout.stripe.com/pay/{order['stripe_session_id']}",
        "order_id": order_id,
    }


def handle_stripe_webhook(store: dict[str, Any], payload: dict) -> dict:
    """Handle Stripe webhook events."""
    event_type = payload.get("type")
    
    if event_type == "checkout.session.completed":
        session_id = payload.get("data", {}).get("object", {}).get("id")
        
        for order in store["orders"].values():
            if order.get("stripe_session_id") == session_id:
                now = _now()
                order["status"] = "paid"
                order["paid_at"] = now
                order["updated_at"] = now
                break
    
    elif event_type == "checkout.session.expired":
        session_id = payload.get("data", {}).get("object", {}).get("id")
        
        for order in store["orders"].values():
            if order.get("stripe_session_id") == session_id and order["status"] == "pending":
                now = _now()
                order["status"] = "cancelled"
                order["updated_at"] = now
                
                for order_item in store["order_items"].values():
                    if order_item["order_id"] == order["id"]:
                        product = store["products"].get(order_item["product_id"])
                        if product:
                            product["stock_quantity"] = product.get("stock_quantity", 0) + order_item["quantity"]
                break
    
    return {"received": True}


# Order Functions
def _build_order_response(store: dict[str, Any], order: dict) -> dict:
    """Build order response with items and addresses."""
    order_items = [
        item for item in store["order_items"].values()
        if item["order_id"] == order["id"]
    ]
    
    items = [
        {
            "id": item["id"],
            "product_id": item["product_id"],
            "product_name": item["product_name_snapshot"],
            "product_image": item.get("product_image_snapshot"),
            "sku": item.get("sku_snapshot"),
            "unit_price": item["unit_price"],
            "quantity": item["quantity"],
            "subtotal": item["subtotal"],
        }
        for item in order_items
    ]
    
    shipping_snapshot = order.get("shipping_address_snapshot", {})
    shipping_address = {
        "id": shipping_snapshot.get("id", ""),
        "user_id": shipping_snapshot.get("user_id", ""),
        "label": shipping_snapshot.get("label"),
        "address_line1": shipping_snapshot.get("address_line1", ""),
        "address_line2": shipping_snapshot.get("address_line2"),
        "city": shipping_snapshot.get("city", ""),
        "state": shipping_snapshot.get("state", ""),
        "postal_code": shipping_snapshot.get("postal_code", ""),
        "country": shipping_snapshot.get("country", ""),
        "is_default": shipping_snapshot.get("is_default", False),
        "created_at": shipping_snapshot.get("created_at", order["created_at"]),
        "updated_at": shipping_snapshot.get("updated_at", order["updated_at"]),
    }
    
    billing_address = None
    billing_snapshot = order.get("billing_address_snapshot")
    if billing_snapshot:
        billing_address = {
            "id": billing_snapshot.get("id", ""),
            "user_id": billing_snapshot.get("user_id", ""),
            "label": billing_snapshot.get("label"),
            "address_line1": billing_snapshot.get("address_line1", ""),
            "address_line2": billing_snapshot.get("address_line2"),
            "city": billing_snapshot.get("city", ""),
            "state": billing_snapshot.get("state", ""),
            "postal_code": billing_snapshot.get("postal_code", ""),
            "country": billing_snapshot.get("country", ""),
            "is_default": billing_snapshot.get("is_default", False),
            "created_at": billing_snapshot.get("created_at", order["created_at"]),
            "updated_at": billing_snapshot.get("updated_at", order["updated_at"]),
        }
    
    return {
        "id": order["id"],
        "order_number": order["order_number"],
        "user_id": order.get("user_id"),
        "customer_email": order["customer_email"],
        "status": order["status"],
        "items": items,
        "subtotal": order["subtotal"],
        "tax_amount": order["tax_amount"],
        "shipping_amount": order["shipping_amount"],
        "total_amount": order["total_amount"],
        "shipping_address": shipping_address,
        "billing_address": billing_address,
        "tracking_number": order.get("tracking_number"),
        "stripe_session_id": order.get("stripe_session_id"),
        "paid_at": order.get("paid_at"),
        "shipped_at": order.get("shipped_at"),
        "delivered_at": order.get("delivered_at"),
        "created_at": order["created_at"],
        "updated_at": order["updated_at"],
    }


def list_orders(
    store: dict[str, Any],
    user_id: str,
    status: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List orders."""
    user = store["users"].get(user_id)
    is_admin = user and user.get("role") == "admin"
    
    orders = list(store["orders"].values())
    
    if not is_admin:
        orders = [o for o in orders if o.get("user_id") == user_id]
    
    if status:
        orders = [o for o in orders if o["status"] == status]
    
    if search:
        search_lower = search.lower()
        orders = [
            o for o in orders
            if search_lower in o.get("order_number", "").lower()
            or search_lower in o.get("customer_email", "").lower()
        ]
    
    orders.sort(key=lambda o: o.get("created_at", ""), reverse=True)
    
    total = len(orders)
    start = (page - 1) * page_size
    paginated = orders[start:start + page_size]
    
    items = [_build_order_response(store, o) for o in paginated]
    
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    """Get order by ID."""
    order = store["orders"].get(order_id)
    if not order:
        return None
    return _build_order_response(store, order)


def update_order(store: dict[str, Any], order_id: str, data: OrderUpdateRequest) -> Optional[dict]:
    """Update order status."""
    order = store["orders"].get(order_id)
    if not order:
        return None
    
    now = _now()
    
    if data.status is not None:
        order["status"] = data.status
        if data.status == "shipped":
            order["shipped_at"] = now
        elif data.status == "delivered":
            order["delivered_at"] = now
    
    if data.tracking_number is not None:
        order["tracking_number"] = data.tracking_number
    
    order["updated_at"] = now
    
    return _build_order_response(store, order)


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["users"]:
        return
    
    now = _now()
    
    admin_id = str(uuid.uuid4())
    store["users"][admin_id] = {
        "id": admin_id,
        "email": "admin@ajushopping.com",
        "password_hash": _hash_password("admin123"),
        "first_name": "Admin",
        "last_name": "User",
        "role": "admin",
        "created_at": now,
        "updated_at": now,
    }
    
    default_user_id = "default_user"
    store["users"][default_user_id] = {
        "id": default_user_id,
        "email": "john.doe@example.com",
        "password_hash": _hash_password("password123"),
        "first_name": "John",
        "last_name": "Doe",
        "role": "customer",
        "created_at": now,
        "updated_at": now,
    }
    
    customer2_id = str(uuid.uuid4())
    store["users"][customer2_id] = {
        "id": customer2_id,
        "email": "jane.smith@example.com",
        "password_hash": _hash_password("password123"),
        "first_name": "Jane",
        "last_name": "Smith",
        "role": "customer",
        "created_at": now,
        "updated_at": now,
    }
    
    address1_id = str(uuid.uuid4())
    store["addresses"][address1_id] = {
        "id": address1_id,
        "user_id": default_user_id,
        "label": "Home",
        "address_line1": "123 Main Street",
        "address_line2": "Apt 4B",
        "city": "New York",
        "state": "NY",
        "postal_code": "10001",
        "country": "United States",
        "is_default": True,
        "created_at": now,
        "updated_at": now,
    }
    
    address2_id = str(uuid.uuid4())
    store["addresses"][address2_id] = {
        "id": address2_id,
        "user_id": default_user_id,
        "label": "Office",
        "address_line1": "456 Business Ave",
        "address_line2": "Suite 100",
        "city": "New York",
        "state": "NY",
        "postal_code": "10002",
        "country": "United States",
        "is_default": False,
        "created_at": now,
        "updated_at": now,
    }
    
    electronics_id = str(uuid.uuid4())
    store["categories"][electronics_id] = {
        "id": electronics_id,
        "name": "Electronics",
        "slug": "electronics",
        "description": "Electronic devices and accessories",
        "parent_id": None,
        "image_url": "https://images.unsplash.com/photo-1498049794561-7780e7231661",
        "created_at": now,
        "updated_at": now,
    }
    
    phones_id = str(uuid.uuid4())
    store["categories"][phones_id] = {
        "id": phones_id,
        "name": "Smartphones",
        "slug": "smartphones",
        "description": "Mobile phones and smartphones",
        "parent_id": electronics_id,
        "image_url": "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9",
        "created_at": now,
        "updated_at": now,
    }
    
    clothing_id = str(uuid.uuid4())
    store["categories"][clothing_id] = {
        "id": clothing_id,
        "name": "Clothing",
        "slug": "clothing",
        "description": "Men's and women's apparel",
        "parent_id": None,
        "image_url": "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f",
        "created_at": now,
        "updated_at": now,
    }
    
    home_id = str(uuid.uuid4())
    store["categories"][home_id] = {
        "id": home_id,
        "name": "Home & Garden",
        "slug": "home-garden",
        "description": "Home decor and garden supplies",
        "parent_id": None,
        "image_url": "https://images.unsplash.com/photo-1484101403633-562f891dc89a",
        "created_at": now,
        "updated_at": now,
    }
    
    product1_id = str(uuid.uuid4())
    store["products"][product1_id] = {
        "id": product1_id,
        "name": "iPhone 15 Pro",
        "slug": "iphone-15-pro",
        "description": "The latest iPhone with A17 Pro chip and titanium design. Features a 48MP camera system and USB-C connectivity.",
        "specifications": {
            "Display": "6.1-inch Super Retina XDR",
            "Chip": "A17 Pro",
            "Storage": "256GB",
            "Camera": "48MP Main + 12MP Ultra Wide + 12MP Telephoto",
        },
        "price": 999.00,
        "compare_at_price": 1099.00,
        "category_id": phones_id,
        "category_name": "Smartphones",
        "stock_quantity": 50,
        "sku": "APL-IP15P-256",
        "images": [
            "https://images.unsplash.com/photo-1695048133142-1a20484d2569",
            "https://images.unsplash.com/photo-1695048133142-1a20484d2570",
        ],
        "rating": 4.8,
        "review_count": 245,
        "is_active": True,
        "seller_id": None,
        "created_at": now,
        "updated_at": now,
    }
    
    product2_id = str(uuid.uuid4())
    store["products"][product2_id] = {
        "id": product2_id,
        "name": "Samsung Galaxy S24 Ultra",
        "slug": "samsung-galaxy-s24-ultra",
        "description": "Premium Android smartphone with S Pen and AI features. 200MP camera for stunning photography.",
        "specifications": {
            "Display": "6.8-inch Dynamic AMOLED 2X",
            "Chip": "Snapdragon 8 Gen 3",
            "Storage": "512GB",
            "Camera": "200MP Main + 12MP Ultra Wide + 50MP Telephoto",
        },
        "price": 1199.00,
        "compare_at_price": 1299.00,
        "category_id": phones_id,
        "category_name": "Smartphones",
        "stock_quantity": 35,
        "sku": "SAM-S24U-512",
        "images": [
            "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf",
        ],
        "rating": 4.7,
        "review_count": 189,
        "is_active": True,
        "seller_id": None,
        "created_at": now,
        "updated_at": now,
    }
    
    product3_id = str(uuid.uuid4())
    store["products"][product3_id] = {
        "id": product3_id,
        "name": "Classic Cotton T-Shirt",
        "slug": "classic-cotton-tshirt",
        "description": "Premium quality 100% organic cotton t-shirt. Available in multiple colors.",
        "specifications": {
            "Material": "100% Organic Cotton",
            "Fit": "Regular",
            "Care": "Machine washable",
        },
        "price": 29.99,
        "compare_at_price": None,
        "category_id": clothing_id,
        "category_name": "Clothing",
        "stock_quantity": 200,
        "sku": "CLO-TSH-001",
        "images": [
            "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab",
        ],
        "rating": 4.5,
        "review_count": 523,
        "is_active": True,
        "seller_id": None,
        "created_at": now,
        "updated_at": now,
    }
    
    product4_id = str(uuid.uuid4())
    store["products"][product4_id] = {
        "id": product4_id,
        "name": "Wireless Bluetooth Headphones",
        "slug": "wireless-bluetooth-headphones",
        "description": "Premium over-ear headphones with active noise cancellation. 30-hour battery life.",
        "specifications": {
            "Type": "Over-ear",
            "Connectivity": "Bluetooth 5.2",
            "Battery": "30 hours",
            "Noise Cancellation": "Active",
        },
        "price": 249.99,
        "compare_at_price": 299.99,
        "category_id": electronics_id,
        "category_name": "Electronics",
        "stock_quantity": 75,
        "sku": "ELC-HP-BT01",
        "images": [
            "https://images.unsplash.com/photo-1505740420928-5e560c06d30e",
        ],
        "rating": 4.6,
        "review_count": 342,
        "is_active": True,
        "seller_id": None,
        "created_at": now,
        "updated_at": now,
    }
    
    product5_id = str(uuid.uuid4())
    store["products"][product5_id] = {
        "id": product5_id,
        "name": "Indoor Plant Pot Set",
        "slug": "indoor-plant-pot-set",
        "description": "Set of 3 ceramic plant pots with bamboo trays. Perfect for succulents and small plants.",
        "specifications": {
            "Material": "Ceramic with bamboo tray",
            "Sizes": "4 inch, 5 inch, 6 inch",
            "Color": "White",
            "Drainage": "Yes",
        },
        "price": 34.99,
        "compare_at_price": 44.99,
        "category_id": home_id,
        "category_name": "Home & Garden",
        "stock_quantity": 120,
        "sku": "HOM-PPT-003",
        "images": [
            "https://images.unsplash.com/photo-1485955900006-10f4d324d411",
        ],
        "rating": 4.4,
        "review_count": 156,
        "is_active": True,
        "seller_id": None,
        "created_at": now,
        "updated_at": now,
    }