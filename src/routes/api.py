from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    OrderResponse, OrderDetailResponse, OrderStatusUpdateRequest, AssignRiderRequest,
    OrderListResponse, MenuItemResponse, MenuItemCreateRequest, MenuItemUpdateRequest,
    AvailabilityUpdateRequest, MenuItemListResponse, CategoryResponse, CategoryCreateRequest,
    CategoryUpdateRequest, CategoryListResponse, RiderResponse, RiderListResponse,
    DashboardStatsResponse
)

router = APIRouter()


# Orders
@router.get("/orders", response_model=OrderListResponse)
def list_orders(
    status: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_orders(
        store, status=status, date_from=date_from, date_to=date_to,
        search=search, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.get("/orders/{order_id}", response_model=OrderDetailResponse)
def get_order(order_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_order(store, order_id)
    if not result:
        raise HTTPException(status_code=404, detail="Order not found")
    return result


@router.put("/orders/{order_id}/status", response_model=OrderResponse)
def update_order_status(
    order_id: str,
    body: OrderStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_order_status(store, order_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Order not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/orders/{order_id}/assign-rider", response_model=OrderResponse)
def assign_rider_to_order(
    order_id: str,
    body: AssignRiderRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.assign_rider_to_order(store, order_id, body.rider_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Order or rider not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Menu Items
@router.get("/menu-items", response_model=MenuItemListResponse)
def list_menu_items(
    category: Optional[str] = Query(default=None, max_length=50),
    is_available: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: Optional[str] = Query(default="name"),
    order: Optional[str] = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_menu_items(
        store, category=category, is_available=is_available, search=search,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/menu-items", response_model=MenuItemResponse, status_code=201)
def create_menu_item(body: MenuItemCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_menu_item(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/menu-items/{menu_item_id}", response_model=MenuItemResponse)
def get_menu_item(menu_item_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_menu_item(store, menu_item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return result


@router.put("/menu-items/{menu_item_id}", response_model=MenuItemResponse)
def update_menu_item(
    menu_item_id: str,
    body: MenuItemUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_menu_item(store, menu_item_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Menu item not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/menu-items/{menu_item_id}", status_code=204)
def delete_menu_item(menu_item_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_menu_item(store, menu_item_id)
    if not success:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return None


@router.put("/menu-items/{menu_item_id}/availability", response_model=MenuItemResponse)
def toggle_menu_item_availability(
    menu_item_id: str,
    body: AvailabilityUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.toggle_menu_item_availability(store, menu_item_id, body.is_available)
    if not result:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return result


# Categories
@router.get("/categories", response_model=CategoryListResponse)
def list_categories(store: dict[str, Any] = Depends(get_store)):
    return core.list_categories(store)


@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(body: CategoryCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_category(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.put("/categories/{category_id}", response_model=CategoryResponse)
def update_category(
    category_id: str,
    body: CategoryUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_category(store, category_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Category not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/categories/{category_id}", status_code=204)
def delete_category(category_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_category(store, category_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Category not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Riders
@router.get("/riders", response_model=RiderListResponse)
def list_available_riders(
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_riders(store, status=status, page=page, page_size=page_size)


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, date_from=date_from, date_to=date_to)