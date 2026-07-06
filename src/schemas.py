from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Literal
from datetime import datetime, date

# Error Response
class ErrorResponse(BaseModel):
    status_code: int = Field(example=422)
    error_type: str = Field(example="validation_error")
    message: str = Field(example="Invalid input")
    details: Optional[dict] = None

# Vehicle Schemas
class VehicleBase(BaseModel):
    license_plate: str = Field(max_length=20)
    vehicle_type: Literal["van", "truck", "motorcycle"]
    vin: str = Field(max_length=17)
    make: Optional[str] = Field(None, max_length=50)
    model: Optional[str] = Field(None, max_length=50)
    year: Optional[int] = Field(None, ge=1900, le=2100)
    capacity_kg: Optional[float] = Field(None, ge=0)
    fuel_type: Optional[Literal["gasoline", "diesel", "electric", "hybrid"]] = None
    depot_id: str = Field(description="UUID format")
    notes: Optional[str] = Field(None, max_length=500)

class VehicleRequest(VehicleBase):
    status: Optional[Literal["active", "maintenance", "inactive"]] = "active"

class VehicleUpdate(BaseModel):
    license_plate: Optional[str] = Field(None, max_length=20)
    vehicle_type: Optional[Literal["van", "truck", "motorcycle"]] = None
    vin: Optional[str] = Field(None, max_length=17)
    make: Optional[str] = Field(None, max_length=50)
    model: Optional[str] = Field(None, max_length=50)
    year: Optional[int] = Field(None, ge=1900, le=2100)
    capacity_kg: Optional[float] = Field(None, ge=0)
    fuel_type: Optional[Literal["gasoline", "diesel", "electric", "hybrid"]] = None
    status: Optional[Literal["active", "maintenance", "inactive"]] = None
    depot_id: Optional[str] = None
    notes: Optional[str] = Field(None, max_length=500)

class VehicleResponse(VehicleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["active", "maintenance", "inactive"]
    created_at: datetime
    updated_at: datetime

# Driver Schemas
class DriverBase(BaseModel):
    name: str = Field(max_length=100)
    employee_id: str = Field(max_length=20)
    license_number: str = Field(max_length=30)
    phone: str = Field(max_length=20)
    license_expiry: Optional[date] = None
    email: Optional[str] = Field(None, max_length=100)
    hire_date: Optional[date] = None
    notes: Optional[str] = Field(None, max_length=500)

class DriverRequest(DriverBase):
    status: Optional[Literal["active", "on_shift", "off_shift", "inactive"]] = "active"

class DriverUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    employee_id: Optional[str] = Field(None, max_length=20)
    license_number: Optional[str] = Field(None, max_length=30)
    phone: Optional[str] = Field(None, max_length=20)
    license_expiry: Optional[date] = None
    email: Optional[str] = Field(None, max_length=100)
    status: Optional[Literal["active", "on_shift", "off_shift", "inactive"]] = None
    hire_date: Optional[date] = None
    notes: Optional[str] = Field(None, max_length=500)

class DriverResponse(DriverBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["active", "on_shift", "off_shift", "inactive"]
    created_at: datetime
    updated_at: datetime

# Delivery Schemas
class DeliveryBase(BaseModel):
    customer_name: str = Field(max_length=100)
    delivery_address: str = Field(max_length=200)
    delivery_date: date
    customer_phone: Optional[str] = Field(None, max_length=20)
    delivery_city: Optional[str] = Field(None, max_length=50)
    delivery_postal_code: Optional[str] = Field(None, max_length=10)
    time_window_start: Optional[str] = Field(None, max_length=5)
    time_window_end: Optional[str] = Field(None, max_length=5)
    package_count: Optional[int] = Field(1, ge=1)
    weight_kg: Optional[float] = Field(None, ge=0)
    special_instructions: Optional[str] = Field(None, max_length=300)
    driver_id: Optional[str] = None
    vehicle_id: Optional[str] = None

class DeliveryRequest(DeliveryBase):
    status: Optional[Literal["pending", "assigned", "in_transit", "delivered", "failed"]] = "pending"

class DeliveryUpdate(BaseModel):
    customer_name: Optional[str] = Field(None, max_length=100)
    delivery_address: Optional[str] = Field(None, max_length=200)
    delivery_date: Optional[date] = None
    customer_phone: Optional[str] = Field(None, max_length=20)
    delivery_city: Optional[str] = Field(None, max_length=50)
    delivery_postal_code: Optional[str] = Field(None, max_length=10)
    time_window_start: Optional[str] = Field(None, max_length=5)
    time_window_end: Optional[str] = Field(None, max_length=5)
    package_count: Optional[int] = Field(None, ge=1)
    weight_kg: Optional[float] = Field(None, ge=0)
    special_instructions: Optional[str] = Field(None, max_length=300)
    driver_id: Optional[str] = None
    vehicle_id: Optional[str] = None
    status: Optional[Literal["pending", "assigned", "in_transit", "delivered", "failed"]] = None

class DeliveryResponse(DeliveryBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    delivery_number: str
    status: Literal["pending", "assigned", "in_transit", "delivered", "failed"]
    delivered_at: Optional[datetime] = None
    proof_of_delivery_url: Optional[str] = Field(None, max_length=200)
    created_at: datetime
    updated_at: datetime

# Tracking Schemas
class TrackingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    vehicle_id: str
    driver_id: Optional[str] = None
    delivery_id: Optional[str] = None
    latitude: float
    longitude: float
    speed_kmh: Optional[float] = Field(None, ge=0)
    heading: Optional[int] = Field(None, ge=0, le=360)
    timestamp: datetime

# Paginated Response Schemas
class VehicleListResponse(BaseModel):
    items: list[VehicleResponse]
    total: int
    page: int
    page_size: int

class DriverListResponse(BaseModel):
    items: list[DriverResponse]
    total: int
    page: int
    page_size: int

class DeliveryListResponse(BaseModel):
    items: list[DeliveryResponse]
    total: int
    page: int
    page_size: int

class TrackingListResponse(BaseModel):
    items: list[TrackingResponse]