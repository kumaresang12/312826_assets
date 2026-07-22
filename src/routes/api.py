from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from src.database import get_store
from src.schemas import (
    RouteCreateRequest, RouteUpdateRequest, RouteResponse,
    VehicleCreateRequest, VehicleUpdateRequest, VehicleResponse,
    DriverCreateRequest, DriverUpdateRequest, DriverResponse,
    BookingCreateRequest, BookingUpdateRequest, BookingResponse,
    TripResponse
)
from src.services import core

router = APIRouter()

# Routes endpoints
@router.get("/routes")
def get_routes(
    route_type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_routes(store, route_type=route_type, status=status, page=page, page_size=page_size)
    return {
        "data": result["routes"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/routes", response_model=RouteResponse, status_code=status.HTTP_201_CREATED)
def create_route(body: RouteCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_route(store, body)

@router.get("/routes/{id}", response_model=RouteResponse)
def get_route(id: str, store: dict[str, Any] = Depends(get_store)):
    route = core.get_route(store, id)
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")
    return route

@router.put("/routes/{id}", response_model=RouteResponse)
def update_route(id: str, body: RouteUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    route = core.update_route(store, id, body)
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")
    return route

@router.delete("/routes/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_route(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_route(store, id):
        raise HTTPException(status_code=404, detail="Route not found")

# Vehicles endpoints
@router.get("/vehicles")
def get_vehicles(
    vehicle_type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_vehicles(store, vehicle_type=vehicle_type, status=status, page=page, page_size=page_size)
    return {
        "data": result["vehicles"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/vehicles", response_model=VehicleResponse, status_code=status.HTTP_201_CREATED)
def create_vehicle(body: VehicleCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_vehicle(store, body)

@router.get("/vehicles/{id}", response_model=VehicleResponse)
def get_vehicle(id: str, store: dict[str, Any] = Depends(get_store)):
    vehicle = core.get_vehicle(store, id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return vehicle

@router.put("/vehicles/{id}", response_model=VehicleResponse)
def update_vehicle(id: str, body: VehicleUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    vehicle = core.update_vehicle(store, id, body)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return vehicle

@router.delete("/vehicles/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_vehicle(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_vehicle(store, id):
        raise HTTPException(status_code=404, detail="Vehicle not found")

# Drivers endpoints
@router.get("/drivers")
def get_drivers(
    status: Optional[str] = Query(None),
    available_only: Optional[bool] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_drivers(store, status=status, available_only=available_only, page=page, page_size=page_size)
    return {
        "data": result["drivers"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/drivers", response_model=DriverResponse, status_code=status.HTTP_201_CREATED)
def create_driver(body: DriverCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_driver(store, body)

@router.get("/drivers/{id}", response_model=DriverResponse)
def get_driver(id: str, store: dict[str, Any] = Depends(get_store)):
    driver = core.get_driver(store, id)
    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")
    return driver

@router.put("/drivers/{id}", response_model=DriverResponse)
def update_driver(id: str, body: DriverUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    driver = core.update_driver(store, id, body)
    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")
    return driver

@router.delete("/drivers/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_driver(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_driver(store, id):
        raise HTTPException(status_code=404, detail="Driver not found")

# Bookings endpoints
@router.get("/bookings")
def get_bookings(
    status: Optional[str] = Query(None),
    passenger_email: Optional[str] = Query(None),
    route_id: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_bookings(store, status=status, passenger_email=passenger_email, route_id=route_id, page=page, page_size=page_size)
    return {
        "data": result["bookings"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/bookings", response_model=BookingResponse, status_code=status.HTTP_201_CREATED)
def create_booking(body: BookingCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_booking(store, body)

@router.get("/bookings/{id}", response_model=BookingResponse)
def get_booking(id: str, store: dict[str, Any] = Depends(get_store)):
    booking = core.get_booking(store, id)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking

@router.put("/bookings/{id}", response_model=BookingResponse)
def update_booking(id: str, body: BookingUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    booking = core.update_booking(store, id, body)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking

@router.delete("/bookings/{id}", status_code=status.HTTP_204_NO_CONTENT)
def cancel_booking(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.cancel_booking(store, id):
        raise HTTPException(status_code=404, detail="Booking not found")

# Trips endpoints
@router.get("/trips")
def get_trips(
    status: Optional[str] = Query(None),
    route_id: Optional[str] = Query(None),
    vehicle_id: Optional[str] = Query(None),
    driver_id: Optional[str] = Query(None),
    date: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_trips(store, status=status, route_id=route_id, vehicle_id=vehicle_id, 
                           driver_id=driver_id, date=date, page=page, page_size=page_size)
    return {
        "data": result["trips"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.get("/trips/{id}", response_model=TripResponse)
def get_trip(id: str, store: dict[str, Any] = Depends(get_store)):
    trip = core.get_trip(store, id)
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")
    return trip