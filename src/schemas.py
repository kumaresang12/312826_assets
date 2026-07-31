from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Depot Schemas
class DepotBase(BaseModel):
    name: str = Field(..., max_length=100)
    code: str = Field(..., max_length=20)
    address: str = Field(..., max_length=255)
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    operating_hours_start: Optional[str] = None
    operating_hours_end: Optional[str] = None
    is_active: bool = True


class DepotCreate(DepotBase):
    pass


class DepotUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    code: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=255)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    operating_hours_start: Optional[str] = None
    operating_hours_end: Optional[str] = None
    is_active: Optional[bool] = None


class DepotResponse(DepotBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    vehicle_count: int = 0
    created_at: datetime
    updated_at: datetime


# Vehicle Schemas
class VehicleBase(BaseModel):
    name: str = Field(..., max_length=100)
    license_plate: str = Field(..., max_length=20)
    capacity_weight: float = Field(..., gt=0)
    capacity_volume: float = Field(..., gt=0)
    depot_id: str
    status: Literal["available", "in_transit", "maintenance", "offline"] = "available"


class VehicleCreate(VehicleBase):
    pass


class VehicleUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    license_plate: Optional[str] = Field(default=None, max_length=20)
    capacity_weight: Optional[float] = Field(default=None, gt=0)
    capacity_volume: Optional[float] = Field(default=None, gt=0)
    depot_id: Optional[str] = None
    status: Optional[Literal["available", "in_transit", "maintenance", "offline"]] = None


class VehicleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    license_plate: str
    capacity_weight: float
    capacity_volume: float
    depot_id: str
    depot_name: Optional[str] = None
    status: Literal["available", "in_transit", "maintenance", "offline"]
    created_at: datetime
    updated_at: datetime


# Shipment Schemas
class ShipmentBase(BaseModel):
    customer_name: str = Field(..., max_length=150)
    weight: float = Field(..., gt=0)
    volume: float = Field(..., gt=0)
    pickup_address: str = Field(..., max_length=255)
    pickup_latitude: float = Field(..., ge=-90, le=90)
    pickup_longitude: float = Field(..., ge=-180, le=180)
    delivery_address: str = Field(..., max_length=255)
    delivery_latitude: float = Field(..., ge=-90, le=90)
    delivery_longitude: float = Field(..., ge=-180, le=180)
    delivery_deadline: Optional[datetime] = None
    priority: Literal["low", "normal", "high", "urgent"] = "normal"
    depot_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class ShipmentCreate(ShipmentBase):
    pass


class ShipmentUpdate(BaseModel):
    customer_name: Optional[str] = Field(default=None, max_length=150)
    weight: Optional[float] = Field(default=None, gt=0)
    volume: Optional[float] = Field(default=None, gt=0)
    pickup_address: Optional[str] = Field(default=None, max_length=255)
    pickup_latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    pickup_longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    delivery_address: Optional[str] = Field(default=None, max_length=255)
    delivery_latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    delivery_longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    delivery_deadline: Optional[datetime] = None
    priority: Optional[Literal["low", "normal", "high", "urgent"]] = None
    depot_id: Optional[str] = None
    status: Optional[Literal["pending", "assigned", "in_transit", "delivered", "cancelled"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class ShipmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    reference: str
    customer_name: str
    weight: float
    volume: float
    pickup_address: str
    pickup_latitude: float
    pickup_longitude: float
    delivery_address: str
    delivery_latitude: float
    delivery_longitude: float
    delivery_deadline: Optional[datetime] = None
    priority: Literal["low", "normal", "high", "urgent"]
    status: Literal["pending", "assigned", "in_transit", "delivered", "cancelled"]
    depot_id: Optional[str] = None
    depot_name: Optional[str] = None
    route_id: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Waypoint Schema
class Waypoint(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    sequence: int
    shipment_id: Optional[str] = None
    shipment_reference: Optional[str] = None
    type: Literal["pickup", "delivery", "depot"]
    address: str
    latitude: float
    longitude: float
    estimated_arrival: Optional[datetime] = None


# Route Schemas
class RouteCreate(BaseModel):
    vehicle_id: str
    scheduled_date: date
    shipment_ids: Optional[List[str]] = None


class RouteUpdate(BaseModel):
    vehicle_id: Optional[str] = None
    scheduled_date: Optional[date] = None
    status: Optional[Literal["draft", "optimized", "approved", "in_progress", "completed"]] = None
    shipment_ids: Optional[List[str]] = None


class RouteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    vehicle_id: str
    vehicle_name: Optional[str] = None
    vehicle_license_plate: Optional[str] = None
    depot_id: Optional[str] = None
    depot_name: Optional[str] = None
    scheduled_date: date
    status: Literal["draft", "optimized", "approved", "in_progress", "completed"]
    total_distance: Optional[float] = None
    total_duration: Optional[int] = None
    total_weight: float = 0.0
    total_volume: float = 0.0
    stop_count: int = 0
    waypoints: List[Waypoint] = []
    created_at: datetime
    updated_at: datetime


# Optimization Schemas
class OptimizationRequest(BaseModel):
    depot_id: str
    scheduled_date: date
    shipment_ids: Optional[List[str]] = None
    vehicle_ids: Optional[List[str]] = None


class OptimizationJobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    depot_id: str
    scheduled_date: date
    status: Literal["pending", "running", "completed", "failed"]
    shipments_count: int
    vehicles_count: int
    routes_created: Optional[int] = None
    total_distance_before: Optional[float] = None
    total_distance_after: Optional[float] = None
    distance_reduction_percent: Optional[float] = None
    unassigned_shipments: Optional[int] = None
    error_message: Optional[str] = None
    route_ids: Optional[List[str]] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime


# Dashboard Stats
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_vehicles: int
    available_vehicles: int
    total_shipments_today: int
    pending_shipments: int
    in_transit_shipments: int
    delivered_shipments: int
    active_routes: int
    total_distance_today: float
    average_vehicle_utilization: float


# Pagination Response Models
class VehicleListResponse(BaseModel):
    items: List[VehicleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class DepotListResponse(BaseModel):
    items: List[DepotResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ShipmentListResponse(BaseModel):
    items: List[ShipmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class RouteListResponse(BaseModel):
    items: List[RouteResponse]
    total: int
    page: int
    page_size: int
    total_pages: int