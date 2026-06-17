from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    RestaurantCreate, RestaurantUpdate, RestaurantResponse, RestaurantListResponse,
    MenuItemCreate, MenuItemUpdate, MenuItemResponse, MenuItemListResponse,
    OrderCreate, OrderUpdate, OrderResponse, OrderListResponse, OrderStatusUpdate,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Restaurant endpoints
@router.get("/restaurants", response_model=RestaurantListResponse)
def list_restaurants(
    search: Optional[str] = Query(default=None),
    cuisine_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    is_open: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_restaurants(
        store,
        search=search,
        cuisine_type=cuisine_type,
        status=status,
        is_open=is_open,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/restaurants", response_model=RestaurantResponse, status_code=201)
def create_restaurant(
    body: RestaurantCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_restaurant(store, body)


@router.get("/restaurants/{restaurant_id}", response_model=RestaurantResponse)
def get_restaurant(
    restaurant_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_restaurant(store, restaurant_id)
    if not result:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return result


@router.put("/restaurants/{restaurant_id}", response_model=RestaurantResponse)
def update_restaurant(
    restaurant_id: str,
    body: RestaurantUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_restaurant(store, restaurant_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return result


@router.delete("/restaurants/{restaurant_id}", status_code=204)
def delete_restaurant(
    restaurant_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_restaurant(store, restaurant_id)
    if not success:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return None


# Menu Item endpoints
@router.get("/menu-items", response_model=MenuItemListResponse)
def list_menu_items(
    restaurant_id: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    is_available: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_menu_items(
        store,
        restaurant_id=restaurant_id,
        category=category,
        is_available=is_available,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/menu-items", response_model=MenuItemResponse, status_code=201)
def create_menu_item(
    body: MenuItemCreate,
    store: dict[str, Any] = Depends(get_store),
):
    restaurant = core.get_restaurant(store, body.restaurant_id)
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return core.create_menu_item(store, body, restaurant["name"])


@router.get("/menu-items/{menu_item_id}", response_model=MenuItemResponse)
def get_menu_item(
    menu_item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_menu_item(store, menu_item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return result


@router.put("/menu-items/{menu_item_id}", response_model=MenuItemResponse)
def update_menu_item(
    menu_item_id: str,
    body: MenuItemUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_menu_item(store, menu_item_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return result


@router.delete("/menu-items/{menu_item_id}", status_code=204)
def delete_menu_item(
    menu_item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_menu_item(store, menu_item_id)
    if not success:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return None


# Order endpoints
@router.get("/orders", response_model=OrderListResponse)
def list_orders(
    restaurant_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    customer_name: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_orders(
        store,
        restaurant_id=restaurant_id,
        status=status,
        customer_name=customer_name,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/orders", response_model=OrderResponse, status_code=201)
def create_order(
    body: OrderCreate,
    store: dict[str, Any] = Depends(get_store),
):
    restaurant = core.get_restaurant(store, body.restaurant_id)
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    if restaurant["status"] != "active":
        raise HTTPException(status_code=422, detail="Restaurant is not active")
    
    for item in body.items:
        menu_item = core.get_menu_item(store, item.menu_item_id)
        if not menu_item:
            raise HTTPException(status_code=404, detail=f"Menu item {item.menu_item_id} not found")
        if menu_item["restaurant_id"] != body.restaurant_id:
            raise HTTPException(status_code=422, detail=f"Menu item {item.menu_item_id} does not belong to this restaurant")
        if not menu_item["is_available"]:
            raise HTTPException(status_code=422, detail=f"Menu item {menu_item['name']} is not available")
    
    return core.create_order(store, body, restaurant)


@router.get("/orders/{order_id}", response_model=OrderResponse)
def get_order(
    order_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_order(store, order_id)
    if not result:
        raise HTTPException(status_code=404, detail="Order not found")
    return result


@router.put("/orders/{order_id}", response_model=OrderResponse)
def update_order(
    order_id: str,
    body: OrderUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_order(store, order_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Order not found")
    return result


@router.delete("/orders/{order_id}", status_code=204)
def delete_order(
    order_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    order = core.get_order(store, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order["status"] not in ["pending", "confirmed"]:
        raise HTTPException(status_code=422, detail="Cannot delete order in current status")
    success = core.delete_order(store, order_id)
    if not success:
        raise HTTPException(status_code=404, detail="Order not found")
    return None


@router.patch("/orders/{order_id}/status", response_model=OrderResponse)
def update_order_status(
    order_id: str,
    body: OrderStatusUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_order_status(store, order_id, body.status)
    if not result:
        raise HTTPException(status_code=404, detail="Order not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    restaurant_id: Optional[str] = Query(default=None),
    period: str = Query(default="today"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, restaurant_id=restaurant_id, period=period)