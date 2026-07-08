from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    RestaurantRequest, RestaurantResponse, RestaurantListResponse,
    OfferRequest, OfferResponse, OfferListResponse,
    OrderRequest, OrderResponse, OrderListResponse, OrderUpdateRequest,
    LoyaltyPointsResponse, LoyaltyTransactionResponse, RedeemPointsRequest
)
from src.services import core

router = APIRouter()

# Restaurant endpoints
@router.get("/restaurants", response_model=RestaurantListResponse)
def get_restaurants(
    search: Optional[str] = Query(None),
    cuisine: Optional[str] = Query(None),
    price_range: Optional[str] = Query(None),
    neighborhood: Optional[str] = Query(None),
    rating_min: Optional[float] = Query(None, ge=1, le=5),
    delivery_available: Optional[bool] = Query(None),
    sort_by: str = Query("rating", regex="^(rating|distance|delivery_time|price)$"),
    order: str = Query("desc", regex="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_restaurants(
        store, search=search, cuisine=cuisine, price_range=price_range,
        neighborhood=neighborhood, rating_min=rating_min, 
        delivery_available=delivery_available, sort_by=sort_by,
        order=order, page=page, page_size=page_size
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
    if not core.delete_restaurant(store, id):
        raise HTTPException(status_code=404, detail="Restaurant not found")

# Offer endpoints
@router.get("/offers", response_model=OfferListResponse)
def get_offers(
    restaurant_id: Optional[str] = Query(None, format="uuid"),
    offer_type: Optional[str] = Query(None),
    active: Optional[bool] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_offers(
        store, restaurant_id=restaurant_id, offer_type=offer_type,
        active=active, page=page, page_size=page_size
    )

@router.post("/offers", response_model=OfferResponse, status_code=201)
def create_offer(
    body: OfferRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_offer(store, body)

@router.get("/offers/{id}", response_model=OfferResponse)
def get_offer(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    offer = core.get_offer(store, id)
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")
    return offer

@router.put("/offers/{id}", response_model=OfferResponse)
def update_offer(
    id: str,
    body: OfferRequest,
    store: dict[str, Any] = Depends(get_store)
):
    offer = core.update_offer(store, id, body)
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")
    return offer

@router.delete("/offers/{id}", status_code=204)
def delete_offer(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_offer(store, id):
        raise HTTPException(status_code=404, detail="Offer not found")

# Order endpoints
@router.get("/orders", response_model=OrderListResponse)
def get_orders(
    restaurant_id: Optional[str] = Query(None, format="uuid"),
    status: Optional[str] = Query(None),
    delivery_type: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    sort_by: str = Query("created_at", regex="^(created_at|total_amount|delivery_time)$"),
    order: str = Query("desc", regex="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_orders(
        store, restaurant_id=restaurant_id, status=status,
        delivery_type=delivery_type, date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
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
    body: OrderUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    order = core.update_order(store, id, body)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

# Loyalty endpoints
@router.get("/loyalty/points", response_model=LoyaltyPointsResponse)
def get_loyalty_points(
    customer_email: Optional[str] = Query(None, format="email"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loyalty_points(store, customer_email, page, page_size)

@router.post("/loyalty/redeem", response_model=LoyaltyTransactionResponse, status_code=201)
def redeem_loyalty_points(
    body: RedeemPointsRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.redeem_loyalty_points(store, body)