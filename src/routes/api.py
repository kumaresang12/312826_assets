from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date
from src.database import get_store
from src.schemas import (
    RoomCreateRequest, RoomUpdateRequest, RoomResponse, RoomStatusUpdate,
    BookingCreateRequest, BookingUpdateRequest, BookingResponse,
    PaymentCreateRequest, PaymentResponse, RefundRequest,
    CheckInRequest, CheckOutRequest, CancelBookingRequest,
    RoomsListResponse, BookingsListResponse,
    OccupancyReport, RevenueReport
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Room endpoints
@router.get("/properties/{property_id}/rooms", response_model=RoomsListResponse)
def get_property_rooms(
    property_id: str,
    status: Optional[str] = Query(None, regex="^(available|occupied|dirty|maintenance|blocked)$"),
    room_type: Optional[str] = Query(None, regex="^(private|shared|dormitory)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    # Verify property exists
    if not core.property_exists(store, property_id):
        raise HTTPException(status_code=404, detail="Property not found")
    
    result = core.get_rooms_by_property(
        store, property_id, status, room_type, page, page_size
    )
    return result

@router.post("/properties/{property_id}/rooms", response_model=RoomResponse, status_code=201)
def create_room(
    property_id: str,
    body: RoomCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Verify property exists
    if not core.property_exists(store, property_id):
        raise HTTPException(status_code=404, detail="Property not found")
    
    # Check for duplicate room number within property
    if core.room_number_exists(store, property_id, body.number):
        raise HTTPException(status_code=422, detail="Room number already exists in this property")
    
    return core.create_room(store, property_id, body)

@router.get("/rooms/{room_id}", response_model=RoomResponse)
def get_room(room_id: str, store: dict[str, Any] = Depends(get_store)):
    room = core.get_room(store, room_id)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    return room

@router.put("/rooms/{room_id}", response_model=RoomResponse)
def update_room(
    room_id: str,
    body: RoomUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    room = core.update_room(store, room_id, body)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    return room

@router.patch("/rooms/{room_id}/status", response_model=RoomResponse)
def update_room_status(
    room_id: str,
    body: RoomStatusUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    room = core.update_room_status(store, room_id, body.status, body.notes)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    return room

# Booking endpoints
@router.get("/bookings", response_model=BookingsListResponse)
def get_bookings(
    property_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None, regex="^(confirmed|checked_in|checked_out|cancelled|no_show)$"),
    check_in_date: Optional[date] = Query(None),
    check_out_date: Optional[date] = Query(None),
    guest_name: Optional[str] = Query(None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_bookings(
        store, property_id, status, check_in_date, check_out_date,
        guest_name, page, page_size
    )

@router.post("/bookings", response_model=BookingResponse, status_code=201)
def create_booking(body: BookingCreateRequest, store: dict[str, Any] = Depends(get_store)):
    # Validate property and room exist
    if not core.property_exists(store, body.property_id):
        raise HTTPException(status_code=422, detail="Property not found")
    
    room = core.get_room(store, body.room_id)
    if not room:
        raise HTTPException(status_code=422, detail="Room not found")
    
    if room["property_id"] != body.property_id:
        raise HTTPException(status_code=422, detail="Room does not belong to specified property")
    
    # Check room availability for dates
    if not core.is_room_available(store, body.room_id, body.check_in_date, body.check_out_date):
        raise HTTPException(status_code=422, detail="Room not available for selected dates")
    
    # Validate dates
    if body.check_out_date <= body.check_in_date:
        raise HTTPException(status_code=422, detail="Check-out date must be after check-in date")
    
    # Validate guest capacity
    if body.total_guests > room["capacity"]:
        raise HTTPException(status_code=422, detail="Number of guests exceeds room capacity")
    
    return core.create_booking(store, body)

@router.get("/bookings/{booking_id}", response_model=BookingResponse)
def get_booking(booking_id: str, store: dict[str, Any] = Depends(get_store)):
    booking = core.get_booking(store, booking_id)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking

@router.put("/bookings/{booking_id}", response_model=BookingResponse)
def update_booking(
    booking_id: str,
    body: BookingUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    booking = core.update_booking(store, booking_id, body)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking

@router.post("/bookings/{booking_id}/check-in", response_model=BookingResponse)
def check_in_guest(
    booking_id: str,
    body: CheckInRequest,
    store: dict[str, Any] = Depends(get_store)
):
    booking = core.check_in_guest(store, booking_id, body.notes)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking

@router.post("/bookings/{booking_id}/check-out", response_model=BookingResponse)
def check_out_guest(
    booking_id: str,
    body: CheckOutRequest,
    store: dict[str, Any] = Depends(get_store)
):
    booking = core.check_out_guest(store, booking_id, body.notes)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking

@router.post("/bookings/{booking_id}/cancel", response_model=BookingResponse)
def cancel_booking(
    booking_id: str,
    body: CancelBookingRequest,
    store: dict[str, Any] = Depends(get_store)
):
    booking = core.cancel_booking(store, booking_id, body.reason)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking

# Payment endpoints
@router.get("/bookings/{booking_id}/payments", response_model=List[PaymentResponse])
def get_booking_payments(booking_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.get_booking(store, booking_id):
        raise HTTPException(status_code=404, detail="Booking not found")
    return core.get_booking_payments(store, booking_id)

@router.post("/bookings/{booking_id}/payments", response_model=PaymentResponse, status_code=201)
def create_payment(
    booking_id: str,
    body: PaymentCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.get_booking(store, booking_id):
        raise HTTPException(status_code=404, detail="Booking not found")
    return core.create_payment(store, booking_id, body)

@router.post("/payments/{payment_id}/refund", response_model=PaymentResponse)
def refund_payment(
    payment_id: str,
    body: RefundRequest,
    store: dict[str, Any] = Depends(get_store)
):
    payment = core.refund_payment(store, payment_id, body.amount, body.reason)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment

# Report endpoints
@router.get("/properties/{property_id}/reports/occupancy", response_model=OccupancyReport)
def get_occupancy_report(
    property_id: str,
    start_date: date = Query(...),
    end_date: date = Query(...),
    store: dict[str, Any] = Depends(get_store)
):
    if not core.property_exists(store, property_id):
        raise HTTPException(status_code=404, detail="Property not found")
    
    if end_date < start_date:
        raise HTTPException(status_code=422, detail="End date must be after start date")
    
    return core.get_occupancy_report(store, property_id, start_date, end_date)

@router.get("/properties/{property_id}/reports/revenue", response_model=RevenueReport)
def get_revenue_report(
    property_id: str,
    start_date: date = Query(...),
    end_date: date = Query(...),
    store: dict[str, Any] = Depends(get_store)
):
    if not core.property_exists(store, property_id):
        raise HTTPException(status_code=404, detail="Property not found")
    
    if end_date < start_date:
        raise HTTPException(status_code=422, detail="End date must be after start date")
    
    return core.get_revenue_report(store, property_id, start_date, end_date)