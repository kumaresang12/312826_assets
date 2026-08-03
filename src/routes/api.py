from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    RouteResponse, RouteListResponse, CreateRouteRequest, UpdateRouteRequest,
    OrderResponse, OrderListResponse, CreateOrderRequest, UpdateOrderRequest,
    VehicleResponse, CreateVehicleRequest, UpdateVehicleRequest,
    DriverResponse, CreateDriverRequest, UpdateDriverRequest,
    FleetResponse
)
from src.services import core

router = APIRouter()

# Routes endpoints
@router.get("/routes", response_model=RouteListResponse)
def get_routes(
    status: Optional[str] = Query(default=None),
    driver_id: Optional[str] = Query(default=None),
    vehicle_id: Optional[str] = Query(default=None),
    date: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_routes(store, status, driver_id, vehicle_id, date, page, page_size)

@router.post("/routes", response_model=RouteResponse, status_code=201)
def create_route(
    body: CreateRouteRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_route(store, body)

@router.get("/routes/{id}", response_model=RouteResponse)
def get_route(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    route = core.get_route(store, id)
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")
    return route

@router.put("/routes/{id}", response_model=RouteResponse)
def update_route(
    id: str,
    body: UpdateRouteRequest,
    store: dict[str, Any] = Depends(get_store)
):
    route = core.update_route(store, id, body)
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")
    return route

@router.delete("/routes/{id}", status_code=204)
def delete_route(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_route(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Route not found")

@router.post("/routes/{id}/optimize", response_model=RouteResponse)
def optimize_route(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    route = core.optimize_route(store, id)
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")
    return route

@router.post("/routes/{id}/dispatch", response_model=RouteResponse)
def dispatch_route(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    route = core.dispatch_route(store, id)
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")
    return route

# Orders endpoints
@router.get("/orders", response_model=OrderListResponse)
def get_orders(
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    delivery_date: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_orders(store, status, priority, delivery_date, search, page, page_size)

@router.post("/orders", response_model=OrderResponse, status_code=201)
def create_order(
    body: CreateOrderRequest,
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
    body: UpdateOrderRequest,
    store: dict[str, Any] = Depends(get_store)
):
    order = core.update_order(store, id, body)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@router.delete("/orders/{id}", status_code=204)
def delete_order(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_order(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Order not found")

# Fleet endpoints
@router.get("/fleet", response_model=FleetResponse)
def get_fleet(
    vehicle_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_fleet(store, vehicle_type, status, page, page_size)

# Vehicles endpoints
@router.post("/vehicles", response_model=VehicleResponse, status_code=201)
def create_vehicle(
    body: CreateVehicleRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_vehicle(store, body)

@router.put("/vehicles/{id}", response_model=VehicleResponse)
def update_vehicle(
    id: str,
    body: UpdateVehicleRequest,
    store: dict[str, Any] = Depends(get_store)
):
    vehicle = core.update_vehicle(store, id, body)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return vehicle

# Drivers endpoints
@router.post("/drivers", response_model=DriverResponse, status_code=201)
def create_driver(
    body: CreateDriverRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_driver(store, body)

@router.put("/drivers/{id}", response_model=DriverResponse)
def update_driver(
    id: str,
    body: UpdateDriverRequest,
    store: dict[str, Any] = Depends(get_store)
):
    driver = core.update_driver(store, id, body)
    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")
    return driver