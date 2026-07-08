from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date

# Base schemas
class BookingBase(BaseModel):
    customer_name: str = Field(max_length=100)
    customer_phone: str = Field(max_length=20)
    customer_email: Optional[str] = Field(None, max_length=255)
    pickup_address: str = Field(max_length=500)
    dropoff_address: str = Field(max_length=500)
    pickup_lat: float
    pickup_lng: float
    dropoff_lat: float
    dropoff_lng: float
    scheduled_at: Optional[datetime] = None
    vehicle_type: Literal['car', 'van', 'truck', 'motorcycle'] = 'car'
    notes: Optional[str] = Field(None, max_length=1000)

class BookingRequest(BookingBase):
    pass

class BookingUpdate(BaseModel):
    customer_name: Optional[str] = Field(None, max_length=100)
    customer_phone: Optional[str] = Field(None, max_length=20)
    customer_email: Optional[str] = Field(None, max_length=255)
    pickup_address: Optional[str] = Field(None, max_length=500)
    dropoff_address: Optional[str] = Field(None, max_length=500)
    pickup_lat: Optional[float] = None
    pickup_lng: Optional[float] = None
    dropoff_lat: Optional[float] = None
    dropoff_lng: Optional[float] = None
    scheduled_at: Optional[datetime] = None
    vehicle_type: Optional[Literal['car', 'van', 'truck', 'motorcycle']] = None
    notes: Optional[str] = Field(None, max_length=1000)

class BookingResponse(BookingBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    booking_number: str
    status: Literal['pending', 'confirmed', 'in_progress', 'completed', 'cancelled']
    estimated_fare: Optional[float] = None
    actual_fare: Optional[float] = None
    distance_km: Optional[float] = None
    created_at: datetime
    updated_at: datetime

class DriverBase(BaseModel):
    name: str = Field(max_length=100)
    phone: str = Field(max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    license_number: str = Field(max_length=50)
    vehicle_id: str
    status: Literal['active', 'inactive', 'available', 'busy', 'offline'] = 'active'
    current_lat: Optional[float] = None
    current_lng: Optional[float] = None

class DriverRequest(DriverBase):
    pass

class DriverUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    license_number: Optional[str] = Field(None, max_length=50)
    vehicle_id: Optional[str] = None
    status: Optional[Literal['active', 'inactive', 'available', 'busy', 'offline']] = None
    current_lat: Optional[float] = None
    current_lng: Optional[float] = None

class DriverResponse(DriverBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    driver_number: str
    rating: float = 0.00
    total_trips: int = 0
    created_at: datetime
    updated_at: datetime

class VehicleBase(BaseModel):
    license_plate: str = Field(max_length=20)
    make: str = Field(max_length=50)
    model: str = Field(max_length=50)
    year: int = Field(ge=1980, le=2030)
    vehicle_type: Literal['car', 'van', 'truck', 'motorcycle']
    color: Optional[str] = Field(None, max_length=30)
    capacity: int = Field(ge=1, le=50)
    status: Literal['active', 'maintenance', 'out_of_service'] = 'active'

class VehicleRequest(VehicleBase):
    pass

class VehicleUpdate(BaseModel):
    license_plate: Optional[str] = Field(None, max_length=20)
    make: Optional[str] = Field(None, max_length=50)
    model: Optional[str] = Field(None, max_length=50)
    year: Optional[int] = Field(None, ge=1980, le=2030)
    vehicle_type: Optional[Literal['car', 'van', 'truck', 'motorcycle']] = None
    color: Optional[str] = Field(None, max_length=30)
    capacity: Optional[int] = Field(None, ge=1, le=50)
    status: Optional[Literal['active', 'maintenance', 'out_of_service']] = None

class VehicleResponse(VehicleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mileage: Optional[float] = None
    last_maintenance: Optional[date] = None
    created_at: datetime
    updated_at: datetime

class AssignmentBase(BaseModel):
    booking_id: str
    driver_id: str
    estimated_pickup_time: Optional[datetime] = None
    estimated_duration: Optional[int] = Field(None, ge=1)
    notes: Optional[str] = Field(None, max_length=500)

class AssignmentRequest(AssignmentBase):
    pass

class AssignmentUpdate(BaseModel):
    booking_id: Optional[str] = None
    driver_id: Optional[str] = None
    estimated_pickup_time: Optional[datetime] = None
    estimated_duration: Optional[int] = Field(None, ge=1)
    notes: Optional[str] = Field(None, max_length=500)

class AssignmentResponse(AssignmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['pending', 'accepted', 'in_progress', 'completed', 'cancelled']
    assigned_at: datetime
    accepted_at: Optional[datetime] = None
    pickup_time: Optional[datetime] = None
    dropoff_time: Optional[datetime] = None
    actual_duration: Optional[int] = None
    created_at: datetime
    updated_at: datetime

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None