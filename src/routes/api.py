from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    BookingRequest, BookingResponse, BookingUpdate,
    DriverRequest, DriverResponse, DriverUpdate,
    VehicleRequest, VehicleResponse, VehicleUpdate,
    AssignmentRequest, AssignmentResponse, AssignmentUpdate
)
from src.services import core

router = APIRouter()

# Bookings endpoints
@router.get("/bookings")
def get_bookings(
    status: Optional[str] = Query(None, regex="^(pending|confirmed|in_progress|completed|cancelled)$"),
    customer_id: Optional[str] = None,
    driver_id: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_bookings(
        store, status=status, customer_id=customer_id, driver_id=driver_id,
        date_from=date_from, date_to=date_to, page=page, page_size=page_size
    )
    return {
        "data": result["data"],
        "total": result["total"],
        "page": page,
        "page_size": page_size
    }

@router.post("/bookings", response_model=BookingResponse, status_code=201)
def create_booking(
    body: BookingRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_booking(store, body)

@router.get("/bookings/{id}", response_model=BookingResponse)
def get_booking(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    booking = core.get_booking(store, id)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking

@router.put("/bookings/{id}", response_model=BookingResponse)
def update_booking(
    id: str,
    body: BookingRequest,
    store: dict[str, Any] = Depends(get_store)
):
    booking = core.update_booking(store, id, body)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking

@router.delete("/bookings/{id}", status_code=204)
def delete_booking(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_booking(store, id):
        raise HTTPException(status_code=404, detail="Booking not found")

# Drivers endpoints
@router.get("/drivers")
def get_drivers(
    status: Optional[str] = Query(None, regex="^(active|inactive|available|busy|offline)$"),
    location_lat: Optional[float] = None,
    location_lng: Optional[float] = None,
    radius_km: Optional[float] = Query(None, ge=0.1, le=100),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_drivers(
        store, status=status, location_lat=location_lat, location_lng=location_lng,
        radius_km=radius_km, page=page, page_size=page_size
    )
    return {
        "data": result["data"],
        "total": result["total"],
        "page": page,
        "page_size": page_size
    }

@router.post("/drivers", response_model=DriverResponse, status_code=201)
def create_driver(
    body: DriverRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_driver(store, body)

@router.get("/drivers/{id}", response_model=DriverResponse)
def get_driver(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    driver = core.get_driver(store, id)
    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")
    return driver

@router.put("/drivers/{id}", response_model=DriverResponse)
def update_driver(
    id: str,
    body: DriverRequest,
    store: dict[str, Any] = Depends(get_store)
):
    driver = core.update_driver(store, id, body)
    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")
    return driver

@router.delete("/drivers/{id}", status_code=204)
def delete_driver(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_driver(store, id):
        raise HTTPException(status_code=404, detail="Driver not found")

# Vehicles endpoints
@router.get("/vehicles")
def get_vehicles(
    status: Optional[str] = Query(None, regex="^(active|maintenance|out_of_service)$"),
    vehicle_type: Optional[str] = Query(None, regex="^(car|van|truck|motorcycle)$"),
    driver_id: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_vehicles(
        store, status=status, vehicle_type=vehicle_type, driver_id=driver_id,
        page=page, page_size=page_size
    )
    return {
        "data": result["data"],
        "total": result["total"],
        "page": page,
        "page_size": page_size
    }

@router.post("/vehicles", response_model=VehicleResponse, status_code=201)
def create_vehicle(
    body: VehicleRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_vehicle(store, body)

@router.get("/vehicles/{id}", response_model=VehicleResponse)
def get_vehicle(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    vehicle = core.get_vehicle(store, id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return vehicle

@router.put("/vehicles/{id}", response_model=VehicleResponse)
def update_vehicle(
    id: str,
    body: VehicleRequest,
    store: dict[str, Any] = Depends(get_store)
):
    vehicle = core.update_vehicle(store, id, body)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return vehicle

@router.delete("/vehicles/{id}", status_code=204)
def delete_vehicle(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_vehicle(store, id):
        raise HTTPException(status_code=404, detail="Vehicle not found")

# Assignments endpoints
@router.get("/assignments")
def get_assignments(
    status: Optional[str] = Query(None, regex="^(pending|accepted|in_progress|completed|cancelled)$"),
    driver_id: Optional[str] = None,
    booking_id: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_assignments(
        store, status=status, driver_id=driver_id, booking_id=booking_id,
        page=page, page_size=page_size
    )
    return {
        "data": result["data"],
        "total": result["total"],
        "page": page,
        "page_size": page_size
    }

@router.post("/assignments", response_model=AssignmentResponse, status_code=201)
def create_assignment(
    body: AssignmentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_assignment(store, body)

@router.get("/assignments/{id}", response_model=AssignmentResponse)
def get_assignment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    assignment = core.get_assignment(store, id)
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return assignment

@router.put("/assignments/{id}", response_model=AssignmentResponse)
def update_assignment(
    id: str,
    body: AssignmentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    assignment = core.update_assignment(store, id, body)
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return assignment

@router.delete("/assignments/{id}", status_code=204)
def delete_assignment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_assignment(store, id):
        raise HTTPException(status_code=404, detail="Assignment not found")

# Dashboard endpoint
@router.get("/dashboard/stats")
def get_dashboard_stats(
    period: str = Query("today", regex="^(today|week|month)$"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, period)