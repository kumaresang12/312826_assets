from datetime import datetime
from typing import Optional, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Customer Schemas
class CustomerBase(BaseModel):
    name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    default_address: Optional[str] = Field(None, max_length=500)


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    default_address: Optional[str] = Field(None, max_length=500)


class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    total_bookings: int = 0
    created_at: datetime
    updated_at: datetime


# Vehicle Schemas
class VehicleBase(BaseModel):
    license_plate: str = Field(..., max_length=20)
    type: Literal["sedan", "suv", "van", "truck"]
    make: str = Field(..., max_length=100)
    model: str = Field(..., max_length=100)
    year: int = Field(..., ge=2000, le=2030)
    color: Optional[str] = Field(None, max_length=50)
    capacity: int = Field(default=4, ge=1, le=20)


class VehicleCreate(VehicleBase):
    pass


class VehicleUpdate(BaseModel):
    license_plate: Optional[str] = Field(None, max_length=20)
    type: Optional[Literal["sedan", "suv", "van", "truck"]] = None
    make: Optional[str] = Field(None, max_length=100)
    model: Optional[str] = Field(None, max_length=100)
    year: Optional[int] = Field(None, ge=2000, le=2030)
    color: Optional[str] = Field(None, max_length=50)
    capacity: Optional[int] = Field(None, ge=1, le=20)
    status: Optional[Literal["active", "maintenance", "inactive"]] = None


