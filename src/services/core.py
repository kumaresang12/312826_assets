import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from decimal import Decimal
from src.schemas import (
    RoomCreateRequest, RoomUpdateRequest, BookingCreateRequest, BookingUpdateRequest,
    PaymentCreateRequest, DailyOccupancy, OccupancyReport, DailyRevenue, RevenueReport
)
from src.database import get_store

# Collection constants
PROPERTIES_COLLECTION = "properties"
ROOMS_COLLECTION = "rooms"
BOOKINGS_COLLECTION = "bookings"
PAYMENTS_COLLECTION = "payments"

# Utility functions
def property_exists(store: dict[str, Any], property_id: str) -> bool:
    """Check if a property exists in the store."""
    return property_id in store[PROPERTIES_COLLECTION]

def room_number_exists(store: dict[str, Any], property_id: str, room_number: str) -> bool:
    """Check if a room number already exists within a property."""
    for room in store[ROOMS_COLLECTION].values():
        if room["property_id"] == property_id and room["number"] == room_number:
            return True
    return False

def _next_booking_number(store: dict[str, Any]) -> str:
    """Generate next booking number in format BK-NNNN."""
    count = len(store[BOOKINGS_COLLECTION])
    return f"BK-{count + 1:04d}"

def _calculate_nights(check_in: date, check_out: date) -> int:
    """Calculate number of nights between dates."""
    return (check_out - check_in).days

def _calculate_total_amount(room_price: Decimal, nights: int) -> Decimal:
    """Calculate total booking amount."""
    return room_price * nights

def is_room_available(store: dict[str, Any], room_id: str, check_in: date, check_out: date, exclude_booking: str = None) -> bool:
    """Check if room is available for given date range."""
    for booking in store[BOOKINGS_COLLECTION].values():
        if (booking["room_id"] == room_id and 
            booking["status"] in ["confirmed", "checked_in"] and
            booking["id"] != exclude_booking):
            
            booking_start = datetime.strptime(booking["check_in_date"], "%Y-%m-%d").date()
            booking_end = datetime.strptime(booking["check_out_date"], "%Y-%m-%d").date()
            
            # Check for overlap
            if not (check_out <= booking_start or check_in >= booking_end):
                return False
    return True

# Room CRUD operations
def create_room(store: dict[str, Any], property_id: str, data: RoomCreateRequest) -> dict:
    """Create a new room."""
    room_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    room = {
        "id": room_id,
        "property_id": property_id,
        "number": data.number,
        "room_type": data.room_type,
        "capacity": data.capacity,
        "base_price": data.base_price,
        "status": "available",
        "amenities": data.amenities or [],
        "description": data.description,
        "created_at": now,
        "updated_at": now,
    }
    store[ROOMS_COLLECTION][room_id] = room
    return room

def get_room(store: dict[str, Any], room_id: str) -> Optional[dict]:
    """Get a room by ID."""
    return store[ROOMS_COLLECTION].get(room_id)

