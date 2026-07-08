from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from decimal import Decimal
from datetime import date
from src.database import get_store
from src.schemas import (
    RestaurantRequest, RestaurantResponse, RestaurantListResponse,
    OrderRequest, OrderResponse, OrderStatusRequest, OrderListResponse,
    DeliveryPartnerRequest, DeliveryPartnerResponse, DeliveryPartnerListResponse,
    AnalyticsResponse
)
from src.services import core

router = APIRouter()

# Restaurant endpoints
@router.get("/restaurants", response_model=RestaurantListResponse)
def get_restaurants(
    city: Optional[str] = None,
    cuisine: Optional[str] = None,
    search: Optional[str] = None,
    rating_min: Optional[float] = Query(None, ge=0, le=5),
    delivery_time_max: Optional[int] = Query(None, ge=15),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_restaurants(
        store, city=city, cuisine=cuisine, search=search,
        rating_min=rating_min, delivery_time_max=delivery_time_max,
        page=page, page_size=page_size
    )

@router.post("/restaurants", response_model=RestaurantResponse, status_code=201)
def create_restaurant(
    body: RestaurantRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_restaurant(store, body)

@router.get("/restaurants/{id}", response_model=RestaurantResponse)
def get_restaurant(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    restaurant = core.get_restaurant(store, id)
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return restaurant

@router.put("/restaurants/{id}", response_model=RestaurantResponse)
def update_restaurant(
    id: str,
    body: RestaurantRequest,
    store: dict[str, Any] = Depends(get_store)
):
    restaurant = core.update_restaurant(store, id, body)
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return restaurant

@router.delete("/restaurants/{id}", status_code=204)
def delete_restaurant(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_restaurant(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Restaurant not found")

# Order endpoints
@router.get("/orders", response_model=OrderListResponse)
def get_orders(
    status: Optional[str] = None,
    restaurant_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_orders(
        store, status=status, restaurant_id=restaurant_id,
        date_from=date_from, date_to=date_to,
        page=page, page_size=page_size
    )

@router.post("/orders", response_model=OrderResponse, status_code=201)
def create_order(
    body: OrderRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_order(store, body)

@router.get("/orders/{id}", response_model=OrderResponse)
def get_order(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    order = core.get_order(store, id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@router.put("/orders/{id}", response_model=OrderResponse)
def update_order(
    id: str,
    body: OrderStatusRequest,
    store: dict[str, Any] = Depends(get_store)
):
    order = core.update_order(store, id, body)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

# Delivery Partner endpoints
@router.get("/delivery-partners", response_model=DeliveryPartnerListResponse)
def get_delivery_partners(
    status: Optional[str] = None,
    city: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_delivery_partners(
        store, status=status, city=city,
        page=page, page_size=page_size
    )

@router.post("/delivery-partners", response_model=DeliveryPartnerResponse, status_code=201)
def create_delivery_partner(
    body: DeliveryPartnerRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_delivery_partner(store, body)

@router.get("/delivery-partners/{id}", response_model=DeliveryPartnerResponse)
def get_delivery_partner(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    partner = core.get_delivery_partner(store, id)
    if not partner:
        raise HTTPException(status_code=404, detail="Delivery partner not found")
    return partner

@router.put("/delivery-partners/{id}", response_model=DeliveryPartnerResponse)
def update_delivery_partner(
    id: str,
    body: DeliveryPartnerRequest,
    store: dict[str, Any] = Depends(get_store)
):
    partner = core.update_delivery_partner(store, id, body)
    if not partner:
        raise HTTPException(status_code=404, detail="Delivery partner not found")
    return partner

# Analytics endpoint
@router.get("/analytics/dashboard", response_model=AnalyticsResponse)
def get_analytics_dashboard(
    city: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_analytics_dashboard(
        store, city=city, date_from=date_from, date_to=date_to
    )