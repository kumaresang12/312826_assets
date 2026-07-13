from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Vehicle schemas
class VehicleBase(BaseModel):
    license_plate: str = Field(max_length=20)
    make: str = Field(max_length=50)
    model: str = Field(max_length=50)
    year: int = Field(ge=1900, le=2030)
    vehicle_type: Literal["truck", "van", "trailer", "semi"]
    capacity_kg: Decimal = Field(ge=0)
    fuel_type: Optional[Literal["diesel", "gasoline", "electric", "hybrid"]] = None

class VehicleRequest(VehicleBase):
    status: Literal["active", "maintenance", "inactive"] = "active"
    current_mileage: int = Field(default=0, ge=0)

class VehicleUpdate(BaseModel):
    license_plate: Optional[str] = Field(default=None, max_length=20)
    make: Optional[str] = Field(default=None, max_length=50)
    model: Optional[str] = Field(default=None, max_length=50)
    year: Optional[int] = Field(default=None, ge=1900, le=2030)
    vehicle_type: Optional[Literal["truck", "van", "trailer", "semi"]] = None
    capacity_kg: Optional[Decimal] = Field(default=None, ge=0)
    fuel_type: Optional[Literal["diesel", "gasoline", "electric", "hybrid"]] = None
    status: Optional[Literal["active", "maintenance", "inactive"]] = None
    current_mileage: Optional[int] = Field(default=None, ge=0)

class VehicleResponse(VehicleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["active", "maintenance", "inactive"]
    current_mileage: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime

# Driver schemas
class DriverBase(BaseModel):
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    license_number: str = Field(max_length=50)
    license_class: Literal["CDL_A", "CDL_B", "CDL_C", "Regular"]
    phone: str = Field(max_length=20)
    email: str = Field(max_length=100)

class DriverRequest(DriverBase):
    license_expiry: Optional[date] = None
    status: Literal["available", "assigned", "off_duty", "inactive"] = "available"
    hire_date: Optional[date] = None

class DriverUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=50)
    last_name: Optional[str] = Field(default=None, max_length=50)
    license_number: Optional[str] = Field(default=None, max_length=50)
    license_class: Optional[Literal["CDL_A", "CDL_B", "CDL_C", "Regular"]] = None
    license_expiry: Optional[date] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["available", "assigned", "off_duty", "inactive"]] = None
    hire_date: Optional[date] = None

class DriverResponse(DriverBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    license_expiry: Optional[date] = None
    status: Literal["available", "assigned", "off_duty", "inactive"]
    hire_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime

# Route schemas
class RouteBase(BaseModel):
    route_name: str = Field(max_length=100)
    start_location: str = Field(max_length=200)
    end_location: str = Field(max_length=200)
    driver_id: str
    vehicle_id: str

class RouteRequest(RouteBase):
    scheduled_start: Optional[datetime] = None
    estimated_duration_minutes: Optional[int] = Field(default=None, ge=0)
    distance_km: Optional[Decimal] = Field(default=None, ge=0)
    status: Literal["planned", "active", "completed", "cancelled"] = "planned"
    notes: Optional[str] = Field(default=None, max_length=500)

class RouteUpdate(BaseModel):
    route_name: Optional[str] = Field(default=None, max_length=100)
    start_location: Optional[str] = Field(default=None, max_length=200)
    end_location: Optional[str] = Field(default=None, max_length=200)
    driver_id: Optional[str] = None
    vehicle_id: Optional[str] = None
    scheduled_start: Optional[datetime] = None
    estimated_duration_minutes: Optional[int] = Field(default=None, ge=0)
    distance_km: Optional[Decimal] = Field(default=None, ge=0)
    status: Optional[Literal["planned", "active", "completed", "cancelled"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)

class RouteResponse(RouteBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    scheduled_start: Optional[datetime] = None
    actual_start: Optional[datetime] = None
    estimated_duration_minutes: Optional[int] = Field(default=None, ge=0)
    actual_duration_minutes: Optional[int] = Field(default=None, ge=0)
    distance_km: Optional[Decimal] = Field(default=None, ge=0)
    status: Literal["planned", "active", "completed", "cancelled"]
    notes: Optional[str] = Field(default=None, max_length=500)
    created_at: datetime
    updated_at: datetime

# Maintenance schemas
class MaintenanceBase(BaseModel):
    vehicle_id: str
    maintenance_type: Literal["preventive", "corrective", "inspection"]
    description: str = Field(max_length=500)

class MaintenanceRequest(MaintenanceBase):
    scheduled_date: Optional[datetime] = None
    estimated_cost: Optional[Decimal] = Field(default=None, ge=0)
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    status: Literal["scheduled", "in_progress", "completed", "cancelled"] = "scheduled"
    technician_notes: Optional[str] = Field(default=None, max_length=1000)

class MaintenanceUpdate(BaseModel):
    vehicle_id: Optional[str] = None
    maintenance_type: Optional[Literal["preventive", "corrective", "inspection"]] = None
    description: Optional[str] = Field(default=None, max_length=500)
    scheduled_date: Optional[datetime] = None
    estimated_cost: Optional[Decimal] = Field(default=None, ge=0)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["scheduled", "in_progress", "completed", "cancelled"]] = None
    technician_notes: Optional[str] = Field(default=None, max_length=1000)

class MaintenanceResponse(MaintenanceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    scheduled_date: Optional[datetime] = None
    completed_date: Optional[datetime] = None
    estimated_cost: Optional[Decimal] = Field(default=None, ge=0)
    actual_cost: Optional[Decimal] = Field(default=None, ge=0)
    priority: Literal["low", "medium", "high", "critical"]
    status: Literal["scheduled", "in_progress", "completed", "cancelled"]
    technician_notes: Optional[str] = Field(default=None, max_length=1000)
    created_at: datetime
    updated_at: datetime