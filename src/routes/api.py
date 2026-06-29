"""API route handlers."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    CategoryResponse,
    CategoryListResponse,
    ProductListResponse,
    ProductDetailResponse,
    ProductPaginatedResponse,
    RelatedProductsResponse,
    ReviewCreateRequest,
    ReviewResponse,
    ReviewPaginatedResponse,
)
from src.services import core

router = APIRouter()


@router.get("/categories", response_model=CategoryListResponse)
def list_categories(store: dict[str, Any] = Depends(get_store)):
    """List all categories."""
    return core.list_categories(store)


@router.get("/categories/{category_id}", response_model=CategoryResponse)
def get_category(category_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get category by ID."""
    category = core.get_category(store, category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.get("/products", response_model=ProductPaginatedResponse)
def list_products(
    search: Optional[str] = Query(default=None, max_length=200),
    category_id: Optional[str] = Query(default=None),
    min_price: Optional[float] = Query(default=None, ge=0),
    max_price: Optional[float] = Query(default=None, ge=0),
    min_rating: Optional[float] = Query(default=None, ge=0, le=5),
    in_stock: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at", pattern="^(name|price|average_rating|created_at)$"),
    order: str = Query(default="desc", pattern="^(asc|desc)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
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


@router.get("/products/{product_id}", response_model=ProductDetailResponse)
def get_product(product_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get product details by ID."""
    product = core.get_product(store, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.get("/products/{product_id}/related", response_model=RelatedProductsResponse)
def get_related_products(
    product_id: str,
    limit: int = Query(default=4, ge=1, le=20),
    store: dict[str, Any] = Depends(get_store),
):
    """Get related products."""
    result = core.get_related_products(store, product_id, limit)
    if result is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return result


@router.get("/products/{product_id}/reviews", response_model=ReviewPaginatedResponse)
def list_product_reviews(
    product_id: str,
    sort_by: str = Query(default="created_at", pattern="^(created_at|rating|helpful_count)$"),
    order: str = Query(default="desc", pattern="^(asc|desc)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    """List reviews for a product."""
    result = core.list_product_reviews(
        store,
        product_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )
    if result is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return result


@router.post("/products/{product_id}/reviews", response_model=ReviewResponse, status_code=201)
def create_review(
    product_id: str,
    body: ReviewCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new review for a product."""
    result = core.create_review(store, product_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return result


@router.post("/reviews/{review_id}/helpful", response_model=ReviewResponse)
def mark_review_helpful(review_id: str, store: dict[str, Any] = Depends(get_store)):
    """Mark a review as helpful."""
    result = core.mark_review_helpful(store, review_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Review not found")
    return result