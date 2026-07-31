"""API route handlers."""
from typing import Any, Optional, List

from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    UserRegisterRequest,
    UserLoginRequest,
    UserProfileUpdateRequest,
    UserProfileResponse,
    AuthResponse,
    AddressCreateRequest,
    AddressUpdateRequest,
    AddressResponse,
    CategoryCreateRequest,
    CategoryUpdateRequest,
    CategoryResponse,
    ProductCreateRequest,
    ProductUpdateRequest,
    ProductResponse,
    ProductListResponse,
    CartItemAddRequest,
    CartItemUpdateRequest,
    CartResponse,
    CheckoutSessionRequest,
    CheckoutSessionResponse,
    OrderResponse,
    OrderListResponse,
    OrderUpdateRequest,
    PasswordResetRequest,
)
from src.services import core

router = APIRouter()


# Auth Routes
@router.post("/auth/register", response_model=AuthResponse, status_code=201)
def register_user(body: UserRegisterRequest, store: dict[str, Any] = Depends(get_store)):
    """Register a new user."""
    result = core.register_user(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/auth/login", response_model=AuthResponse)
def login_user(body: UserLoginRequest, store: dict[str, Any] = Depends(get_store)):
    """Login user."""
    result = core.login_user(store, body)
    if "error" in result:
        raise HTTPException(status_code=401, detail=result["error"])
    return result


@router.post("/auth/logout")
def logout_user(store: dict[str, Any] = Depends(get_store)):
    """Logout user."""
    return {"message": "Logged out successfully"}


@router.post("/auth/password-reset")
def request_password_reset(body: PasswordResetRequest, store: dict[str, Any] = Depends(get_store)):
    """Request password reset email."""
    core.request_password_reset(store, body.email)
    return {"message": "Password reset email sent"}


# Category Routes
@router.get("/categories", response_model=List[CategoryResponse])
def list_categories(
    parent_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    """List all categories."""
    return core.list_categories(store, parent_id=parent_id)


@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(body: CategoryCreateRequest, store: dict[str, Any] = Depends(get_store)):
    """Create a new category."""
    result = core.create_category(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/categories/{id}", response_model=CategoryResponse)
def get_category(id: str, store: dict[str, Any] = Depends(get_store)):
    """Get category by ID."""
    result = core.get_category(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Category not found")
    return result


@router.put("/categories/{id}", response_model=CategoryResponse)
def update_category(id: str, body: CategoryUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    """Update category."""
    result = core.update_category(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Category not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/categories/{id}", status_code=204)
def delete_category(id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete category."""
    result = core.delete_category(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Category not found")
    return None


# Product Routes
@router.get("/products", response_model=ProductListResponse)
def list_products(
    search: Optional[str] = Query(default=None, max_length=255),
    category_id: Optional[str] = Query(default=None),
    min_price: Optional[float] = Query(default=None, ge=0),
    max_price: Optional[float] = Query(default=None, ge=0),
    min_rating: Optional[float] = Query(default=None, ge=0, le=5),
    in_stock: Optional[bool] = Query(default=None),
    sort_by: Optional[str] = Query(default=None),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List products with filtering, sorting, and pagination."""
    return core.list_products(
        store,
        search=search,
        category_id=category_id,
        min_price=min_price,
        max_price=max_price,
        min_rating=min_rating,
        in_stock=in_stock,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/products", response_model=ProductResponse, status_code=201)
def create_product(body: ProductCreateRequest, store: dict[str, Any] = Depends(get_store)):
    """Create a new product (admin)."""
    result = core.create_product(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/products/search-suggestions", response_model=List[str])
def get_search_suggestions(
    q: str = Query(..., min_length=2, max_length=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get autocomplete suggestions for product search."""
    return core.get_search_suggestions(store, q)


@router.get("/products/{id}", response_model=ProductResponse)
def get_product(id: str, store: dict[str, Any] = Depends(get_store)):
    """Get product details."""
    result = core.get_product(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return result


@router.put("/products/{id}", response_model=ProductResponse)
def update_product(id: str, body: ProductUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    """Update product (admin)."""
    result = core.update_product(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Product not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/products/{id}", status_code=204)
def delete_product(id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete product (admin)."""
    result = core.delete_product(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Product not found")
    return None


# Cart Routes
@router.get("/cart", response_model=CartResponse)
def get_cart(store: dict[str, Any] = Depends(get_store)):
    """Get current user's cart."""
    return core.get_cart(store, user_id="default_user")


@router.delete("/cart", status_code=204)
def clear_cart(store: dict[str, Any] = Depends(get_store)):
    """Clear all items from cart."""
    core.clear_cart(store, user_id="default_user")
    return None


@router.post("/cart/items", response_model=CartResponse, status_code=201)
def add_cart_item(body: CartItemAddRequest, store: dict[str, Any] = Depends(get_store)):
    """Add item to cart."""
    result = core.add_cart_item(store, user_id="default_user", data=body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.put("/cart/items/{id}", response_model=CartResponse)
def update_cart_item(id: str, body: CartItemUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    """Update cart item quantity."""
    result = core.update_cart_item(store, user_id="default_user", item_id=id, data=body)
    if result is None:
        raise HTTPException(status_code=404, detail="Cart item not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/cart/items/{id}", status_code=204)
def remove_cart_item(id: str, store: dict[str, Any] = Depends(get_store)):
    """Remove item from cart."""
    result = core.remove_cart_item(store, user_id="default_user", item_id=id)
    if not result:
        raise HTTPException(status_code=404, detail="Cart item not found")
    return None


# Checkout Routes
@router.post("/checkout/session", response_model=CheckoutSessionResponse, status_code=201)
def create_checkout_session(body: CheckoutSessionRequest, store: dict[str, Any] = Depends(get_store)):
    """Create Stripe checkout session."""
    result = core.create_checkout_session(store, user_id="default_user", data=body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/checkout/webhook")
def handle_stripe_webhook(payload: dict[str, Any], store: dict[str, Any] = Depends(get_store)):
    """Handle Stripe webhook events."""
    result = core.handle_stripe_webhook(store, payload)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return {"received": True}


# Order Routes
@router.get("/orders", response_model=OrderListResponse)
def list_orders(
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List orders (admin: all orders, user: own orders)."""
    return core.list_orders(
        store,
        user_id="default_user",
        status=status,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.get("/orders/{id}", response_model=OrderResponse)
def get_order(id: str, store: dict[str, Any] = Depends(get_store)):
    """Get order details."""
    result = core.get_order(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Order not found")
    return result


@router.put("/orders/{id}", response_model=OrderResponse)
def update_order(id: str, body: OrderUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    """Update order status (admin)."""
    result = core.update_order(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Order not found")
    return result


# User Routes
@router.get("/users/profile", response_model=UserProfileResponse)
def get_user_profile(store: dict[str, Any] = Depends(get_store)):
    """Get current user's profile."""
    result = core.get_user_profile(store, user_id="default_user")
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/profile", response_model=UserProfileResponse)
def update_user_profile(body: UserProfileUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    """Update current user's profile."""
    result = core.update_user_profile(store, user_id="default_user", data=body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/users/addresses", response_model=List[AddressResponse])
def list_user_addresses(store: dict[str, Any] = Depends(get_store)):
    """List user's saved addresses."""
    return core.list_user_addresses(store, user_id="default_user")


@router.post("/users/addresses", response_model=AddressResponse, status_code=201)
def create_user_address(body: AddressCreateRequest, store: dict[str, Any] = Depends(get_store)):
    """Add a new address."""
    return core.create_user_address(store, user_id="default_user", data=body)


@router.put("/users/addresses/{id}", response_model=AddressResponse)
def update_user_address(id: str, body: AddressUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    """Update an address."""
    result = core.update_user_address(store, user_id="default_user", address_id=id, data=body)
    if result is None:
        raise HTTPException(status_code=404, detail="Address not found")
    return result


@router.delete("/users/addresses/{id}", status_code=204)
def delete_user_address(id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete an address."""
    result = core.delete_user_address(store, user_id="default_user", address_id=id)
    if not result:
        raise HTTPException(status_code=404, detail="Address not found")
    return None