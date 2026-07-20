from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Room schemas
class RoomBase(BaseModel):
    number: str = Field(max_length=20)
    room_type: Literal["private", "shared", "dormitory"]
    capacity: int = Field(ge=1, le=20)
    base_price: Decimal = Field(gt=0, decimal_places=2)
    amenities: Optional[List[Literal["wifi", "ac", "bathroom", "balcony", "tv", "fridge", "safe"]]] = None
    description: Optional[str] = Field(None, max_length=500)

class RoomCreateRequest(RoomBase):
    pass

class RoomUpdateRequest(BaseModel):
    number: Optional[str] = Field(None, max_length=20)
    room_type: Optional[Literal["private", "shared", "dormitory"]] = None
    capacity: Optional[int] = Field(None, ge=1, le=20)
    base_price: Optional[Decimal] = Field(None, gt=0, decimal_places=2)
    amenities: Optional[List[Literal["wifi", "ac", "bathroom", "balcony", "tv", "fridge", "safe"]]] = None
    description: Optional[str] = Field(None, max_length=500)

class RoomResponse(RoomBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    property_id: str
    status: Literal["available", "occupied", "dirty", "maintenance", "blocked"] = "available"
    created_at: datetime
    updated_at: datetime

class RoomStatusUpdate(BaseModel):
    status: Literal["available", "occupied", "dirty", "maintenance", "blocked"]
    notes: Optional[str] = Field(None, max_length=500)

# Booking schemas  
class BookingBase(BaseModel):
    guest_name: str = Field(max_length=100)
    guest_email: str = Field(max_length=100)
    guest_phone: Optional[str] = Field(None, max_length=20)
    check_in_date: date
    check_out_date: date
    total_guests: int = Field(ge=1)
    special_requests: Optional[str] = Field(None, max_length=500)

class BookingCreateRequest(BookingBase):
    property_id: str
    room_id: str

class BookingUpdateRequest(BaseModel):
    room_id: Optional[str] = None
    guest_name: Optional[str] = Field(None, max_length=100)
    guest_email: Optional[str] = Field(None, max_length=100)
    guest_phone: Optional[str] = Field(None, max_length=20)
    check_in_date: Optional[date] = None
    check_out_date: Optional[date] = None
    total_guests: Optional[int] = Field(None, ge=1)
    special_requests: Optional[str] = Field(None, max_length=500)

class BookingResponse(BookingBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    booking_number: str
    property_id: str
    room_id: str
    status: Literal["confirmed", "checked_in", "checked_out", "cancelled", "no_show"] = "confirmed"
    total_amount: Decimal
    paid_amount: Decimal
    balance_due: Decimal
    created_at: datetime
    updated_at: datetime

class CheckInRequest(BaseModel):
    notes: Optional[str] = Field(None, max_length=500)

class CheckOutRequest(BaseModel):
    notes: Optional[str] = Field(None, max_length=500)

class CancelBookingRequest(BaseModel):
    reason: str = Field(max_length=500)

# Payment schemas
class PaymentBase(BaseModel):
    amount: Decimal = Field(gt=0, decimal_places=2)
    payment_method: Literal["cash", "card", "bank_transfer", "e_wallet"]
    reference: Optional[str] = Field(None, max_length=100)
    notes: Optional[str] = Field(None, max_length=500)

class PaymentCreateRequest(PaymentBase):
    pass

class PaymentResponse(PaymentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    booking_id: str
    status: Literal["pending", "completed", "failed", "refunded"] = "pending"
    created_at: datetime
    updated_at: datetime

class RefundRequest(BaseModel):
    amount: Decimal = Field(gt=0, decimal_places=2)
    reason: str = Field(max_length=500)

# Report response schemas
class DailyOccupancy(BaseModel):
    date: date
    occupied_rooms: int
    total_rooms: int
    occupancy_rate: Decimal

class OccupancyReport(BaseModel):
    overall_occupancy_rate: Decimal
    total_rooms: int
    total_nights: int
    occupied_nights: int
    daily_occupancy: List[DailyOccupancy]

class DailyRevenue(BaseModel):
    date: date
    revenue: Decimal
    bookings: int

class RevenueReport(BaseModel):
    total_revenue: Decimal
    total_bookings: int
    average_daily_rate: Decimal
    revenue_per_available_room: Decimal
    daily_revenue: List[DailyRevenue]

# Paginated response wrappers
class RoomsListResponse(BaseModel):
    rooms: List[RoomResponse]
    total: int
    page: int
    page_size: int

class BookingsListResponse(BaseModel):
    bookings: List[BookingResponse]
    total: int
    page: int
    page_size: int