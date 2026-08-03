from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date, time
from decimal import Decimal

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Route Schemas
class RouteBase(BaseModel):
    planned_date: date
    vehicle_id: Optional[str] = None
    driver_id: Optional[str] = None

class CreateRouteRequest(RouteBase):
    order_ids: List[str] = Field(min_length=1, max_length=50)

class UpdateRouteRequest(BaseModel):
    planned_date: Optional[date] = None
    vehicle_id: Optional[str] = None
    driver_id: Optional[str] = None
    status: Optional[Literal['DRAFT', 'CANCELLED']] = None

class RouteResponse(RouteBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    route_number: str
    status: Literal['DRAFT', 'OPTIMIZING', 'OPTIMIZED', 'DISPATCHED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']
    total_stops: int = Field(ge=0)
    total_distance_km: float = Field(ge=0)
    estimated_duration_hours: float = Field(ge=0)
    total_weight_kg: float = Field(ge=0)
    total_volume_m3: float = Field(ge=0)
    optimization_score: Optional[float] = Field(default=None, ge=0)
    created_at: datetime
    updated_at: datetime

class RouteListResponse(BaseModel):
    items: List[RouteResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)

# Order Schemas
class OrderBase(BaseModel):
    customer_name: str = Field(max_length=100)
    delivery_address: str = Field(max_length=500)
    delivery_city: str = Field(max_length=50)
    delivery_postcode: str = Field(max_length=10)
    delivery_date: date
    weight_kg: float = Field(gt=0)
    volume_m3: float = Field(gt=0)
    pallet_positions: int = Field(ge=0)

class CreateOrderRequest(OrderBase):
    priority: Literal['LOW', 'NORMAL', 'HIGH', 'URGENT'] = 'NORMAL'
    delivery_time_window_start: Optional[time] = None
    delivery_time_window_end: Optional[time] = None
    special_requirements: Optional[str] = Field(default=None, max_length=500)

class UpdateOrderRequest(BaseModel):
    customer_name: Optional[str] = Field(default=None, max_length=100)
    delivery_address: Optional[str] = Field(default=None, max_length=500)
    delivery_city: Optional[str] = Field(default=None, max_length=50)
    delivery_postcode: Optional[str] = Field(default=None, max_length=10)
    priority: Optional[Literal['LOW', 'NORMAL', 'HIGH', 'URGENT']] = None
    delivery_date: Optional[date] = None
    delivery_time_window_start: Optional[time] = None
    delivery_time_window_end: Optional[time] = None
    weight_kg: Optional[float] = Field(default=None, gt=0)
    volume_m3: Optional[float] = Field(default=None, gt=0)
    pallet_positions: Optional[int] = Field(default=None, ge=0)
    special_requirements: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal['PENDING', 'CANCELLED']] = None

class OrderResponse(OrderBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    order_number: str
    delivery_city: str
    delivery_postcode: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    status: Literal['PENDING', 'ASSIGNED', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED']
    priority: Literal['LOW', 'NORMAL', 'HIGH', 'URGENT']
    delivery_time_window_start: Optional[time] = None
    delivery_time_window_end: Optional[time] = None
    special_requirements: Optional[str] = None
    route_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class OrderListResponse(BaseModel):
    items: List[OrderResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)

# Vehicle Schemas
class VehicleBase(BaseModel):
    registration: str = Field(max_length=15)
    vehicle_type: Literal['VAN', 'TRUCK']
    max_weight_kg: float = Field(gt=0)
    max_volume_m3: float = Field(gt=0)
    max_pallet_positions: int = Field(gt=0)

class CreateVehicleRequest(VehicleBase):
    hazmat_capable: bool = False
    daily_cost: float = Field(ge=0)
    cost_per_km: float = Field(ge=0)
    cost_per_hour: float = Field(ge=0)

class UpdateVehicleRequest(BaseModel):
    registration: Optional[str] = Field(default=None, max_length=15)
    status: Optional[Literal['AVAILABLE', 'ASSIGNED', 'IN_USE', 'MAINTENANCE']] = None
    hazmat_capable: Optional[bool] = None
    daily_cost: Optional[float] = Field(default=None, ge=0)
    cost_per_km: Optional[float] = Field(default=None, ge=0)
    cost_per_hour: Optional[float] = Field(default=None, ge=0)

class VehicleResponse(VehicleBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    status: Literal['AVAILABLE', 'ASSIGNED', 'IN_USE', 'MAINTENANCE']
    hazmat_capable: bool
    daily_cost: float = Field(ge=0)
    cost_per_km: float = Field(ge=0)
    cost_per_hour: float = Field(ge=0)
    created_at: datetime
    updated_at: datetime

# Driver Schemas
class DriverBase(BaseModel):
    name: str = Field(max_length=100)
    license_type: Literal['B', 'C1', 'C']

class CreateDriverRequest(DriverBase):
    experience_years: int = Field(default=0, ge=0)
    max_hours_daily: int = Field(default=10, ge=1, le=10)
    max_hours_weekly: int = Field(default=48, ge=1, le=48)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=100)

class UpdateDriverRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    license_type: Optional[Literal['B', 'C1', 'C']] = None
    status: Optional[Literal['AVAILABLE', 'ASSIGNED', 'OFF_DUTY', 'ON_LEAVE']] = None
    experience_years: Optional[int] = Field(default=None, ge=0)
    max_hours_daily: Optional[int] = Field(default=None, ge=1, le=10)
    max_hours_weekly: Optional[int] = Field(default=None, ge=1, le=48)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=100)

class DriverResponse(DriverBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    status: Literal['AVAILABLE', 'ASSIGNED', 'OFF_DUTY', 'ON_LEAVE']
    experience_years: int = Field(ge=0)
    max_hours_daily: int = Field(ge=1, le=10)
    max_hours_weekly: int = Field(ge=1, le=48)
    phone: Optional[str] = None
    email: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Fleet Response
class FleetSummary(BaseModel):
    total_vehicles: int = Field(ge=0)
    available_vehicles: int = Field(ge=0)
    total_drivers: int = Field(ge=0)
    available_drivers: int = Field(ge=0)

class FleetResponse(BaseModel):
    vehicles: List[VehicleResponse]
    drivers: List[DriverResponse]
    summary: FleetSummary