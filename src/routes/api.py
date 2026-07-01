"""API route handlers."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ProductResponse, ProductListResponse, FeaturedProductsResponse,
    BannerListResponse,
    CartItemCreateRequest, CartItemUpdateRequest, CartResponse,
    OrderCreateRequest, OrderResponse, OrderListResponse,
    UserUpdateRequest, UserResponse,
    CategoryListResponse,
)
from src.services import core

router = APIRouter()


# Product routes
@router.get("/products", response_model=ProductListResponse)
def get_products(
    search: Optional[str] = Query(default=None, max_length=200),
    category: Optional[str] = Query(default=None),
    min_price: Optional[float] = Query(default=None, ge=0),
    max_price: Optional[float] = Query(default=None, ge=0),
    in_stock: Optional[bool] = Query(default=None),
    featured: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List products with filtering, search, and pagination."""
    return core.get_products(
        store,
        search=search,
        category=category,
        min_price=min_price,
        max_price=max_price,
        in_stock=in_stock,
        featured=featured,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/products/featured", response_model=FeaturedProductsResponse)
def get_featured_products(
    limit: int = Query(default=8, ge=1, le=20),
    store: dict[str, Any] = Depends(get_store),
):
    """Get featured products for homepage."""
    return core.get_featured_products(store, limit=limit)


@router.get("/products/{id}", response_model=ProductResponse)
def get_product(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get product details by ID."""
    product = core.get_product(store, id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


# Banner routes
@router.get("/banners", response_model=BannerListResponse)
def get_banners(
    store: dict[str, Any] = Depends(get_store),
):
    """Get promotional banners for homepage."""
    return core.get_banners(store)


# Cart routes
@router.get("/cart", response_model=CartResponse)
def get_cart(
    session_id: str = Query(...),
    store: dict[str, Any] = Depends(get_store),
):
    """Get current cart contents."""
    return core.get_cart(store, session_id)


@router.post("/cart/items", response_model=CartResponse, status_code=201)
def add_cart_item(
    body: CartItemCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Add item to cart."""
    result = core.add_cart_item(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Product not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.put("/cart/items/{id}", response_model=CartResponse)
def update_cart_item(
    id: str,
    body: CartItemUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update cart item quantity."""
    result = core.update_cart_item(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Cart item not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.delete("/cart/items/{id}", response_model=CartResponse)
def remove_cart_item(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Remove item from cart."""
    result = core.remove_cart_item(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Cart item not found")
    return result


@router.delete("/cart/clear", status_code=204)
def clear_cart(
    session_id: str = Query(...),
    store: dict[str, Any] = Depends(get_store),
):
    """Clear all items from cart."""
    core.clear_cart(store, session_id)
    return None


# Order routes
@router.get("/orders", response_model=OrderListResponse)
def get_orders(
    user_id: str = Query(...),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    """Get order history for user."""
    return core.get_orders(
        store,
        user_id=user_id,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/orders", response_model=OrderResponse, status_code=201)
def create_order(
    body: OrderCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create order from checkout."""
    result = core.create_order(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Cart is empty")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.get("/orders/{id}", response_model=OrderResponse)
def get_order(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get order details by ID."""
    order = core.get_order(store, id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@router.post("/orders/{id}/cancel", response_model=OrderResponse)
def cancel_order(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Cancel an order."""
    result = core.cancel_order(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Order not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


# User routes
@router.get("/users/{id}", response_model=UserResponse)
def get_user(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get user profile."""
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/users/{id}", response_model=UserResponse)
def update_user(
    id: str,
    body: UserUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update user profile."""
    result = core.update_user(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


# Category routes
@router.get("/categories", response_model=CategoryListResponse)
def get_categories(
    store: dict[str, Any] = Depends(get_store),
):
    """Get all product categories."""
    return core.get_categories(store)