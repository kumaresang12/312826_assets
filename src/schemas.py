from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Guest schemas
class GuestBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: str = Field(max_length=20)
    id_number: Optional[str] = Field(None, max_length=50)
    nationality: Optional[str] = Field(None, max_length=100)
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(None, max_length=500)
    vip_status: bool = False
    preferences: Optional[str] = Field(None, max_length=1000)

class GuestCreate(GuestBase):
    pass

class GuestUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    id_number: Optional[str] = Field(None, max_length=50)
    nationality: Optional[str] = Field(None, max_length=100)
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(None, max_length=500)
    vip_status: Optional[bool] = None
    preferences: Optional[str] = Field(None, max_length=1000)

class GuestResponse(GuestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['active', 'checked_out', 'blacklisted']
    created_at: datetime
    updated_at: datetime

# Room schemas
class RoomBase(BaseModel):
    room_number: str = Field(max_length=10)
    room_type: Literal['single', 'double', 'suite', 'deluxe']
    floor: int = Field(ge=1)
    capacity: int = Field(ge=1, default=2)
    rate: Decimal = Field(ge=0)
    amenities: Optional[List[str]] = None
    description: Optional[str] = Field(None, max_length=500)

class RoomCreate(RoomBase):
    pass

class RoomUpdate(BaseModel):
    room_number: Optional[str] = Field(None, max_length=10)
    room_type: Optional[Literal['single', 'double', 'suite', 'deluxe']] = None
    floor: Optional[int] = Field(None, ge=1)
    capacity: Optional[int] = Field(None, ge=1)
    rate: Optional[Decimal] = Field(None, ge=0)
    amenities: Optional[List[str]] = None
    description: Optional[str] = Field(None, max_length=500)

class RoomResponse(RoomBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['available', 'occupied', 'maintenance', 'cleaning']
    created_at: datetime
    updated_at: datetime

# Reservation schemas
class ReservationBase(BaseModel):
    guest_id: str
    room_id: str
    check_in_date: date
    check_out_date: date
    adults: int = Field(ge=1, default=1)
    children: int = Field(ge=0, default=0)
    special_requests: Optional[str] = Field(None, max_length=1000)
    rate: Decimal = Field(ge=0)

class ReservationCreate(ReservationBase):
    pass

class ReservationUpdate(BaseModel):
    guest_id: Optional[str] = None
    room_id: Optional[str] = None
    check_in_date: Optional[date] = None
    check_out_date: Optional[date] = None
    adults: Optional[int] = Field(None, ge=1)
    children: Optional[int] = Field(None, ge=0)
    special_requests: Optional[str] = Field(None, max_length=1000)
    rate: Optional[Decimal] = Field(None, ge=0)

class ReservationResponse(ReservationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    reservation_number: str
    status: Literal['confirmed', 'checked_in', 'checked_out', 'cancelled']
    actual_check_in: Optional[datetime] = None
    actual_check_out: Optional[datetime] = None
    staff_notes: Optional[str] = Field(None, max_length=1000)
    final_charges: Optional[Decimal] = Field(None, ge=0)
    guest: Optional[GuestResponse] = None
    room: Optional[RoomResponse] = None
    created_at: datetime
    updated_at: datetime

class CheckInRequest(BaseModel):
    staff_id: str
    notes: Optional[str] = Field(None, max_length=500)

class CheckOutRequest(BaseModel):
    staff_id: str
    final_charges: Optional[Decimal] = Field(None, ge=0)
    notes: Optional[str] = Field(None, max_length=500)