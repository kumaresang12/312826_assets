import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from src.schemas import GuestCreate, GuestUpdate, RoomCreate, RoomUpdate, ReservationCreate, ReservationUpdate
from fastapi import HTTPException

_GUEST_COLLECTION = "guests"
_ROOM_COLLECTION = "rooms"
_RESERVATION_COLLECTION = "reservations"

# Guest functions
def create_guest(store: dict[str, Any], data: GuestCreate) -> dict:
    # Check email uniqueness
    for guest in store[_GUEST_COLLECTION].values():
        if guest["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[_GUEST_COLLECTION][record_id] = record
    return record

def get_guests(store: dict[str, Any], search: str = None, status: str = None, 
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_GUEST_COLLECTION].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in i.get("first_name", "").lower() or
                search_lower in i.get("last_name", "").lower() or
                search_lower in i.get("email", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "guests": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_guest(store: dict[str, Any], guest_id: str) -> Optional[dict]:
    return store[_GUEST_COLLECTION].get(guest_id)

def update_guest(store: dict[str, Any], guest_id: str, data: GuestUpdate) -> Optional[dict]:
    record = store[_GUEST_COLLECTION].get(guest_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being updated
    if "email" in update_data:
        for other_id, guest in store[_GUEST_COLLECTION].items():
            if other_id != guest_id and guest["email"] == update_data["email"]:
                raise HTTPException(status_code=422, detail="Email already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_guest(store: dict[str, Any], guest_id: str) -> bool:
    if guest_id not in store[_GUEST_COLLECTION]:
        return False
    
    # Check for active reservations
    for reservation in store[_RESERVATION_COLLECTION].values():
        if reservation["guest_id"] == guest_id and reservation["status"] in ["confirmed", "checked_in"]:
            raise HTTPException(status_code=422, detail="Cannot delete guest with active reservations")
    
    del store[_GUEST_COLLECTION][guest_id]
    return True

# Room functions
def create_room(store: dict[str, Any], data: RoomCreate) -> dict:
    # Check room_number uniqueness
    for room in store[_ROOM_COLLECTION].values():
        if room["room_number"] == data.room_number:
            raise HTTPException(status_code=422, detail="Room number already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "available",
        "created_at": now,
        "updated_at": now,
    }
    store[_ROOM_COLLECTION][record_id] = record
    return record

def get_rooms(store: dict[str, Any], status: str = None, room_type: str = None,
              floor: int = None, page: int = 1, page_size: int = 50) -> dict:
    items = list(store[_ROOM_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by room_type
    if room_type:
        items = [i for i in items if i.get("room_type") == room_type]
    
    # Filter by floor
    if floor is not None:
        items = [i for i in items if i.get("floor") == floor]
    
    # Sort by room_number
    items.sort(key=lambda i: i.get("room_number", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "rooms": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_room(store: dict[str, Any], room_id: str) -> Optional[dict]:
    return store[_ROOM_COLLECTION].get(room_id)

def update_room(store: dict[str, Any], room_id: str, data: RoomUpdate) -> Optional[dict]:
    record = store[_ROOM_COLLECTION].get(room_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check room_number uniqueness if being updated
    if "room_number" in update_data:
        for other_id, room in store[_ROOM_COLLECTION].items():
            if other_id != room_id and room["room_number"] == update_data["room_number"]:
                raise HTTPException(status_code=422, detail="Room number already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Reservation functions
def _next_reservation_number(store: dict[str, Any]) -> str:
    count = len(store[_RESERVATION_COLLECTION])
    return f"RES-{count + 1:04d}"

def create_reservation(store: dict[str, Any], data: ReservationCreate) -> dict:
    # Validate guest exists
    if data.guest_id not in store[_GUEST_COLLECTION]:
        raise HTTPException(status_code=404, detail="Guest not found")
    
    # Validate room exists
    if data.room_id not in store[_ROOM_COLLECTION]:
        raise HTTPException(status_code=404, detail="Room not found")
    
    # Validate dates
    if data.check_out_date <= data.check_in_date:
        raise HTTPException(status_code=422, detail="Check-out date must be after check-in date")
    
    # Check room availability for the dates
    for reservation in store[_RESERVATION_COLLECTION].values():
        if (reservation["room_id"] == data.room_id and 
            reservation["status"] in ["confirmed", "checked_in"] and
            not (data.check_out_date <= date.fromisoformat(reservation["check_in_date"]) or 
                 data.check_in_date >= date.fromisoformat(reservation["check_out_date"]))):
            raise HTTPException(status_code=422, detail="Room is not available for the selected dates")
    
    # Check capacity
    room = store[_ROOM_COLLECTION][data.room_id]
    if data.adults + data.children > room["capacity"]:
        raise HTTPException(status_code=422, detail="Total guests exceed room capacity")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "reservation_number": _next_reservation_number(store),
        **data.model_dump(),
        "check_in_date": data.check_in_date.isoformat(),
        "check_out_date": data.check_out_date.isoformat(),
        "status": "confirmed",
        "actual_check_in": None,
        "actual_check_out": None,
        "staff_notes": None,
        "final_charges": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_RESERVATION_COLLECTION][record_id] = record
    
    # Include guest and room data in response
    record["guest"] = store[_GUEST_COLLECTION][data.guest_id]
    record["room"] = store[_ROOM_COLLECTION][data.room_id]
    return record

def get_reservations(store: dict[str, Any], guest_id: str = None, room_number: str = None,
                    status: str = None, check_in_date: str = None, 
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_RESERVATION_COLLECTION].values())
    
    # Filter by guest_id
    if guest_id:
        items = [i for i in items if i.get("guest_id") == guest_id]
    
    # Filter by room_number
    if room_number:
        room_ids = [r["id"] for r in store[_ROOM_COLLECTION].values() 
                   if r["room_number"] == room_number]
        items = [i for i in items if i.get("room_id") in room_ids]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by check_in_date
    if check_in_date:
        items = [i for i in items if i.get("check_in_date") == check_in_date]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    # Include guest and room data
    for item in paginated:
        item["guest"] = store[_GUEST_COLLECTION].get(item["guest_id"])
        item["room"] = store[_ROOM_COLLECTION].get(item["room_id"])
    
    return {
        "reservations": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_reservation(store: dict[str, Any], reservation_id: str) -> Optional[dict]:
    reservation = store[_RESERVATION_COLLECTION].get(reservation_id)
    if reservation:
        # Include guest and room data
        reservation["guest"] = store[_GUEST_COLLECTION].get(reservation["guest_id"])
        reservation["room"] = store[_ROOM_COLLECTION].get(reservation["room_id"])
    return reservation

def update_reservation(store: dict[str, Any], reservation_id: str, data: ReservationUpdate) -> Optional[dict]:
    record = store[_RESERVATION_COLLECTION].get(reservation_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Don't allow changes to guest_id or room_id after check-in
    if record["status"] in ["checked_in", "checked_out"]:
        if "guest_id" in update_data or "room_id" in update_data:
            raise HTTPException(status_code=422, detail="Cannot change guest or room after check-in")
    
    # Validate new guest/room if provided
    if "guest_id" in update_data and update_data["guest_id"] not in store[_GUEST_COLLECTION]:
        raise HTTPException(status_code=404, detail="Guest not found")
    
    if "room_id" in update_data and update_data["room_id"] not in store[_ROOM_COLLECTION]:
        raise HTTPException(status_code=404, detail="Room not found")
    
    # Validate dates
    new_check_in = update_data.get("check_in_date", date.fromisoformat(record["check_in_date"]))
    new_check_out = update_data.get("check_out_date", date.fromisoformat(record["check_out_date"]))
    
    if new_check_out <= new_check_in:
        raise HTTPException(status_code=422, detail="Check-out date must be after check-in date")
    
    # Convert date objects to strings
    if "check_in_date" in update_data:
        update_data["check_in_date"] = update_data["check_in_date"].isoformat()
    if "check_out_date" in update_data:
        update_data["check_out_date"] = update_data["check_out_date"].isoformat()
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Include guest and room data
    record["guest"] = store[_GUEST_COLLECTION].get(record["guest_id"])
    record["room"] = store[_ROOM_COLLECTION].get(record["room_id"])
    return record

def delete_reservation(store: dict[str, Any], reservation_id: str) -> bool:
    if reservation_id not in store[_RESERVATION_COLLECTION]:
        return False
    
    reservation = store[_RESERVATION_COLLECTION][reservation_id]
    
    # Only allow deletion if status is confirmed
    if reservation["status"] != "confirmed":
        raise HTTPException(status_code=422, detail="Can only cancel confirmed reservations")
    
    # Set status to cancelled instead of deleting
    reservation["status"] = "cancelled"
    reservation["updated_at"] = datetime.utcnow()
    return True

def check_in_reservation(store: dict[str, Any], reservation_id: str, staff_id: str, notes: str = None) -> Optional[dict]:
    reservation = store[_RESERVATION_COLLECTION].get(reservation_id)
    if not reservation:
        return None
    
    if reservation["status"] != "confirmed":
        raise HTTPException(status_code=422, detail="Can only check in confirmed reservations")
    
    # Update reservation
    now = datetime.utcnow()
    reservation["status"] = "checked_in"
    reservation["actual_check_in"] = now
    reservation["staff_notes"] = notes
    reservation["updated_at"] = now
    
    # Update room status
    room = store[_ROOM_COLLECTION][reservation["room_id"]]
    room["status"] = "occupied"
    room["updated_at"] = now
    
    # Include guest and room data
    reservation["guest"] = store[_GUEST_COLLECTION].get(reservation["guest_id"])
    reservation["room"] = store[_ROOM_COLLECTION].get(reservation["room_id"])
    return reservation

def check_out_reservation(store: dict[str, Any], reservation_id: str, staff_id: str, 
                         final_charges: Decimal = None, notes: str = None) -> Optional[dict]:
    reservation = store[_RESERVATION_COLLECTION].get(reservation_id)
    if not reservation:
        return None
    
    if reservation["status"] != "checked_in":
        raise HTTPException(status_code=422, detail="Can only check out checked-in reservations")
    
    # Update reservation
    now = datetime.utcnow()
    reservation["status"] = "checked_out"
    reservation["actual_check_out"] = now
    reservation["final_charges"] = final_charges
    if notes:
        existing_notes = reservation.get("staff_notes", "")
        reservation["staff_notes"] = f"{existing_notes}\n{notes}" if existing_notes else notes
    reservation["updated_at"] = now
    
    # Update room status
    room = store[_ROOM_COLLECTION][reservation["room_id"]]
    room["status"] = "available"
    room["updated_at"] = now
    
    # Include guest and room data
    reservation["guest"] = store[_GUEST_COLLECTION].get(reservation["guest_id"])
    reservation["room"] = store[_ROOM_COLLECTION].get(reservation["room_id"])
    return reservation

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    # Seed guests
    if not store[_GUEST_COLLECTION]:
        guests_data = [
            {
                "first_name": "John",
                "last_name": "Smith", 
                "email": "john.smith@email.com",
                "phone": "+1-555-0123",
                "id_number": "P123456789",
                "nationality": "American",
                "date_of_birth": date(1985, 3, 15),
                "address": "123 Main St, New York, NY 10001",
                "vip_status": True,
                "preferences": "Ocean view, late checkout"
            },
            {
                "first_name": "Emma",
                "last_name": "Johnson",
                "email": "emma.johnson@email.com", 
                "phone": "+1-555-0456",
                "nationality": "Canadian",
                "vip_status": False
            },
            {
                "first_name": "Carlos",
                "last_name": "Rodriguez",
                "email": "carlos.rodriguez@email.com",
                "phone": "+1-555-0789",
                "id_number": "M987654321",
                "nationality": "Mexican",
                "date_of_birth": date(1978, 11, 22),
                "preferences": "Ground floor room, early checkin"
            },
            {
                "first_name": "Sophie",
                "last_name": "Chen",
                "email": "sophie.chen@email.com",
                "phone": "+1-555-0321",
                "nationality": "Chinese",
                "vip_status": True
            }
        ]
        
        for guest_data in guests_data:
            create_guest(store, GuestCreate(**guest_data))
    
    # Seed rooms
    if not store[_ROOM_COLLECTION]:
        rooms_data = [
            {
                "room_number": "101",
                "room_type": "single",
                "floor": 1,
                "capacity": 1,
                "rate": Decimal("89.99"),
                "amenities": ["WiFi", "TV", "Mini Fridge"],
                "description": "Cozy single room with city view"
            },
            {
                "room_number": "201", 
                "room_type": "double",
                "floor": 2,
                "capacity": 2,
                "rate": Decimal("129.99"),
                "amenities": ["WiFi", "TV", "Mini Fridge", "Coffee Maker"],
                "description": "Comfortable double room with queen bed"
            },
            {
                "room_number": "301",
                "room_type": "suite", 
                "floor": 3,
                "capacity": 4,
                "rate": Decimal("249.99"),
                "amenities": ["WiFi", "TV", "Mini Fridge", "Coffee Maker", "Balcony", "Sofa"],
                "description": "Spacious suite with separate living area and ocean view"
            },
            {
                "room_number": "401",
                "room_type": "deluxe",
                "floor": 4, 
                "capacity": 2,
                "rate": Decimal("199.99"),
                "amenities": ["WiFi", "TV", "Mini Fridge", "Coffee Maker", "Jacuzzi", "Fireplace"],
                "description": "Deluxe room with premium amenities"
            },
            {
                "room_number": "102",
                "room_type": "double",
                "floor": 1,
                "capacity": 2, 
                "rate": Decimal("119.99"),
                "amenities": ["WiFi", "TV", "Mini Fridge"],
                "description": "Standard double room"
            }
        ]
        
        for room_data in rooms_data:
            create_room(store, RoomCreate(**room_data))
    
    # Seed reservations
    if not store[_RESERVATION_COLLECTION]:
        guest_ids = list(store[_GUEST_COLLECTION].keys())
        room_ids = list(store[_ROOM_COLLECTION].keys())
        
        if len(guest_ids) >= 3 and len(room_ids) >= 3:
            today = date.today()
            reservations_data = [
                {
                    "guest_id": guest_ids[0],
                    "room_id": room_ids[0], 
                    "check_in_date": today + timedelta(days=1),
                    "check_out_date": today + timedelta(days=4),
                    "adults": 1,
                    "children": 0,
                    "rate": Decimal("89.99"),
                    "special_requests": "Late checkout if possible"
                },
                {
                    "guest_id": guest_ids[1],
                    "room_id": room_ids[1],
                    "check_in_date": today + timedelta(days=3),
                    "check_out_date": today + timedelta(days=7),
                    "adults": 2,
                    "children": 0, 
                    "rate": Decimal("129.99")
                },
                {
                    "guest_id": guest_ids[2],
                    "room_id": room_ids[2],
                    "check_in_date": today + timedelta(days=7),
                    "check_out_date": today + timedelta(days=12),
                    "adults": 2,
                    "children": 2,
                    "rate": Decimal("249.99"),
                    "special_requests": "Connecting room for children if available"
                }
            ]
            
            for reservation_data in reservations_data:
                create_reservation(store, ReservationCreate(**reservation_data))