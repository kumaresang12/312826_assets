from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    RestaurantCreate, RestaurantUpdate, RestaurantResponse, PaginatedRestaurantResponse,
    MenuItemCreate, MenuItemUpdate, MenuItemResponse, PaginatedMenuItemResponse,
    OrderCreate, OrderUpdate, OrderStatusUpdate, OrderResponse, PaginatedOrderResponse,
    DriverCreate, DriverUpdate, DriverStatusUpdate, DriverResponse, PaginatedDriverResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Restaurant Routes
@router.get("/restaurants", response_model=PaginatedRestaurantResponse)
def list_restaurants(
    search: Optional[str] = Query(default=None),
    cuisine: Optional[str] = Query(default=None),
    price_range: Optional[str] = Query(default=None),
    min_rating: Optional[float] = Query(default=None, ge=0, le=5),
    max_delivery_time: Optional[int] = Query(default=None, ge=1),
    temperature_guaranteed: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="rating"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_restaurants(
        store, search=search, cuisine=cuisine, price_range=price_range,
        min_rating=min_rating, max_delivery_time=max_delivery_time,
        temperature_guaranteed=temperature_guaranteed,
        sort_by=sort_by, order=order, page=page, page_size=page_size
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
    if not core.delete_restaurant(store, restaurant_id):
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return None


# Menu Item Routes
@router.get("/restaurants/{restaurant_id}/menu-items", response_model=PaginatedMenuItemResponse)
def list_menu_items(
    restaurant_id: str,
    category: Optional[str] = Query(default=None),
    is_available: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    restaurant = core.get_restaurant(store, restaurant_id)
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return core.get_menu_items(
        store, restaurant_id=restaurant_id, category=category,
        is_available=is_available, page=page, page_size=page_size
    )


@router.post("/restaurants/{restaurant_id}/menu-items", response_model=MenuItemResponse, status_code=201)
def create_menu_item(
    restaurant_id: str,
    body: MenuItemCreate,
    store: dict[str, Any] = Depends(get_store)
):
    restaurant = core.get_restaurant(store, restaurant_id)
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return core.create_menu_item(store, restaurant_id, body)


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
    if not core.delete_menu_item(store, menu_item_id):
        raise HTTPException(status_code=404, detail="Menu item not found")
    return None


# Order Routes
@router.get("/orders", response_model=PaginatedOrderResponse)
def list_orders(
    status: Optional[str] = Query(default=None),
    customer_email: Optional[str] = Query(default=None),
    restaurant_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_orders(
        store, status=status, customer_email=customer_email,
        restaurant_id=restaurant_id, date_from=date_from, date_to=date_to,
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
            raise HTTPException(status_code=422, detail=f"Menu item {item.menu_item_id} not found")
        if menu_item["restaurant_id"] != body.restaurant_id:
            raise HTTPException(status_code=422, detail=f"Menu item {item.menu_item_id} does not belong to restaurant")
    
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
    order = core.get_order(store, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if body.driver_id:
        driver = core.get_driver(store, body.driver_id)
        if not driver:
            raise HTTPException(status_code=404, detail="Driver not found")
    
    result = core.update_order(store, order_id, body)
    return result


@router.delete("/orders/{order_id}", status_code=204)
def delete_order(
    order_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_order(store, order_id):
        raise HTTPException(status_code=404, detail="Order not found")
    return None


@router.patch("/orders/{order_id}/status", response_model=OrderResponse)
def update_order_status(
    order_id: str,
    body: OrderStatusUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    order = core.get_order(store, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    result = core.update_order_status(store, order_id, body.status)
    return result


# Driver Routes
@router.get("/drivers", response_model=PaginatedDriverResponse)
def list_drivers(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    zone: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_drivers(
        store, search=search, status=status, zone=zone,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/drivers", response_model=DriverResponse, status_code=201)
def create_driver(
    body: DriverCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_driver(store, body)


@router.get("/drivers/{driver_id}", response_model=DriverResponse)
def get_driver(
    driver_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_driver(store, driver_id)
    if not result:
        raise HTTPException(status_code=404, detail="Driver not found")
    return result


@router.put("/drivers/{driver_id}", response_model=DriverResponse)
def update_driver(
    driver_id: str,
    body: DriverUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_driver(store, driver_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Driver not found")
    return result


@router.delete("/drivers/{driver_id}", status_code=204)
def delete_driver(
    driver_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_driver(store, driver_id):
        raise HTTPException(status_code=404, detail="Driver not found")
    return None


@router.patch("/drivers/{driver_id}/status", response_model=DriverResponse)
def update_driver_status(
    driver_id: str,
    body: DriverStatusUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_driver_status(store, driver_id, body.status)
    if not result:
        raise HTTPException(status_code=404, detail="Driver not found")
    return result


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, target_date=date)