from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    RestaurantRequest, RestaurantResponse, RestaurantUpdate,
    OrderRequest, OrderResponse, OrderUpdateRequest,
    DeliveryPartnerRequest, DeliveryPartnerResponse, DeliveryPartnerUpdate,
    HubRequest, HubResponse, HubUpdate
)
from src.services import core

router = APIRouter()

# Restaurant endpoints
@router.get("/restaurants")
def get_restaurants(
    search: Optional[str] = Query(default=None),
    cuisine: Optional[str] = Query(default=None),
    tier: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_restaurants(
        store, search=search, cuisine=cuisine, tier=tier, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    return {
        "data": result["restaurants"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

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
    deleted = core.delete_restaurant(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Restaurant not found")

# Order endpoints
@router.get("/orders")
def get_orders(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    restaurant_id: Optional[str] = Query(default=None),
    customer_phone: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_orders(
        store, search=search, status=status, restaurant_id=restaurant_id,
        customer_phone=customer_phone, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )
    return {
        "data": result["orders"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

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

# Delivery Partner endpoints
@router.get("/delivery-partners")
def get_delivery_partners(
    search: Optional[str] = Query(default=None),
    partner_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    hub_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_delivery_partners(
        store, search=search, partner_type=partner_type, status=status,
        hub_id=hub_id, sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    return {
        "data": result["delivery_partners"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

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

# Hub endpoints
@router.get("/hubs")
def get_hubs(
    city: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_hubs(
        store, city=city, status=status, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )
    return {
        "data": result["hubs"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/hubs", response_model=HubResponse, status_code=201)
def create_hub(
    body: HubRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_hub(store, body)

@router.get("/hubs/{id}", response_model=HubResponse)
def get_hub(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    hub = core.get_hub(store, id)
    if not hub:
        raise HTTPException(status_code=404, detail="Hub not found")
    return hub

@router.put("/hubs/{id}", response_model=HubResponse)
def update_hub(
    id: str,
    body: HubRequest,
    store: dict[str, Any] = Depends(get_store)
):
    hub = core.update_hub(store, id, body)
    if not hub:
        raise HTTPException(status_code=404, detail="Hub not found")
    return hub