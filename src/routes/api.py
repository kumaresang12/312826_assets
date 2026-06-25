from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    RestaurantCreate, RestaurantUpdate, RestaurantResponse, RestaurantListResponse,
    MenuItemCreate, MenuItemUpdate, MenuItemResponse, MenuItemListResponse,
    OrderCreate, OrderUpdate, OrderResponse, OrderListResponse,
    OrderStatusUpdate, OrderPartnerAssign,
    DeliveryPartnerCreate, DeliveryPartnerUpdate, DeliveryPartnerResponse, DeliveryPartnerListResponse,
    DeliveryPartnerStatusUpdate,
    DashboardStats
)

router = APIRouter()


# Restaurant Routes
@router.get("/restaurants", response_model=RestaurantListResponse)
def list_restaurants(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    cuisine_type: Optional[str] = Query(default=None),
    is_featured: Optional[bool] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_restaurants(
        store, search=search, status=status, cuisine_type=cuisine_type,
        is_featured=is_featured, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/restaurants", response_model=RestaurantResponse, status_code=201)
def create_restaurant(
    body: RestaurantCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_restaurant(store, body)


@router.get("/restaurants/{restaurant_id}", response_model=RestaurantResponse)
def get_restaurant(
    restaurant_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_restaurant(store, restaurant_id)
    if not result:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return result


@router.put("/restaurants/{restaurant_id}", response_model=RestaurantResponse)
def update_restaurant(
    restaurant_id: str,
    body: RestaurantUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_restaurant(store, restaurant_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return result


@router.delete("/restaurants/{restaurant_id}", status_code=204)
def delete_restaurant(
    restaurant_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_restaurant(store, restaurant_id)
    if not success:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return None


# Menu Item Routes
@router.get("/menu-items", response_model=MenuItemListResponse)
def list_menu_items(
    restaurant_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    is_vegetarian: Optional[bool] = Query(default=None),
    is_available: Optional[bool] = Query(default=None),
    min_price: Optional[float] = Query(default=None, ge=0),
    max_price: Optional[float] = Query(default=None, ge=0),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_menu_items(
        store, restaurant_id=restaurant_id, search=search, category=category,
        is_vegetarian=is_vegetarian, is_available=is_available,
        min_price=min_price, max_price=max_price,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/menu-items", response_model=MenuItemResponse, status_code=201)
def create_menu_item(
    body: MenuItemCreate,
    store: dict[str, Any] = Depends(get_store)
):
    restaurant = core.get_restaurant(store, body.restaurant_id)
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return core.create_menu_item(store, body)


@router.get("/menu-items/{menu_item_id}", response_model=MenuItemResponse)
def get_menu_item(
    menu_item_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_menu_item(store, menu_item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return result


@router.put("/menu-items/{menu_item_id}", response_model=MenuItemResponse)
def update_menu_item(
    menu_item_id: str,
    body: MenuItemUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_menu_item(store, menu_item_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return result


@router.delete("/menu-items/{menu_item_id}", status_code=204)
def delete_menu_item(
    menu_item_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_menu_item(store, menu_item_id)
    if not success:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return None


# Order Routes
@router.get("/orders", response_model=OrderListResponse)
def list_orders(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    restaurant_id: Optional[str] = Query(default=None),
    delivery_partner_id: Optional[str] = Query(default=None),
    payment_status: Optional[str] = Query(default=None),
    from_date: Optional[str] = Query(default=None),
    to_date: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_orders(
        store, search=search, status=status, restaurant_id=restaurant_id,
        delivery_partner_id=delivery_partner_id, payment_status=payment_status,
        from_date=from_date, to_date=to_date,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/orders", response_model=OrderResponse, status_code=201)
def create_order(
    body: OrderCreate,
    store: dict[str, Any] = Depends(get_store)
):
    restaurant = core.get_restaurant(store, body.restaurant_id)
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    
    for item in body.items:
        menu_item = core.get_menu_item(store, item.menu_item_id)
        if not menu_item:
            raise HTTPException(status_code=404, detail=f"Menu item {item.menu_item_id} not found")
        if menu_item["restaurant_id"] != body.restaurant_id:
            raise HTTPException(status_code=400, detail=f"Menu item {item.menu_item_id} does not belong to this restaurant")
    
    return core.create_order(store, body)


@router.get("/orders/{order_id}", response_model=OrderResponse)
def get_order(
    order_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_order(store, order_id)
    if not result:
        raise HTTPException(status_code=404, detail="Order not found")
    return result


@router.put("/orders/{order_id}", response_model=OrderResponse)
def update_order(
    order_id: str,
    body: OrderUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_order(store, order_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Order not found")
    return result


@router.delete("/orders/{order_id}", status_code=204)
def delete_order(
    order_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_order(store, order_id)
    if not success:
        raise HTTPException(status_code=404, detail="Order not found")
    return None


@router.patch("/orders/{order_id}/status", response_model=OrderResponse)
def update_order_status(
    order_id: str,
    body: OrderStatusUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_order_status(store, order_id, body.status)
    if result is None:
        raise HTTPException(status_code=404, detail="Order not found")
    if result == "invalid_transition":
        raise HTTPException(status_code=422, detail="Invalid status transition")
    return result


@router.patch("/orders/{order_id}/assign-partner", response_model=OrderResponse)
def assign_delivery_partner(
    order_id: str,
    body: OrderPartnerAssign,
    store: dict[str, Any] = Depends(get_store)
):
    order = core.get_order(store, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    partner = core.get_delivery_partner(store, body.delivery_partner_id)
    if not partner:
        raise HTTPException(status_code=404, detail="Delivery partner not found")
    
    result = core.assign_delivery_partner(store, order_id, body.delivery_partner_id)
    if result == "partner_not_available":
        raise HTTPException(status_code=422, detail="Delivery partner is not available")
    if result == "invalid_order_status":
        raise HTTPException(status_code=422, detail="Order cannot be assigned a delivery partner in current status")
    return result


# Delivery Partner Routes
@router.get("/delivery-partners", response_model=DeliveryPartnerListResponse)
def list_delivery_partners(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    vehicle_type: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_delivery_partners(
        store, search=search, status=status, vehicle_type=vehicle_type,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/delivery-partners", response_model=DeliveryPartnerResponse, status_code=201)
def create_delivery_partner(
    body: DeliveryPartnerCreate,
    store: dict[str, Any] = Depends(get_store)
):
    existing = core.get_delivery_partner_by_phone(store, body.phone)
    if existing:
        raise HTTPException(status_code=400, detail="Phone number already registered")
    return core.create_delivery_partner(store, body)


@router.get("/delivery-partners/{partner_id}", response_model=DeliveryPartnerResponse)
def get_delivery_partner(
    partner_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_delivery_partner(store, partner_id)
    if not result:
        raise HTTPException(status_code=404, detail="Delivery partner not found")
    return result


@router.put("/delivery-partners/{partner_id}", response_model=DeliveryPartnerResponse)
def update_delivery_partner(
    partner_id: str,
    body: DeliveryPartnerUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    if body.phone:
        existing = core.get_delivery_partner_by_phone(store, body.phone)
        if existing and existing["id"] != partner_id:
            raise HTTPException(status_code=400, detail="Phone number already registered")
    
    result = core.update_delivery_partner(store, partner_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Delivery partner not found")
    return result


@router.delete("/delivery-partners/{partner_id}", status_code=204)
def delete_delivery_partner(
    partner_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_delivery_partner(store, partner_id)
    if not success:
        raise HTTPException(status_code=404, detail="Delivery partner not found")
    return None


@router.patch("/delivery-partners/{partner_id}/status", response_model=DeliveryPartnerResponse)
def update_delivery_partner_status(
    partner_id: str,
    body: DeliveryPartnerStatusUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_delivery_partner_status(store, partner_id, body.status)
    if not result:
        raise HTTPException(status_code=404, detail="Delivery partner not found")
    return result


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    from_date: Optional[str] = Query(default=None),
    to_date: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, from_date=from_date, to_date=to_date)