class VehicleResponse(VehicleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["active", "maintenance", "inactive"] = "active"
    assigned_driver_id: Optional[str] = None
    assigned_driver_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Driver Schemas
class DriverBase(BaseModel):
    name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    license_number: str = Field(..., max_length=50)


class DriverCreate(DriverBase):
    vehicle_id: Optional[str] = None


class DriverUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    license_number: Optional[str] = Field(None, max_length=50)
    vehicle_id: Optional[str] = None
    status: Optional[Literal["available", "on_duty", "busy", "offline"]] = None


class DriverResponse(DriverBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["available", "on_duty", "busy", "offline"] = "offline"
    rating: float = 5.0
    total_trips: int = 0
    trips_today: int = 0
    acceptance_rate: float = 1.0
    current_latitude: Optional[float] = None
    current_longitude: Optional[float] = None
    vehicle_id: Optional[str] = None
    vehicle_license_plate: Optional[str] = None
    vehicle_type: Optional[Literal["sedan", "suv", "van", "truck"]] = None
    created_at: datetime
    updated_at: datetime


class DriverLocationUpdate(BaseModel):
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)


# Booking Schemas
class BookingBase(BaseModel):
    customer_id: str
    pickup_address: str = Field(..., max_length=500)
    pickup_latitude: float = Field(..., ge=-90, le=90)
    pickup_longitude: float = Field(..., ge=-180, le=180)
    dropoff_address: str = Field(..., max_length=500)
    dropoff_latitude: float = Field(..., ge=-90, le=90)
    dropoff_longitude: float = Field(..., ge=-180, le=180)
    scheduled_pickup_time: datetime
    vehicle_type: Literal["sedan", "suv", "van", "truck"]
    passenger_count: int = Field(default=1, ge=1, le=10)
    special_instructions: Optional[str] = Field(None, max_length=1000)


class BookingCreate(BookingBase):
    pass


class BookingUpdate(BaseModel):
    pickup_address: Optional[str] = Field(None, max_length=500)
    pickup_latitude: Optional[float] = Field(None, ge=-90, le=90)
    pickup_longitude: Optional[float] = Field(None, ge=-180, le=180)
    dropoff_address: Optional[str] = Field(None, max_length=500)
    dropoff_latitude: Optional[float] = Field(None, ge=-90, le=90)
    dropoff_longitude: Optional[float] = Field(None, ge=-180, le=180)
    scheduled_pickup_time: Optional[datetime] = None
    vehicle_type: Optional[Literal["sedan", "suv", "van", "truck"]] = None
    passenger_count: Optional[int] = Field(None, ge=1, le=10)
    special_instructions: Optional[str] = Field(None, max_length=1000)
    status: Optional[Literal["pending", "confirmed", "cancelled"]] = None


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    booking_number: str
    customer_id: str
    customer_name: Optional[str] = None
    pickup_address: str
    pickup_latitude: float
    pickup_longitude: float
    dropoff_address: str
    dropoff_latitude: float
    dropoff_longitude: float
    scheduled_pickup_time: datetime
    vehicle_type: Literal["sedan", "suv", "van", "truck"]
    passenger_count: int
    special_instructions: Optional[str] = None
    status: Literal["pending", "confirmed", "assigned", "in_progress", "completed", "cancelled"]
    estimated_fare: Optional[float] = None
    estimated_distance_km: Optional[float] = None
    estimated_duration_minutes: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class FareEstimate(BaseModel):
    estimated_fare: float
    distance_km: float
    estimated_duration_minutes: int


# Trip Schemas
class TripResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    trip_number: str
    booking_id: str
    booking_number: Optional[str] = None
    driver_id: str
    driver_name: Optional[str] = None
    customer_name: Optional[str] = None
    pickup_address: Optional[str] = None
    dropoff_address: Optional[str] = None
    scheduled_pickup_time: Optional[datetime] = None
    status: Literal["assigned", "en_route_pickup", "arrived_pickup", "in_transit", "arrived_dropoff", "completed", "cancelled"]
    assigned_at: datetime
    pickup_started_at: Optional[datetime] = None
    pickup_arrived_at: Optional[datetime] = None
    trip_started_at: Optional[datetime] = None
    trip_completed_at: Optional[datetime] = None
    estimated_arrival_time: Optional[datetime] = None
    actual_fare: Optional[float] = None
    actual_distance_km: Optional[float] = None
    proof_signature_url: Optional[str] = None
    proof_photo_url: Optional[str] = None
    proof_recipient_name: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TripStatusUpdate(BaseModel):
    status: Literal["en_route_pickup", "arrived_pickup", "in_transit", "arrived_dropoff", "completed", "cancelled"]
    notes: Optional[str] = Field(None, max_length=500)


class ProofOfDelivery(BaseModel):
    signature_url: str = Field(..., max_length=500)
    photo_url: Optional[str] = Field(None, max_length=500)
    recipient_name: Optional[str] = Field(None, max_length=100)
    notes: Optional[str] = Field(None, max_length=500)


class TripReassign(BaseModel):
    driver_id: str
    reason: str = Field(..., max_length=500)


# Dispatch Schemas
class AutoAssignRequest(BaseModel):
    booking_id: str


class AvailableDriverScore(BaseModel):
    driver: DriverResponse
    distance_km: float
    proximity_score: float
    utilization_score: float
    rating_score: float
    acceptance_score: float
    total_score: float


class AvailableDriversResponse(BaseModel):
    items: list[AvailableDriverScore]


# Rating Schemas
class RatingCreate(BaseModel):
    trip_id: str
    score: int = Field(..., ge=1, le=5)
    comment: Optional[str] = Field(None, max_length=1000)


class RatingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    trip_id: str
    trip_number: Optional[str] = None
    driver_id: str
    driver_name: Optional[str] = None
    customer_id: str
    customer_name: Optional[str] = None
    score: int
    comment: Optional[str] = None
    created_at: datetime


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_bookings: int
    active_trips: int
    completed_trips: int
    available_drivers: int
    busy_drivers: int
    avg_dispatch_time_seconds: Optional[float] = None
    avg_rating: Optional[float] = None
    bookings_by_status: dict[str, int]
    trips_by_status: dict[str, int]


# Paginated Responses
class PaginatedBookings(BaseModel):
    items: list[BookingResponse]
    total: int
    page: int
    page_size: int


class PaginatedDrivers(BaseModel):
    items: list[DriverResponse]
    total: int
    page: int
    page_size: int


class PaginatedTrips(BaseModel):
    items: list[TripResponse]
    total: int
    page: int
    page_size: int


class PaginatedCustomers(BaseModel):
    items: list[CustomerResponse]
    total: int
    page: int
    page_size: int


class PaginatedVehicles(BaseModel):
    items: list[VehicleResponse]
    total: int
    page: int
    page_size: int


class PaginatedRatings(BaseModel):
    items: list[RatingResponse]
    total: int
    page: int
    page_size: int