def get_rooms_by_property(store: dict[str, Any], property_id: str, status: Optional[str] = None,
                         room_type: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    """Get paginated rooms for a property with optional filters."""
    rooms = [room for room in store[ROOMS_COLLECTION].values() 
             if room["property_id"] == property_id]
    
    # Apply filters
    if status:
        rooms = [room for room in rooms if room["status"] == status]
    if room_type:
        rooms = [room for room in rooms if room["room_type"] == room_type]
    
    # Sort by room number
    rooms.sort(key=lambda r: r["number"])
    
    # Paginate
    total = len(rooms)
    start = (page - 1) * page_size
    paginated = rooms[start:start + page_size]
    
    return {
        "rooms": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_room(store: dict[str, Any], room_id: str, data: RoomUpdateRequest) -> Optional[dict]:
    """Update a room."""
    room = store[ROOMS_COLLECTION].get(room_id)
    if not room:
        return None
    
    # Check for duplicate room number if number is being changed
    if data.number and data.number != room["number"]:
        if room_number_exists(store, room["property_id"], data.number):
            return None
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        room[field] = value
    room["updated_at"] = datetime.utcnow()
    
    return room

def update_room_status(store: dict[str, Any], room_id: str, status: str, notes: Optional[str] = None) -> Optional[dict]:
    """Update room status."""
    room = store[ROOMS_COLLECTION].get(room_id)
    if not room:
        return None
    
    room["status"] = status
    room["updated_at"] = datetime.utcnow()
    
    if notes:
        room["status_notes"] = notes
    
    return room

# Booking CRUD operations
def create_booking(store: dict[str, Any], data: BookingCreateRequest) -> dict:
    """Create a new booking."""
    booking_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get room to calculate pricing
    room = get_room(store, data.room_id)
    nights = _calculate_nights(data.check_in_date, data.check_out_date)
    total_amount = _calculate_total_amount(room["base_price"], nights)
    
    booking = {
        "id": booking_id,
        "booking_number": _next_booking_number(store),
        "property_id": data.property_id,
        "room_id": data.room_id,
        "guest_name": data.guest_name,
        "guest_email": data.guest_email,
        "guest_phone": data.guest_phone,
        "check_in_date": data.check_in_date.isoformat(),
        "check_out_date": data.check_out_date.isoformat(),
        "total_guests": data.total_guests,
        "status": "confirmed",
        "total_amount": total_amount,
        "special_requests": data.special_requests,
        "created_at": now,
        "updated_at": now,
    }
    store[BOOKINGS_COLLECTION][booking_id] = booking
    return _enrich_booking(store, booking)

def get_booking(store: dict[str, Any], booking_id: str) -> Optional[dict]:
    """Get a booking by ID with computed fields."""
    booking = store[BOOKINGS_COLLECTION].get(booking_id)
    if not booking:
        return None
    return _enrich_booking(store, booking)

def get_bookings(store: dict[str, Any], property_id: Optional[str] = None, 
                status: Optional[str] = None, check_in_date: Optional[date] = None,
                check_out_date: Optional[date] = None, guest_name: Optional[str] = None,
                page: int = 1, page_size: int = 20) -> dict:
    """Get paginated bookings with filters."""
    bookings = list(store[BOOKINGS_COLLECTION].values())
    
    # Apply filters
    if property_id:
        bookings = [b for b in bookings if b["property_id"] == property_id]
    if status:
        bookings = [b for b in bookings if b["status"] == status]
    if check_in_date:
        check_in_str = check_in_date.isoformat()
        bookings = [b for b in bookings if b["check_in_date"] == check_in_str]
    if check_out_date:
        check_out_str = check_out_date.isoformat()
        bookings = [b for b in bookings if b["check_out_date"] == check_out_str]
    if guest_name:
        guest_lower = guest_name.lower()
        bookings = [b for b in bookings if guest_lower in b["guest_name"].lower()]
    
    # Sort by creation date (newest first)
    bookings.sort(key=lambda b: b["created_at"], reverse=True)
    
    # Paginate
    total = len(bookings)
    start = (page - 1) * page_size
    paginated = bookings[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_booking(store, booking) for booking in paginated]
    
    return {
        "bookings": enriched,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_booking(store: dict[str, Any], booking_id: str, data: BookingUpdateRequest) -> Optional[dict]:
    """Update a booking."""
    booking = store[BOOKINGS_COLLECTION].get(booking_id)
    if not booking:
        return None
    
    # Validate room change and date availability
    room_changed = data.room_id and data.room_id != booking["room_id"]
    dates_changed = (data.check_in_date and data.check_in_date.isoformat() != booking["check_in_date"]) or \
                   (data.check_out_date and data.check_out_date.isoformat() != booking["check_out_date"])
    
    if room_changed or dates_changed:
        new_room_id = data.room_id or booking["room_id"]
        new_check_in = data.check_in_date or datetime.strptime(booking["check_in_date"], "%Y-%m-%d").date()
        new_check_out = data.check_out_date or datetime.strptime(booking["check_out_date"], "%Y-%m-%d").date()
        
        if not is_room_available(store, new_room_id, new_check_in, new_check_out, booking_id):
            return None
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        if field in ["check_in_date", "check_out_date"] and value:
            booking[field] = value.isoformat()
        else:
            booking[field] = value
    
    # Recalculate total amount if room or dates changed
    if room_changed or dates_changed:
        room = get_room(store, booking["room_id"])
        check_in = datetime.strptime(booking["check_in_date"], "%Y-%m-%d").date()
        check_out = datetime.strptime(booking["check_out_date"], "%Y-%m-%d").date()
        nights = _calculate_nights(check_in, check_out)
        booking["total_amount"] = _calculate_total_amount(room["base_price"], nights)
    
    booking["updated_at"] = datetime.utcnow()
    return _enrich_booking(store, booking)

def check_in_guest(store: dict[str, Any], booking_id: str, notes: Optional[str] = None) -> Optional[dict]:
    """Check in a guest."""
    booking = store[BOOKINGS_COLLECTION].get(booking_id)
    if not booking or booking["status"] != "confirmed":
        return None
    
    booking["status"] = "checked_in"
    booking["updated_at"] = datetime.utcnow()
    
    if notes:
        booking["check_in_notes"] = notes
    
    # Update room status to occupied
    update_room_status(store, booking["room_id"], "occupied")
    
    return _enrich_booking(store, booking)

def check_out_guest(store: dict[str, Any], booking_id: str, notes: Optional[str] = None) -> Optional[dict]:
    """Check out a guest."""
    booking = store[BOOKINGS_COLLECTION].get(booking_id)
    if not booking or booking["status"] != "checked_in":
        return None
    
    booking["status"] = "checked_out"
    booking["updated_at"] = datetime.utcnow()
    
    if notes:
        booking["check_out_notes"] = notes
    
    # Update room status to dirty
    update_room_status(store, booking["room_id"], "dirty")
    
    return _enrich_booking(store, booking)

def cancel_booking(store: dict[str, Any], booking_id: str, reason: str) -> Optional[dict]:
    """Cancel a booking."""
    booking = store[BOOKINGS_COLLECTION].get(booking_id)
    if not booking or booking["status"] in ["checked_out", "cancelled"]:
        return None
    
    booking["status"] = "cancelled"
    booking["cancellation_reason"] = reason
    booking["updated_at"] = datetime.utcnow()
    
    return _enrich_booking(store, booking)

def _enrich_booking(store: dict[str, Any], booking: dict) -> dict:
    """Add computed fields to booking."""
    # Calculate paid amount from completed payments
    paid_amount = sum(
        payment["amount"] for payment in store[PAYMENTS_COLLECTION].values()
        if payment["booking_id"] == booking["id"] and payment["status"] == "completed"
    )
    
    booking_copy = booking.copy()
    booking_copy["paid_amount"] = paid_amount
    booking_copy["balance_due"] = booking["total_amount"] - paid_amount
    
    return booking_copy

# Payment operations
def create_payment(store: dict[str, Any], booking_id: str, data: PaymentCreateRequest) -> dict:
    """Create a payment for a booking."""
    payment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    payment = {
        "id": payment_id,
        "booking_id": booking_id,
        "amount": data.amount,
        "payment_method": data.payment_method,
        "status": "completed",  # Assume payments are immediately completed
        "reference": data.reference,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[PAYMENTS_COLLECTION][payment_id] = payment
    return payment

def get_booking_payments(store: dict[str, Any], booking_id: str) -> List[dict]:
    """Get all payments for a booking."""
    return [
        payment for payment in store[PAYMENTS_COLLECTION].values()
        if payment["booking_id"] == booking_id
    ]

def refund_payment(store: dict[str, Any], payment_id: str, amount: Decimal, reason: str) -> Optional[dict]:
    """Process a refund for a payment."""
    payment = store[PAYMENTS_COLLECTION].get(payment_id)
    if not payment or payment["status"] != "completed":
        return None
    
    if amount > payment["amount"]:
        return None
    
    # Create refund record
    refund_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    refund = {
        "id": refund_id,
        "booking_id": payment["booking_id"],
        "amount": -amount,  # Negative amount for refund
        "payment_method": payment["payment_method"],
        "status": "refunded",
        "reference": f"Refund for {payment_id}",
        "notes": f"Refund: {reason}",
        "created_at": now,
        "updated_at": now,
    }
    store[PAYMENTS_COLLECTION][refund_id] = refund
    
    # Update original payment status if fully refunded
    if amount == payment["amount"]:
        payment["status"] = "refunded"
        payment["updated_at"] = now
    
    return refund

# Reporting functions
def get_occupancy_report(store: dict[str, Any], property_id: str, start_date: date, end_date: date) -> OccupancyReport:
    """Generate occupancy report for a property."""
    # Get total rooms for property
    total_rooms = len([
        room for room in store[ROOMS_COLLECTION].values()
        if room["property_id"] == property_id
    ])
    
    if total_rooms == 0:
        return OccupancyReport(
            overall_occupancy_rate=Decimal("0"),
            total_rooms=0,
            total_nights=0,
            occupied_nights=0,
            daily_occupancy=[]
        )
    
    # Calculate daily occupancy
    daily_data = []
    total_nights = 0
    occupied_nights = 0
    
    current_date = start_date
    while current_date <= end_date:
        occupied_rooms = 0
        
        # Count occupied rooms for this date
        for booking in store[BOOKINGS_COLLECTION].values():
            if (booking["property_id"] == property_id and
                booking["status"] in ["confirmed", "checked_in"]):
                
                booking_start = datetime.strptime(booking["check_in_date"], "%Y-%m-%d").date()
                booking_end = datetime.strptime(booking["check_out_date"], "%Y-%m-%d").date()
                
                if booking_start <= current_date < booking_end:
                    occupied_rooms += 1
        
        occupancy_rate = Decimal(str(occupied_rooms / total_rooms * 100)) if total_rooms > 0 else Decimal("0")
        
        daily_data.append(DailyOccupancy(
            date=current_date,
            occupied_rooms=occupied_rooms,
            total_rooms=total_rooms,
            occupancy_rate=occupancy_rate
        ))
        
        total_nights += total_rooms
        occupied_nights += occupied_rooms
        current_date += timedelta(days=1)
    
    overall_rate = Decimal(str(occupied_nights / total_nights * 100)) if total_nights > 0 else Decimal("0")
    
    return OccupancyReport(
        overall_occupancy_rate=overall_rate,
        total_rooms=total_rooms,
        total_nights=total_nights,
        occupied_nights=occupied_nights,
        daily_occupancy=daily_data
    )

def get_revenue_report(store: dict[str, Any], property_id: str, start_date: date, end_date: date) -> RevenueReport:
    """Generate revenue report for a property."""
    property_bookings = [
        booking for booking in store[BOOKINGS_COLLECTION].values()
        if booking["property_id"] == property_id and booking["status"] != "cancelled"
    ]
    
    # Filter bookings that overlap with date range
    relevant_bookings = []
    for booking in property_bookings:
        booking_start = datetime.strptime(booking["check_in_date"], "%Y-%m-%d").date()
        booking_end = datetime.strptime(booking["check_out_date"], "%Y-%m-%d").date()
        
        # Check if booking overlaps with report period
        if not (booking_end <= start_date or booking_start >= end_date):
            relevant_bookings.append(booking)
    
    total_revenue = sum(booking["total_amount"] for booking in relevant_bookings)
    total_bookings = len(relevant_bookings)
    
    # Calculate average daily rate
    total_nights = sum(
        _calculate_nights(
            datetime.strptime(booking["check_in_date"], "%Y-%m-%d").date(),
            datetime.strptime(booking["check_out_date"], "%Y-%m-%d").date()
        )
        for booking in relevant_bookings
    )
    
    adr = total_revenue / total_nights if total_nights > 0 else Decimal("0")
    
    # Get total rooms for RevPAR calculation
    total_rooms = len([
        room for room in store[ROOMS_COLLECTION].values()
        if room["property_id"] == property_id
    ])
    
    report_days = (end_date - start_date).days + 1
    available_room_nights = total_rooms * report_days
    revpar = total_revenue / available_room_nights if available_room_nights > 0 else Decimal("0")
    
    # Calculate daily revenue
    daily_data = []
    current_date = start_date
    
    while current_date <= end_date:
        daily_revenue = Decimal("0")
        daily_bookings = 0
        
        for booking in relevant_bookings:
            booking_start = datetime.strptime(booking["check_in_date"], "%Y-%m-%d").date()
            booking_end = datetime.strptime(booking["check_out_date"], "%Y-%m-%d").date()
            
            if booking_start <= current_date < booking_end:
                # Allocate daily portion of booking revenue
                nights = _calculate_nights(booking_start, booking_end)
                daily_portion = booking["total_amount"] / nights
                daily_revenue += daily_portion
                daily_bookings += 1
        
        daily_data.append(DailyRevenue(
            date=current_date,
            revenue=daily_revenue,
            bookings=daily_bookings
        ))
        
        current_date += timedelta(days=1)
    
    return RevenueReport(
        total_revenue=total_revenue,
        total_bookings=total_bookings,
        average_daily_rate=adr,
        revenue_per_available_room=revpar,
        daily_revenue=daily_data
    )

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Create sample properties first
    if not store[PROPERTIES_COLLECTION]:
        property_id1 = str(uuid.uuid4())
        property_id2 = str(uuid.uuid4())
        
        store[PROPERTIES_COLLECTION][property_id1] = {
            "id": property_id1,
            "name": "Downtown Backpackers Hostel",
            "address": "123 Main Street, Downtown",
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        
        store[PROPERTIES_COLLECTION][property_id2] = {
            "id": property_id2,
            "name": "Seaside Youth Hostel",
            "address": "456 Beach Road, Coastal Area",
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        
        # Create sample rooms
        from src.schemas import RoomCreateRequest
        
        # Rooms for property 1
        create_room(store, property_id1, RoomCreateRequest(
            number="101",
            room_type="private",
            capacity=2,
            base_price=Decimal("75.00"),
            amenities=["wifi", "ac", "bathroom"],
            description="Cozy private room with ensuite bathroom"
        ))
        
        create_room(store, property_id1, RoomCreateRequest(
            number="102",
            room_type="shared",
            capacity=4,
            base_price=Decimal("35.00"),
            amenities=["wifi", "bathroom"],
            description="Shared room with bunk beds"
        ))
        
        create_room(store, property_id1, RoomCreateRequest(
            number="201",
            room_type="dormitory",
            capacity=8,
            base_price=Decimal("25.00"),
            amenities=["wifi"],
            description="Budget dormitory room"
        ))
        
        # Rooms for property 2
        create_room(store, property_id2, RoomCreateRequest(
            number="A1",
            room_type="private",
            capacity=2,
            base_price=Decimal("85.00"),
            amenities=["wifi", "ac", "bathroom", "balcony"],
            description="Private room with ocean view"
        ))
        
        create_room(store, property_id2, RoomCreateRequest(
            number="B1",
            room_type="shared",
            capacity=6,
            base_price=Decimal("40.00"),
            amenities=["wifi", "bathroom", "balcony"],
            description="Shared room with sea breeze"
        ))
        
        # Create sample bookings
        from src.schemas import BookingCreateRequest
        
        tomorrow = date.today() + timedelta(days=1)
        next_week = tomorrow + timedelta(days=7)
        
        # Get room IDs for bookings
        room_ids = list(store[ROOMS_COLLECTION].keys())
        
        create_booking(store, BookingCreateRequest(
            property_id=property_id1,
            room_id=room_ids[0],
            guest_name="Alice Johnson",
            guest_email="alice@email.com",
            guest_phone="+1234567890",
            check_in_date=tomorrow,
            check_out_date=tomorrow + timedelta(days=3),
            total_guests=2,
            special_requests="Early check-in if possible"
        ))
        
        create_booking(store, BookingCreateRequest(
            property_id=property_id2,
            room_id=room_ids[3],
            guest_name="Bob Smith",
            guest_email="bob@email.com",
            check_in_date=next_week,
            check_out_date=next_week + timedelta(days=5),
            total_guests=1
        ))
        
        # Create sample payments
        booking_ids = list(store[BOOKINGS_COLLECTION].keys())
        
        from src.schemas import PaymentCreateRequest
        
        create_payment(store, booking_ids[0], PaymentCreateRequest(
            amount=Decimal("150.00"),
            payment_method="card",
            reference="CARD-12345",
            notes="Full payment at booking"
        ))