from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from src.database import get_store
from src.schemas import (
    ProductCreate, ProductUpdate, ProductResponse, ProductListResponse,
    OrderCreate, OrderUpdate, OrderResponse, OrderListResponse, CancelOrderRequest,
    OrderItemCreate, OrderItemResponse, OrderItemsListResponse,
    InventoryUpdate, InventoryResponse, InventoryListResponse,
    ATPCheckRequest, ATPCheckResponse,
    ReservationCreate, ReservationResponse, ReservationListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Product endpoints
@router.get("/products", response_model=ProductListResponse)
def get_products(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    min_price: Optional[float] = Query(default=None, ge=0),
    max_price: Optional[float] = Query(default=None, ge=0),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_products(
        store, search=search, category=category, status=status,
        min_price=min_price, max_price=max_price,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/products", response_model=ProductResponse, status_code=201)
def create_product(
    body: ProductCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_product(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="SKU already exists")
    return result


@router.get("/products/{product_id}", response_model=ProductResponse)
def get_product(
    product_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_product(store, product_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return result


@router.put("/products/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: str,
    body: ProductUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_product(store, product_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return result


@router.delete("/products/{product_id}", status_code=204)
def delete_product(
    product_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_product(store, product_id)
    if not success:
        raise HTTPException(status_code=404, detail="Product not found")
    return None


# Order endpoints
@router.get("/orders", response_model=OrderListResponse)
def get_orders(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    customer_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="order_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_orders(
        store, search=search, status=status, customer_id=customer_id,
        date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/orders", response_model=OrderResponse, status_code=201)
def create_order(
    body: OrderCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_order(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/orders/{order_id}", response_model=OrderResponse)
def get_order(
    order_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_order(store, order_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Order not found")
    return result


@router.put("/orders/{order_id}", response_model=OrderResponse)
def update_order(
    order_id: str,
    body: OrderUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_order(store, order_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Order not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/orders/{order_id}/cancel", response_model=OrderResponse)
def cancel_order(
    order_id: str,
    body: CancelOrderRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.cancel_order(store, order_id, body.cancellation_reason)
    if result is None:
        raise HTTPException(status_code=404, detail="Order not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Order Item endpoints
@router.get("/orders/{order_id}/items", response_model=OrderItemsListResponse)
def get_order_items(
    order_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_order_items(store, order_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Order not found")
    return result


@router.post("/orders/{order_id}/items", response_model=OrderItemResponse, status_code=201)
def add_order_item(
    order_id: str,
    body: OrderItemCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.add_order_item(store, order_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Order not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/orders/{order_id}/items/{item_id}", status_code=204)
def remove_order_item(
    order_id: str,
    item_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.remove_order_item(store, order_id, item_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Order or item not found")
    return None


# Inventory endpoints
@router.get("/inventory", response_model=InventoryListResponse)
def get_inventory(
    search: Optional[str] = Query(default=None),
    location: Optional[str] = Query(default=None),
    low_stock: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="sku"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_inventory(
        store, search=search, location=location, low_stock=low_stock,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.get("/inventory/{inventory_id}", response_model=InventoryResponse)
def get_inventory_item(
    inventory_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_inventory_item(store, inventory_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Inventory record not found")
    return result


@router.put("/inventory/{inventory_id}", response_model=InventoryResponse)
def update_inventory(
    inventory_id: str,
    body: InventoryUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_inventory(store, inventory_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Inventory record not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/inventory/check-atp", response_model=ATPCheckResponse)
def check_atp(
    body: ATPCheckRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.check_atp(store, body)


# Reservation endpoints
@router.get("/reservations", response_model=ReservationListResponse)
def get_reservations(
    order_id: Optional[str] = Query(default=None),
    sku: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_reservations(
        store, order_id=order_id, sku=sku, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/reservations", response_model=ReservationResponse, status_code=201)
def create_reservation(
    body: ReservationCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_reservation(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Order not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/reservations/{reservation_id}", response_model=ReservationResponse)
def get_reservation(
    reservation_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_reservation(store, reservation_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Reservation not found")
    return result


@router.delete("/reservations/{reservation_id}", status_code=204)
def release_reservation(
    reservation_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.release_reservation(store, reservation_id)
    if not success:
        raise HTTPException(status_code=404, detail="Reservation not found")
    return None


@router.post("/reservations/{reservation_id}/confirm", response_model=ReservationResponse)
def confirm_reservation(
    reservation_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.confirm_reservation(store, reservation_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Reservation not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)