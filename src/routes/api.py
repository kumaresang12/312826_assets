from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import datetime
from src.database import get_store
from src.schemas import (
    CreateOrderRequest, UpdateOrderRequest, OrderResponse, OrderListResponse, OrderEventListResponse,
    CreateProductRequest, UpdateProductRequest, ProductResponse, ProductListResponse,
    NotificationResponse, NotificationListResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Order endpoints
@router.post("/orders", response_model=OrderResponse, status_code=201)
def create_order(body: CreateOrderRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_order(store, body)

@router.get("/orders", response_model=OrderListResponse)
def get_orders(
    status: Optional[str] = Query(default=None),
    customer_email: Optional[str] = Query(default=None),
    created_after: Optional[datetime] = Query(default=None),
    created_before: Optional[datetime] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_orders(
        store,
        status=status,
        customer_email=customer_email,
        created_after=created_after,
        created_before=created_before,
        page=page,
        page_size=page_size,
        sort_by=sort_by,
        order=order
    )

@router.get("/orders/{order_id}", response_model=OrderResponse)
def get_order(order_id: str, store: dict[str, Any] = Depends(get_store)):
    order = core.get_order(store, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@router.put("/orders/{order_id}", response_model=OrderResponse)
def update_order(order_id: str, body: UpdateOrderRequest, store: dict[str, Any] = Depends(get_store)):
    order = core.update_order(store, order_id, body)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@router.get("/orders/{order_id}/events", response_model=OrderEventListResponse)
def get_order_events(order_id: str, store: dict[str, Any] = Depends(get_store)):
    # Check if order exists
    order = core.get_order(store, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    events = core.get_order_events(store, order_id)
    return {"data": events}

# Product endpoints
@router.get("/products", response_model=ProductListResponse)
def get_products(
    category: Optional[str] = Query(default=None),
    in_stock: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_products(
        store,
        category=category,
        in_stock=in_stock,
        page=page,
        page_size=page_size
    )

@router.post("/products", response_model=ProductResponse, status_code=201)
def create_product(body: CreateProductRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_product(store, body)

@router.get("/products/{product_id}", response_model=ProductResponse)
def get_product(product_id: str, store: dict[str, Any] = Depends(get_store)):
    product = core.get_product(store, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@router.put("/products/{product_id}", response_model=ProductResponse)
def update_product(product_id: str, body: UpdateProductRequest, store: dict[str, Any] = Depends(get_store)):
    product = core.update_product(store, product_id, body)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@router.delete("/products/{product_id}", status_code=204)
def delete_product(product_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_product(store, product_id)
    if not success:
        raise HTTPException(status_code=404, detail="Product not found")

# Notification endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    order_id: Optional[str] = Query(default=None),
    type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_notifications(
        store,
        order_id=order_id,
        notification_type=type,
        status=status,
        page=page,
        page_size=page_size
    )

@router.get("/notifications/{notification_id}", response_model=NotificationResponse)
def get_notification(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    notification = core.get_notification(store, notification_id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification