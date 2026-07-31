from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    CustomerCreate, CustomerUpdate, CustomerResponse, PaginatedCustomers,
    DriverCreate, DriverUpdate, DriverResponse, DriverLocationUpdate, PaginatedDrivers,
    VehicleCreate, VehicleUpdate, VehicleResponse, PaginatedVehicles,
    BookingCreate, BookingUpdate, BookingResponse, PaginatedBookings, FareEstimate,
    TripResponse, TripStatusUpdate, ProofOfDelivery, TripReassign, PaginatedTrips,
    AutoAssignRequest, AvailableDriversResponse,
    RatingCreate, RatingResponse, PaginatedRatings,
    DashboardStats,
)
from src.services import core

router = APIRouter()


# Health endpoint
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Customer endpoints
@router.get("/customers", response_model=PaginatedCustomers)
def list_customers(
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_customers(store, search=search, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(body: CustomerCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_customer(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/customers/{customer_id}", response_model=CustomerResponse)
def get_customer(customer_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_customer(store, customer_id)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    return result


@router.put("/customers/{customer_id}", response_model=CustomerResponse)
def update_customer(customer_id: str, body: CustomerUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_customer(store, customer_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/customers/{customer_id}", status_code=204)
def delete_customer(customer_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_customer(store, customer_id)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    return None


# Driver endpoints
@router.get("/drivers", response_model=PaginatedDrivers)
def list_drivers(
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    min_rating: Optional[float] = Query(default=None, ge=0, le=5),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_drivers(
        store, status=status, search=search, min_rating=min_rating,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/drivers", response_model=DriverResponse, status_code=201)
def create_driver(body: DriverCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_driver(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/drivers/{driver_id}", response_model=DriverResponse)
def get_driver(driver_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_driver(store, driver_id)
    if not result:
        raise HTTPException(status_code=404, detail="Driver not found")
    return result


@router.put("/drivers/{driver_id}", response_model=DriverResponse)
def update_driver(driver_id: str, body: DriverUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_driver(store, driver_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Driver not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/drivers/{driver_id}", status_code=204)
def delete_driver(driver_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_driver(store, driver_id)
    if not result:
        raise HTTPException(status_code=404, detail="Driver not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return None


@router.put("/drivers/{driver_id}/location", response_model=DriverResponse)
def update_driver_location(driver_id: str, body: DriverLocationUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_driver_location(store, driver_id, body.latitude, body.longitude)
    if not result:
        raise HTTPException(status_code=404, detail="Driver not found")
    return result


# Vehicle endpoints
@router.get("/vehicles", response_model=PaginatedVehicles)
def list_vehicles(
    type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    driver_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_vehicles(
        store, vehicle_type=type, status=status, driver_id=driver_id,
        search=search, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/vehicles", response_model=VehicleResponse, status_code=201)
def create_vehicle(body: VehicleCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_vehicle(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/vehicles/{vehicle_id}", response_model=VehicleResponse)
def get_vehicle(vehicle_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_vehicle(store, vehicle_id)
    if not result:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return result


@router.put("/vehicles/{vehicle_id}", response_model=VehicleResponse)
def update_vehicle(vehicle_id: str, body: VehicleUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_vehicle(store, vehicle_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/vehicles/{vehicle_id}", status_code=204)
def delete_vehicle(vehicle_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_vehicle(store, vehicle_id)
    if not result:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return None


# Booking endpoints
@router.get("/bookings", response_model=PaginatedBookings)
def list_bookings(
    status: Optional[str] = Query(default=None),
    customer_id: Optional[str] = Query(default=None),
    scheduled_date_from: Optional[date] = Query(default=None),
    scheduled_date_to: Optional[date] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_bookings(
        store, status=status, customer_id=customer_id,
        scheduled_date_from=scheduled_date_from, scheduled_date_to=scheduled_date_to,
        search=search, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/bookings", response_model=BookingResponse, status_code=201)
def create_booking(body: BookingCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_booking(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/bookings/{booking_id}", response_model=BookingResponse)
def get_booking(booking_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_booking(store, booking_id)
    if not result:
        raise HTTPException(status_code=404, detail="Booking not found")
    return result


@router.put("/bookings/{booking_id}", response_model=BookingResponse)
def update_booking(booking_id: str, body: BookingUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_booking(store, booking_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Booking not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/bookings/{booking_id}", status_code=204)
def delete_booking(booking_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_booking(store, booking_id)
    if not result:
        raise HTTPException(status_code=404, detail="Booking not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return None


@router.get("/bookings/{booking_id}/estimate-fare", response_model=FareEstimate)
def estimate_booking_fare(booking_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.estimate_booking_fare(store, booking_id)
    if not result:
        raise HTTPException(status_code=404, detail="Booking not found")
    return result


# Trip endpoints
@router.get("/trips", response_model=PaginatedTrips)
def list_trips(
    status: Optional[str] = Query(default=None),
    driver_id: Optional[str] = Query(default=None),
    booking_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_trips(
        store, status=status, driver_id=driver_id, booking_id=booking_id,
        date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.get("/trips/{trip_id}", response_model=TripResponse)
def get_trip(trip_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_trip(store, trip_id)
    if not result:
        raise HTTPException(status_code=404, detail="Trip not found")
    return result


@router.put("/trips/{trip_id}/status", response_model=TripResponse)
def update_trip_status(trip_id: str, body: TripStatusUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_trip_status(store, trip_id, body.status, body.notes)
    if not result:
        raise HTTPException(status_code=404, detail="Trip not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/trips/{trip_id}/proof-of-delivery", response_model=TripResponse)
def upload_proof_of_delivery(trip_id: str, body: ProofOfDelivery, store: dict[str, Any] = Depends(get_store)):
    result = core.upload_proof_of_delivery(
        store, trip_id, body.signature_url, body.photo_url, body.recipient_name, body.notes
    )
    if not result:
        raise HTTPException(status_code=404, detail="Trip not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/trips/{trip_id}/reassign", response_model=TripResponse)
def reassign_trip(trip_id: str, body: TripReassign, store: dict[str, Any] = Depends(get_store)):
    result = core.reassign_trip(store, trip_id, body.driver_id, body.reason)
    if not result:
        raise HTTPException(status_code=404, detail="Trip not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dispatch endpoints
@router.post("/dispatch/auto-assign", response_model=TripResponse, status_code=201)
def auto_assign_booking(body: AutoAssignRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.auto_assign_booking(store, body.booking_id)
    if not result:
        raise HTTPException(status_code=404, detail="Booking not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/dispatch/available-drivers", response_model=AvailableDriversResponse)
def list_available_drivers(
    latitude: float = Query(...),
    longitude: float = Query(...),
    vehicle_type: Optional[str] = Query(default=None),
    radius_km: float = Query(default=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_available_drivers(store, latitude, longitude, vehicle_type, radius_km)


# Rating endpoints
@router.get("/ratings", response_model=PaginatedRatings)
def list_ratings(
    trip_id: Optional[str] = Query(default=None),
    driver_id: Optional[str] = Query(default=None),
    customer_id: Optional[str] = Query(default=None),
    min_score: Optional[int] = Query(default=None, ge=1, le=5),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_ratings(
        store, trip_id=trip_id, driver_id=driver_id, customer_id=customer_id,
        min_score=min_score, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/ratings", response_model=RatingResponse, status_code=201)
def create_rating(body: RatingCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_rating(store, body)
    if not result:
        raise HTTPException(status_code=404, detail="Trip not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, date_from, date_to)