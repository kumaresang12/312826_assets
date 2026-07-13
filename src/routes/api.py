from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    GuestCreate, GuestUpdate, GuestResponse,
    RoomCreate, RoomUpdate, RoomResponse,
    ReservationCreate, ReservationUpdate, ReservationResponse,
    CheckInRequest, CheckOutRequest
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Guest endpoints
@router.get("/guests")
def get_guests(
    search: str = Query(default=None),
    status: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_guests(store, search=search, status=status, page=page, page_size=page_size)

@router.post("/guests", response_model=GuestResponse, status_code=201)
def create_guest(body: GuestCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_guest(store, body)

@router.get("/guests/{id}", response_model=GuestResponse)
def get_guest(id: str, store: dict[str, Any] = Depends(get_store)):
    guest = core.get_guest(store, id)
    if not guest:
        raise HTTPException(status_code=404, detail="Guest not found")
    return guest

@router.put("/guests/{id}", response_model=GuestResponse)
def update_guest(id: str, body: GuestUpdate, store: dict[str, Any] = Depends(get_store)):
    guest = core.update_guest(store, id, body)
    if not guest:
        raise HTTPException(status_code=404, detail="Guest not found")
    return guest

@router.delete("/guests/{id}", status_code=204)
def delete_guest(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_guest(store, id):
        raise HTTPException(status_code=404, detail="Guest not found")

# Room endpoints
@router.get("/rooms")
def get_rooms(
    status: str = Query(default=None),
    room_type: str = Query(default=None),
    floor: int = Query(default=None, ge=1),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_rooms(store, status=status, room_type=room_type, floor=floor, page=page, page_size=page_size)

@router.post("/rooms", response_model=RoomResponse, status_code=201)
def create_room(body: RoomCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_room(store, body)

@router.get("/rooms/{id}", response_model=RoomResponse)
def get_room(id: str, store: dict[str, Any] = Depends(get_store)):
    room = core.get_room(store, id)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    return room

@router.put("/rooms/{id}", response_model=RoomResponse)
def update_room(id: str, body: RoomUpdate, store: dict[str, Any] = Depends(get_store)):
    room = core.update_room(store, id, body)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    return room

# Reservation endpoints
@router.get("/reservations")
def get_reservations(
    guest_id: str = Query(default=None),
    room_number: str = Query(default=None),
    status: str = Query(default=None),
    check_in_date: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_reservations(
        store, 
        guest_id=guest_id,
        room_number=room_number,
        status=status,
        check_in_date=check_in_date,
        page=page,
        page_size=page_size
    )

@router.post("/reservations", response_model=ReservationResponse, status_code=201)
def create_reservation(body: ReservationCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_reservation(store, body)

@router.get("/reservations/{id}", response_model=ReservationResponse)
def get_reservation(id: str, store: dict[str, Any] = Depends(get_store)):
    reservation = core.get_reservation(store, id)
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")
    return reservation

@router.put("/reservations/{id}", response_model=ReservationResponse)
def update_reservation(id: str, body: ReservationUpdate, store: dict[str, Any] = Depends(get_store)):
    reservation = core.update_reservation(store, id, body)
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")
    return reservation

@router.delete("/reservations/{id}", status_code=204)
def delete_reservation(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_reservation(store, id):
        raise HTTPException(status_code=404, detail="Reservation not found")

@router.post("/reservations/{id}/check-in", response_model=ReservationResponse)
def check_in_reservation(id: str, body: CheckInRequest, store: dict[str, Any] = Depends(get_store)):
    reservation = core.check_in_reservation(store, id, body.staff_id, body.notes)
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")
    return reservation

@router.post("/reservations/{id}/check-out", response_model=ReservationResponse)
def check_out_reservation(id: str, body: CheckOutRequest, store: dict[str, Any] = Depends(get_store)):
    reservation = core.check_out_reservation(store, id, body.staff_id, body.final_charges, body.notes)
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")
    return reservation