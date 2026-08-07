"""API route handlers."""
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    ProductCreate,
    ProductUpdate,
    ProductResponse,
    ProductListResponse,
    OrderCreate,
    OrderUpdate,
    OrderResponse,
    OrderWithItemsResponse,
    OrderListResponse,
    ShipmentCreate,
    ShipmentUpdate,
    ShipmentResponse,
    ShipmentListResponse,
)
from src.services import core

router = APIRouter()


# Product Routes
@router.get("/products", response_model=ProductListResponse)
def list_products(
    search: Optional[str] = Query(default=None, max_length=100),
    category: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all products with optional filtering and sorting."""
    return core.list_products(
        store,
        search=search,
        category=category,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/products", response_model=ProductResponse, status_code=201)
def create_product(
    body: ProductCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new product."""
    result = core.create_product(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="SKU already exists")
    return result


@router.get("/products/{product_id}", response_model=ProductResponse)
def get_product(
    product_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a product by ID."""
    result = core.get_product(store, product_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return result


@router.put("/products/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: str,
    body: ProductUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a product."""
    result = core.update_product(store, product_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return result


@router.delete("/products/{product_id}", status_code=204)
def delete_product(
    product_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a product."""
    result = core.delete_product(store, product_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Product not found")
    if result == "referenced":
        raise HTTPException(status_code=422, detail="Product is referenced by order items")
    return None


# Order Routes
@router.get("/orders", response_model=OrderListResponse)
def list_orders(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all orders with optional filtering and sorting."""
    return core.list_orders(
        store,
        search=search,
        status=status,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/orders", response_model=OrderWithItemsResponse, status_code=201)
def create_order(
    body: OrderCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new order."""
    result = core.create_order(store, body)
    if isinstance(result, str):
        if result.startswith("product_not_found:"):
            product_id = result.split(":")[1]
            raise HTTPException(status_code=404, detail=f"Product not found: {product_id}")
        if result.startswith("insufficient_stock:"):
            product_id = result.split(":")[1]
            raise HTTPException(status_code=422, detail=f"Insufficient stock for product: {product_id}")
    return result


@router.get("/orders/{order_id}", response_model=OrderWithItemsResponse)
def get_order(
    order_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get an order by ID with its items."""
    result = core.get_order_with_items(store, order_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Order not found")
    return result


@router.put("/orders/{order_id}", response_model=OrderResponse)
def update_order(
    order_id: str,
    body: OrderUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update an order."""
    result = core.update_order(store, order_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Order not found")
    return result


@router.delete("/orders/{order_id}", status_code=204)
def delete_order(
    order_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete an order."""
    result = core.delete_order(store, order_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Order not found")
    if result == "not_pending":
        raise HTTPException(status_code=422, detail="Only pending orders can be deleted")
    return None


# Shipment Routes
@router.get("/shipments", response_model=ShipmentListResponse)
def list_shipments(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    carrier: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all shipments with optional filtering."""
    return core.list_shipments(
        store,
        search=search,
        status=status,
        carrier=carrier,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/shipments", response_model=ShipmentResponse, status_code=201)
def create_shipment(
    body: ShipmentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new shipment."""
    result = core.create_shipment(store, body)
    if result == "order_not_found":
        raise HTTPException(status_code=404, detail="Order not found")
    if result == "invalid_order_status":
        raise HTTPException(status_code=422, detail="Order must be confirmed or processing to create shipment")
    if result == "shipment_exists":
        raise HTTPException(status_code=422, detail="Shipment already exists for this order")
    return result


@router.get("/shipments/{shipment_id}", response_model=ShipmentResponse)
def get_shipment(
    shipment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a shipment by ID."""
    result = core.get_shipment(store, shipment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Shipment not found")
    return result


@router.put("/shipments/{shipment_id}", response_model=ShipmentResponse)
def update_shipment(
    shipment_id: str,
    body: ShipmentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a shipment."""
    result = core.update_shipment(store, shipment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Shipment not found")
    return result


@router.delete("/shipments/{shipment_id}", status_code=204)
def delete_shipment(
    shipment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a shipment."""
    result = core.delete_shipment(store, shipment_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Shipment not found")
    if result == "not_preparing":
        raise HTTPException(status_code=422, detail="Only preparing shipments can be deleted")
    return None