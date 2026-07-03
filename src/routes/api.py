from typing import Any, List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    OrderCreate, OrderUpdate, OrderResponse, OrderStatusUpdate,
    VendorCreate, VendorUpdate, VendorResponse,
    DeliveryCreate, DeliveryUpdate, DeliveryResponse, DeliveryStatusUpdate,
    PaginatedOrdersResponse, PaginatedVendorsResponse, PaginatedDeliveriesResponse
)
from src.services import core

router = APIRouter()

# Health endpoint (already defined in main.py)

# Order endpoints
@router.get("/orders", response_model=PaginatedOrdersResponse)
def get_orders(
    status: Optional[str] = Query(None),
    vendor_id: Optional[str] = Query(None),
    customer_name: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_orders(
        store, status=status, vendor_id=vendor_id, customer_name=customer_name,
        date_from=date_from, date_to=date_to, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )

@router.post("/orders", response_model=OrderResponse, status_code=201)
def create_order(body: OrderCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_order(store, body)

@router.get("/orders/{id}", response_model=OrderResponse)
def get_order(id: str, store: dict[str, Any] = Depends(get_store)):
    order = core.get_order(store, id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@router.put("/orders/{id}", response_model=OrderResponse)
def update_order(id: str, body: OrderUpdate, store: dict[str, Any] = Depends(get_store)):
    order = core.update_order(store, id, body)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@router.patch("/orders/{id}/status", response_model=OrderResponse)
def update_order_status(id: str, body: OrderStatusUpdate, store: dict[str, Any] = Depends(get_store)):
    order = core.update_order_status(store, id, body.status)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

# Vendor endpoints
@router.get("/vendors", response_model=PaginatedVendorsResponse)
def get_vendors(
    status: Optional[str] = Query(None),
    segment: Optional[str] = Query(None),
    city: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    sort_by: str = Query("name"),
    order: str = Query("asc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_vendors(
        store, status=status, segment=segment, city=city, search=search,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/vendors", response_model=VendorResponse, status_code=201)
def create_vendor(body: VendorCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_vendor(store, body)

@router.get("/vendors/{id}", response_model=VendorResponse)
def get_vendor(id: str, store: dict[str, Any] = Depends(get_store)):
    vendor = core.get_vendor(store, id)
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return vendor

@router.put("/vendors/{id}", response_model=VendorResponse)
def update_vendor(id: str, body: VendorUpdate, store: dict[str, Any] = Depends(get_store)):
    vendor = core.update_vendor(store, id, body)
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return vendor

# Delivery endpoints
@router.get("/deliveries", response_model=PaginatedDeliveriesResponse)
def get_deliveries(
    status: Optional[str] = Query(None),
    driver_id: Optional[str] = Query(None),
    vehicle_type: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    sort_by: str = Query("scheduled_time"),
    order: str = Query("asc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_deliveries(
        store, status=status, driver_id=driver_id, vehicle_type=vehicle_type,
        date_from=date_from, date_to=date_to, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )

@router.post("/deliveries", response_model=DeliveryResponse, status_code=201)
def create_delivery(body: DeliveryCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_delivery(store, body)

@router.get("/deliveries/{id}", response_model=DeliveryResponse)
def get_delivery(id: str, store: dict[str, Any] = Depends(get_store)):
    delivery = core.get_delivery(store, id)
    if not delivery:
        raise HTTPException(status_code=404, detail="Delivery not found")
    return delivery

@router.put("/deliveries/{id}", response_model=DeliveryResponse)
def update_delivery(id: str, body: DeliveryUpdate, store: dict[str, Any] = Depends(get_store)):
    delivery = core.update_delivery(store, id, body)
    if not delivery:
        raise HTTPException(status_code=404, detail="Delivery not found")
    return delivery

@router.patch("/deliveries/{id}/status", response_model=DeliveryResponse)
def update_delivery_status(id: str, body: DeliveryStatusUpdate, store: dict[str, Any] = Depends(get_store)):
    delivery = core.update_delivery_status(store, id, body.status, body.location, body.temperature, body.notes)
    if not delivery:
        raise HTTPException(status_code=404, detail="Delivery not found")
    return delivery