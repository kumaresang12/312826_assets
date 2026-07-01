from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    RestaurantCreate, RestaurantUpdate, RestaurantResponse, RestaurantListResponse,
    MenuItemCreate, MenuItemUpdate, MenuItemResponse, MenuItemListResponse,
    OrderCreate, OrderUpdate, OrderResponse, OrderListResponse,
    SubscriptionCreate, SubscriptionUpdate, SubscriptionResponse, SubscriptionListResponse,
    OfficeClusterCreate, OfficeClusterUpdate, OfficeClusterResponse, OfficeClusterListResponse,
    TimeSlotResponse, TimeSlotListResponse, DashboardStatsResponse
)
from src.services import core

router = APIRouter()


# Time Slots
@router.get("/time-slots", response_model=TimeSlotListResponse)
def list_time_slots(
    date: date = Query(...),
    cluster_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_time_slots(store, date=date, cluster_id=cluster_id)


@router.get("/time-slots/{id}", response_model=TimeSlotResponse)
def get_time_slot(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_time_slot(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Time slot not found")
    return result


# Restaurants
@router.get("/restaurants", response_model=RestaurantListResponse)
def list_restaurants(
    search: Optional[str] = Query(default=None, max_length=100),
    cuisine_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    cluster_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_restaurants(
        store, search=search, cuisine_type=cuisine_type, status=status,
        cluster_id=cluster_id, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/restaurants", response_model=RestaurantResponse, status_code=201)
def create_restaurant(
    body: RestaurantCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_restaurant(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.get("/restaurants/{id}", response_model=RestaurantResponse)
def get_restaurant(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_restaurant(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return result


@router.put("/restaurants/{id}", response_model=RestaurantResponse)
def update_restaurant(
    id: str,
    body: RestaurantUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_restaurant(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.delete("/restaurants/{id}", status_code=204)
def delete_restaurant(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_restaurant(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return None


# Menu Items
@router.get("/menu-items", response_model=MenuItemListResponse)
def list_menu_items(
    restaurant_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    category: Optional[str] = Query(default=None),
    is_vegetarian: Optional[bool] = Query(default=None),
    is_available: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_menu_items(
        store, restaurant_id=restaurant_id, search=search, category=category,
        is_vegetarian=is_vegetarian, is_available=is_available,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/menu-items", response_model=MenuItemResponse, status_code=201)
def create_menu_item(
    body: MenuItemCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_menu_item(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.get("/menu-items/{id}", response_model=MenuItemResponse)
def get_menu_item(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_menu_item(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return result


@router.put("/menu-items/{id}", response_model=MenuItemResponse)
def update_menu_item(
    id: str,
    body: MenuItemUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_menu_item(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return result


@router.delete("/menu-items/{id}", status_code=204)
def delete_menu_item(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_menu_item(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return None


# Orders
@router.get("/orders", response_model=OrderListResponse)
def list_orders(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    subscription_id: Optional[str] = Query(default=None),
    time_slot_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_orders(
        store, search=search, status=status, subscription_id=subscription_id,
        time_slot_id=time_slot_id, date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/orders", response_model=OrderResponse, status_code=201)
def create_order(
    body: OrderCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_order(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.get("/orders/{id}", response_model=OrderResponse)
def get_order(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_order(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Order not found")
    return result


@router.put("/orders/{id}", response_model=OrderResponse)
def update_order(
    id: str,
    body: OrderUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_order(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Order not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.delete("/orders/{id}", status_code=204)
def delete_order(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_order(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Order not found")
    return None


# Subscriptions
@router.get("/subscriptions", response_model=SubscriptionListResponse)
def list_subscriptions(
    search: Optional[str] = Query(default=None, max_length=100),
    plan_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_subscriptions(
        store, search=search, plan_type=plan_type, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/subscriptions", response_model=SubscriptionResponse, status_code=201)
def create_subscription(
    body: SubscriptionCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_subscription(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.get("/subscriptions/{id}", response_model=SubscriptionResponse)
def get_subscription(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_subscription(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Subscription not found")
    return result


@router.put("/subscriptions/{id}", response_model=SubscriptionResponse)
def update_subscription(
    id: str,
    body: SubscriptionUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_subscription(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Subscription not found")
    return result


@router.delete("/subscriptions/{id}", status_code=204)
def delete_subscription(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_subscription(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Subscription not found")
    return None


# Office Clusters
@router.get("/office-clusters", response_model=OfficeClusterListResponse)
def list_office_clusters(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_office_clusters(
        store, search=search, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/office-clusters", response_model=OfficeClusterResponse, status_code=201)
def create_office_cluster(
    body: OfficeClusterCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_office_cluster(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.get("/office-clusters/{id}", response_model=OfficeClusterResponse)
def get_office_cluster(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_office_cluster(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Office cluster not found")
    return result


@router.put("/office-clusters/{id}", response_model=OfficeClusterResponse)
def update_office_cluster(
    id: str,
    body: OfficeClusterUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_office_cluster(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Office cluster not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.delete("/office-clusters/{id}", status_code=204)
def delete_office_cluster(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_office_cluster(store, id)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    if not result:
        raise HTTPException(status_code=404, detail="Office cluster not found")
    return None


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, date_from=date_from, date_to=date_to)