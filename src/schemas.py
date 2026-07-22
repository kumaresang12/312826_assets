from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Literal
from datetime import datetime, date
from decimal import Decimal

# Route schemas
class RouteBase(BaseModel):
    name: str = Field(..., max_length=100)
    route_type: Literal['fixed', 'flexible', 'express', 'circular', 'hybrid']
    origin: str = Field(..., max_length=200)
    destination: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=500)
    distance_km: Optional[Decimal] = Field(None, ge=0)
    estimated_duration_minutes: Optional[int] = Field(None, ge=1)
    status: Literal['active', 'inactive', 'maintenance'] = 'active'

class RouteCreateRequest(RouteBase):
    pass

class RouteUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    route_type: Optional[Literal['fixed', 'flexible', 'express', 'circular', 'hybrid']] = None
    origin: Optional[str] = Field(None, max_length=200)
    destination: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=500)
    distance_km: Optional[Decimal] = Field(None, ge=0)
    estimated_duration_minutes: Optional[int] = Field(None, ge=1)
    status: Optional[Literal['active', 'inactive', 'maintenance']] = None

class RouteResponse(RouteBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Vehicle schemas
class VehicleBase(BaseModel):
    license_plate: str = Field(..., max_length=20)
    vehicle_type: Literal['bus', 'minibus', 'shuttle_van', 'accessible_shuttle']
    capacity: int = Field(..., ge=1, le=100)
    make: str = Field(..., max_length=50)
    model: str = Field(..., max_length=50)
    year: int = Field(..., ge=1990, le=2030)
    vin: Optional[str] = Field(None, max_length=17)
    accessibility_features: bool = False
    gps_enabled: bool = True
    status: Literal['active', 'maintenance', 'out_of_service'] = 'active'

class VehicleCreateRequest(VehicleBase):
    pass

class VehicleUpdateRequest(BaseModel):
    license_plate: Optional[str] = Field(None, max_length=20)
    vehicle_type: Optional[Literal['bus', 'minibus', 'shuttle_van', 'accessible_shuttle']] = None
    capacity: Optional[int] = Field(None, ge=1, le=100)
    make: Optional[str] = Field(None, max_length=50)
    model: Optional[str] = Field(None, max_length=50)
    year: Optional[int] = Field(None, ge=1990, le=2030)
    vin: Optional[str] = Field(None, max_length=17)
    accessibility_features: Optional[bool] = None
    gps_enabled: Optional[bool] = None
    status: Optional[Literal['active', 'maintenance', 'out_of_service']] = None

class VehicleResponse(VehicleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Driver schemas
class DriverBase(BaseModel):
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    license_number: str = Field(..., max_length=20)
    license_class: Optional[str] = Field(None, max_length=10)
    license_expiry: Optional[date] = None
    phone: str = Field(..., max_length=20)
    email: str = Field(..., max_length=100)
    hire_date: Optional[date] = None
    status: Literal['active', 'inactive', 'on_leave'] = 'active'

class DriverCreateRequest(DriverBase):
    pass

class DriverUpdateRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    license_number: Optional[str] = Field(None, max_length=20)
    license_class: Optional[str] = Field(None, max_length=10)
    license_expiry: Optional[date] = None
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=100)
    hire_date: Optional[date] = None
    status: Optional[Literal['active', 'inactive', 'on_leave']] = None

class DriverResponse(DriverBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Booking schemas
class BookingBase(BaseModel):
    route_id: str
    trip_date: date
    passenger_name: str = Field(..., max_length=100)
    passenger_email: str = Field(..., max_length=100)
    passenger_phone: Optional[str] = Field(None, max_length=20)
    passenger_count: int = Field(..., ge=1, le=20)
    accessibility_required: bool = False
    pickup_location: Optional[str] = Field(None, max_length=200)
    dropoff_location: Optional[str] = Field(None, max_length=200)
    special_requests: Optional[str] = Field(None, max_length=500)

class BookingCreateRequest(BookingBase):
    pass

class BookingUpdateRequest(BaseModel):
    trip_date: Optional[date] = None
    passenger_name: Optional[str] = Field(None, max_length=100)
    passenger_email: Optional[str] = Field(None, max_length=100)
    passenger_phone: Optional[str] = Field(None, max_length=20)
    passenger_count: Optional[int] = Field(None, ge=1, le=20)
    accessibility_required: Optional[bool] = None
    pickup_location: Optional[str] = Field(None, max_length=200)
    dropoff_location: Optional[str] = Field(None, max_length=200)
    special_requests: Optional[str] = Field(None, max_length=500)
    status: Optional[Literal['confirmed', 'cancelled', 'completed', 'no_show']] = None

class BookingResponse(BookingBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    booking_number: str
    route_name: str
    status: Literal['confirmed', 'cancelled', 'completed', 'no_show']
    created_at: datetime
    updated_at: datetime

# Trip schemas
class TripResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    trip_number: str
    route_id: str
    route_name: str
    vehicle_id: str
    vehicle_license_plate: str
    driver_id: str
    driver_name: str
    scheduled_departure: datetime
    actual_departure: Optional[datetime] = None
    estimated_arrival: datetime
    actual_arrival: Optional[datetime] = None
    current_latitude: Optional[Decimal] = None
    current_longitude: Optional[Decimal] = None
    passenger_count: int
    status: Literal['scheduled', 'in_progress', 'completed', 'cancelled', 'delayed']
    created_at: datetime
    updated_at: datetime

# Error response schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None