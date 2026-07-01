from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    RestaurantCreate, RestaurantUpdate, RestaurantResponse, PaginatedRestaurantResponse,
    MenuItemCreate, MenuItemUpdate, MenuItemResponse, PaginatedMenuItemResponse,
    OrderCreate, OrderUpdate, OrderResponse, PaginatedOrderResponse, OrderStatusUpdate,
    RiderCreate, RiderUpdate, RiderResponse, PaginatedRiderResponse, RiderStatusUpdate,
    DeliveryCreate, DeliveryUpdate, DeliveryResponse, PaginatedDeliveryResponse, DeliveryStatusUpdate,
)

router = APIRouter()


# Health Check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Restaurant Endpoints
@router.get("/restaurants", response_model=PaginatedRestaurantResponse)
def list_restaurants(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    cuisine_type: Optional[str] = Query(default=None),
    min_rating: Optional[float] = Query(default=None, ge=0, le=5),
    max_prep_time: Optional[int] = Query(default=None, ge=1),
    is_lunch_express: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="rating"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_restaurants(
        store, search=search, category=category, cuisine_type=cuisine_type,
        min_rating=min_rating, max_prep_time=max_prep_time, is_lunch_express=is_lunch_express,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/restaurants", response_model=RestaurantResponse, status_code=201)
def create_restaurant(body: RestaurantCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_restaurant(store, body)


@router.get("/restaurants/{restaurant_id}", response_model=RestaurantResponse)
def get_restaurant(restaurant_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_restaurant(store, restaurant_id)
    if not result:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return result


@router.put("/restaurants/{restaurant_id}", response_model=RestaurantResponse)
def update_restaurant(restaurant_id: str, body: RestaurantUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_restaurant(store, restaurant_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return result


@router.delete("/restaurants/{restaurant_id}", status_code=204)
def delete_restaurant(restaurant_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_restaurant(store, restaurant_id)
    if not success:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return None


# Menu Item Endpoints
@router.get("/menu-items", response_model=PaginatedMenuItemResponse)
def list_menu_items(
    restaurant_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    max_price: Optional[float] = Query(default=None, ge=0),
    max_calories: Optional[int] = Query(default=None, ge=0),
    is_available: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_menu_items(
        store, restaurant_id=restaurant_id, search=search, category=category,
        max_price=max_price, max_calories=max_calories, is_available=is_available,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/menu-items", response_model=MenuItemResponse, status_code=201)
def create_menu_item(body: MenuItemCreate, store: dict[str, Any] = Depends(get_store)):
    restaurant = core.get_restaurant(store, body.restaurant_id)
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return core.create_menu_item(store, body)


@router.get("/menu-items/{menu_item_id}", response_model=MenuItemResponse)
def get_menu_item(menu_item_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_menu_item(store, menu_item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return result


@router.put("/menu-items/{menu_item_id}", response_model=MenuItemResponse)
def update_menu_item(menu_item_id: str, body: MenuItemUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_menu_item(store, menu_item_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return result


@router.delete("/menu-items/{menu_item_id}", status_code=204)
def delete_menu_item(menu_item_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_menu_item(store, menu_item_id)
    if not success:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return None


# Order Endpoints
@router.get("/orders", response_model=PaginatedOrderResponse)
def list_orders(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    restaurant_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_orders(
        store, search=search, status=status, restaurant_id=restaurant_id,
        date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/orders", response_model=OrderResponse, status_code=201)
def create_order(body: OrderCreate, store: dict[str, Any] = Depends(get_store)):
    restaurant = core.get_restaurant(store, body.restaurant_id)
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    
    for item in body.items:
        menu_item = core.get_menu_item(store, item.menu_item_id)
        if not menu_item:
            raise HTTPException(status_code=404, detail=f"Menu item {item.menu_item_id} not found")
        if menu_item["restaurant_id"] != body.restaurant_id:
            raise HTTPException(status_code=422, detail=f"Menu item {item.menu_item_id} does not belong to the specified restaurant")
    
    return core.create_order(store, body)


@router.get("/orders/{order_id}", response_model=OrderResponse)
def get_order(order_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_order(store, order_id)
    if not result:
        raise HTTPException(status_code=404, detail="Order not found")
    return result


@router.put("/orders/{order_id}", response_model=OrderResponse)
def update_order(order_id: str, body: OrderUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_order(store, order_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Order not found")
    return result


@router.delete("/orders/{order_id}", status_code=204)
def delete_order(order_id: str, store: dict[str, Any] = Depends(get_store)):
    order = core.get_order(store, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order["status"] != "pending":
        raise HTTPException(status_code=422, detail="Only pending orders can be deleted")
    core.delete_order(store, order_id)
    return None


@router.patch("/orders/{order_id}/status", response_model=OrderResponse)
def update_order_status(order_id: str, body: OrderStatusUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_order_status(store, order_id, body.status)
    if not result:
        raise HTTPException(status_code=404, detail="Order not found")
    return result


# Rider Endpoints
@router.get("/riders", response_model=PaginatedRiderResponse)
def list_riders(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    zone: Optional[str] = Query(default=None),
    is_lunch_fleet: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_riders(
        store, search=search, status=status, zone=zone, is_lunch_fleet=is_lunch_fleet,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/riders", response_model=RiderResponse, status_code=201)
def create_rider(body: RiderCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_rider(store, body)


@router.get("/riders/{rider_id}", response_model=RiderResponse)
def get_rider(rider_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_rider(store, rider_id)
    if not result:
        raise HTTPException(status_code=404, detail="Rider not found")
    return result


@router.put("/riders/{rider_id}", response_model=RiderResponse)
def update_rider(rider_id: str, body: RiderUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_rider(store, rider_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Rider not found")
    return result


@router.delete("/riders/{rider_id}", status_code=204)
def delete_rider(rider_id: str, store: dict[str, Any] = Depends(get_store)):
    rider = core.get_rider(store, rider_id)
    if not rider:
        raise HTTPException(status_code=404, detail="Rider not found")
    
    active_deliveries = [
        d for d in store["deliveries"].values()
        if d["rider_id"] == rider_id and d["status"] not in ["delivered", "failed"]
    ]
    if active_deliveries:
        raise HTTPException(status_code=422, detail="Rider has active deliveries")
    
    core.delete_rider(store, rider_id)
    return None


@router.patch("/riders/{rider_id}/status", response_model=RiderResponse)
def update_rider_status(rider_id: str, body: RiderStatusUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_rider_status(store, rider_id, body.status)
    if not result:
        raise HTTPException(status_code=404, detail="Rider not found")
    return result


# Delivery Endpoints
@router.get("/deliveries", response_model=PaginatedDeliveryResponse)
def list_deliveries(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    rider_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    is_on_time: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_deliveries(
        store, search=search, status=status, rider_id=rider_id,
        date_from=date_from, date_to=date_to, is_on_time=is_on_time,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/deliveries", response_model=DeliveryResponse, status_code=201)
def create_delivery(body: DeliveryCreate, store: dict[str, Any] = Depends(get_store)):
    order = core.get_order(store, body.order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    existing_delivery = next(
        (d for d in store["deliveries"].values() if d["order_id"] == body.order_id),
        None
    )
    if existing_delivery:
        raise HTTPException(status_code=422, detail="Delivery already exists for this order")
    
    rider = core.get_rider(store, body.rider_id)
    if not rider:
        raise HTTPException(status_code=404, detail="Rider not found")
    if rider["status"] != "available":
        raise HTTPException(status_code=422, detail="Rider is not available")
    
    return core.create_delivery(store, body)


@router.get("/deliveries/{delivery_id}", response_model=DeliveryResponse)
def get_delivery(delivery_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_delivery(store, delivery_id)
    if not result:
        raise HTTPException(status_code=404, detail="Delivery not found")
    return result


@router.put("/deliveries/{delivery_id}", response_model=DeliveryResponse)
def update_delivery(delivery_id: str, body: DeliveryUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_delivery(store, delivery_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Delivery not found")
    return result


@router.delete("/deliveries/{delivery_id}", status_code=204)
def delete_delivery(delivery_id: str, store: dict[str, Any] = Depends(get_store)):
    delivery = store["deliveries"].get(delivery_id)
    if not delivery:
        raise HTTPException(status_code=404, detail="Delivery not found")
    if delivery["status"] != "assigned":
        raise HTTPException(status_code=422, detail="Only assigned deliveries can be deleted")
    
    rider = store["riders"].get(delivery["rider_id"])
    if rider:
        rider["status"] = "available"
    
    core.delete_delivery(store, delivery_id)
    return None


@router.patch("/deliveries/{delivery_id}/status", response_model=DeliveryResponse)
def update_delivery_status(delivery_id: str, body: DeliveryStatusUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_delivery_status(store, delivery_id, body.status, body.current_temperature)
    if not result:
        raise HTTPException(status_code=404, detail="Delivery not found")
    return result