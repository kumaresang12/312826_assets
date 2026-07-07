from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional
from src.database import get_store
from src.schemas import (
    Restaurant, RestaurantCreate, RestaurantUpdate, RestaurantListResponse,
    MenuItem, MenuItemCreate, MenuItemUpdate, MenuItemListResponse,
    Order, OrderCreate, OrderUpdate, OrderListResponse,
    User, UserCreate, UserUpdate, UserListResponse
)
from src.services import core

router = APIRouter()

# Restaurant endpoints
@router.get("/restaurants", response_model=RestaurantListResponse)
def get_restaurants(
    search: Optional[str] = None,
    cuisine_type: Optional[str] = None,
    tier: Optional[str] = None,
    is_verified: Optional[bool] = None,
    city: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_restaurants(
        store, search=search, cuisine_type=cuisine_type, tier=tier, 
        is_verified=is_verified, city=city, page=page, page_size=page_size
    )

@router.post("/restaurants", response_model=Restaurant, status_code=201)
def create_restaurant(body: RestaurantCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_restaurant(store, body)

@router.get("/restaurants/{id}", response_model=Restaurant)
def get_restaurant(id: str, store: dict[str, Any] = Depends(get_store)):
    restaurant = core.get_restaurant(store, id)
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return restaurant

@router.put("/restaurants/{id}", response_model=Restaurant)
def update_restaurant(id: str, body: RestaurantUpdate, store: dict[str, Any] = Depends(get_store)):
    restaurant = core.update_restaurant(store, id, body)
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return restaurant

@router.delete("/restaurants/{id}", status_code=204)
def delete_restaurant(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_restaurant(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Restaurant not found")

# Menu item endpoints
@router.get("/menu-items", response_model=MenuItemListResponse)
def get_menu_items(
    restaurant_id: Optional[str] = None,
    category: Optional[str] = None,
    is_available: Optional[bool] = None,
    search: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_menu_items(
        store, restaurant_id=restaurant_id, category=category,
        is_available=is_available, search=search, page=page, page_size=page_size
    )

@router.post("/menu-items", response_model=MenuItem, status_code=201)
def create_menu_item(body: MenuItemCreate, store: dict[str, Any] = Depends(get_store)):
    menu_item = core.create_menu_item(store, body)
    if not menu_item:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return menu_item

@router.get("/menu-items/{id}", response_model=MenuItem)
def get_menu_item(id: str, store: dict[str, Any] = Depends(get_store)):
    menu_item = core.get_menu_item(store, id)
    if not menu_item:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return menu_item

@router.put("/menu-items/{id}", response_model=MenuItem)
def update_menu_item(id: str, body: MenuItemUpdate, store: dict[str, Any] = Depends(get_store)):
    menu_item = core.update_menu_item(store, id, body)
    if not menu_item:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return menu_item

@router.delete("/menu-items/{id}", status_code=204)
def delete_menu_item(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_menu_item(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Menu item not found")

# Order endpoints
@router.get("/orders", response_model=OrderListResponse)
def get_orders(
    user_id: Optional[str] = None,
    restaurant_id: Optional[str] = None,
    status: Optional[str] = None,
    customer_segment: Optional[str] = None,
    order_type: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_orders(
        store, user_id=user_id, restaurant_id=restaurant_id, status=status,
        customer_segment=customer_segment, order_type=order_type, 
        page=page, page_size=page_size
    )

@router.post("/orders", response_model=Order, status_code=201)
def create_order(body: OrderCreate, store: dict[str, Any] = Depends(get_store)):
    order = core.create_order(store, body)
    if not order:
        raise HTTPException(status_code=404, detail="User or restaurant not found")
    return order

@router.get("/orders/{id}", response_model=Order)
def get_order(id: str, store: dict[str, Any] = Depends(get_store)):
    order = core.get_order(store, id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@router.put("/orders/{id}", response_model=Order)
def update_order(id: str, body: OrderUpdate, store: dict[str, Any] = Depends(get_store)):
    order = core.update_order(store, id, body)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

# User endpoints
@router.get("/users", response_model=UserListResponse)
def get_users(
    search: Optional[str] = None,
    customer_segment: Optional[str] = None,
    city: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(
        store, search=search, customer_segment=customer_segment,
        city=city, page=page, page_size=page_size
    )

@router.post("/users", response_model=User, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    user = core.create_user(store, body)
    if not user:
        raise HTTPException(status_code=400, detail="Email already exists")
    return user

@router.get("/users/{id}", response_model=User)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=User)
def update_user(id: str, body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user