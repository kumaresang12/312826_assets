from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal
from datetime import datetime


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Stop schemas
class StopBase(BaseModel):
    name: str = Field(..., max_length=100)
    address: str = Field(..., max_length=255)
    type: Literal["warehouse", "customer", "depot", "hub"]
    contact_name: Optional[str] = Field(default=None, max_length=100)
    contact_phone: Optional[str] = Field(default=None, max_length=20)
    notes: Optional[str] = Field(default=None, max_length=500)


class StopCreate(StopBase):
    pass


class StopUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    address: Optional[str] = Field(default=None, max_length=255)
    type: Optional[Literal["warehouse", "customer", "depot", "hub"]] = None
    contact_name: Optional[str] = Field(default=None, max_length=100)
    contact_phone: Optional[str] = Field(default=None, max_length=20)
    is_active: Optional[bool] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class StopResponse(StopBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    is_active: bool
    created_at: datetime
    updated_at: datetime


class StopListResponse(BaseModel):
    items: List[StopResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# RouteTemplate schemas
class RouteTemplateBase(BaseModel):
    name: str = Field(..., max_length=100)
    type: Literal["delivery", "pickup", "mixed", "shuttle"]
    estimated_duration_minutes: int = Field(..., ge=1, le=1440)
    required_vehicle_type: Literal["van", "truck", "semi_trailer", "refrigerated"]
    required_capacity_weight: Optional[float] = Field(default=None, ge=0)
    required_capacity_volume: Optional[float] = Field(default=None, ge=0)
    required_license_class: Literal["B", "C", "CE", "D", "DE"]
    required_certifications: List[str] = Field(default_factory=list)
    operating_days: List[Literal["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]]
    default_start_time: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class RouteTemplateCreate(RouteTemplateBase):
    stop_ids: List[str] = Field(..., min_length=2, max_length=50)


class RouteTemplateUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    type: Optional[Literal["delivery", "pickup", "mixed", "shuttle"]] = None
    estimated_duration_minutes: Optional[int] = Field(default=None, ge=1, le=1440)
    required_vehicle_type: Optional[Literal["van", "truck", "semi_trailer", "refrigerated"]] = None
    required_capacity_weight: Optional[float] = Field(default=None, ge=0)
    required_capacity_volume: Optional[float] = Field(default=None, ge=0)
    required_license_class: Optional[Literal["B", "C", "CE", "D", "DE"]] = None
    required_certifications: Optional[List[str]] = None
    operating_days: Optional[List[Literal["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]]] = None
    default_start_time: Optional[str] = None
    stop_ids: Optional[List[str]] = Field(default=None, min_length=2, max_length=50)
    is_active: Optional[bool] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class RouteTemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    type: Literal["delivery", "pickup", "mixed", "shuttle"]
    estimated_duration_minutes: int
    required_vehicle_type: Literal["van", "truck", "semi_trailer", "refrigerated"]
    required_capacity_weight: Optional[float] = None
    required_capacity_volume: Optional[float] = None
    required_license_class: Literal["B", "C", "CE", "D", "DE"]
    required_certifications: List[str]
    operating_days: List[str]
    default_start_time: Optional[str] = None
    is_active: bool
    notes: Optional[str] = None
    stops: List[StopResponse] = Field(default_factory=list)
    stop_count: int
    created_at: datetime
    updated_at: datetime


class RouteTemplateListResponse(BaseModel):
    items: List[RouteTemplateResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class CloneRouteTemplateRequest(BaseModel):
    name: str = Field(..., max_length=100)


# Vehicle schemas
class VehicleBase(BaseModel):
    registration_number: str = Field(..., max_length=20)
    type: Literal["van", "truck", "semi_trailer", "refrigerated"]
    capacity_weight_kg: float = Field(..., ge=0)
    capacity_volume_m3: float = Field(..., ge=0)
    make: Optional[str] = Field(default=None, max_length=50)
    model: Optional[str] = Field(default=None, max_length=50)
    year: Optional[int] = Field(default=None, ge=1900, le=2100)
    next_maintenance_date: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class VehicleCreate(VehicleBase):
    pass


class VehicleUpdate(BaseModel):
    registration_number: Optional[str] = Field(default=None, max_length=20)
    type: Optional[Literal["van", "truck", "semi_trailer", "refrigerated"]] = None
    capacity_weight_kg: Optional[float] = Field(default=None, ge=0)
    capacity_volume_m3: Optional[float] = Field(default=None, ge=0)
    make: Optional[str] = Field(default=None, max_length=50)
    model: Optional[str] = Field(default=None, max_length=50)
    year: Optional[int] = Field(default=None, ge=1900, le=2100)
    status: Optional[Literal["available", "assigned", "in_transit", "maintenance", "out_of_service"]] = None
    next_maintenance_date: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class VehicleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    registration_number: str
    type: Literal["van", "truck", "semi_trailer", "refrigerated"]
    capacity_weight_kg: float
    capacity_volume_m3: float
    make: Optional[str] = None
    model: Optional[str] = None
    year: Optional[int] = None
    status: Literal["available", "assigned", "in_transit", "maintenance", "out_of_service"]
    next_maintenance_date: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class VehicleListResponse(BaseModel):
    items: List[VehicleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Driver schemas
class DriverBase(BaseModel):
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    license_number: str = Field(..., max_length=30)
    license_class: Literal["B", "C", "CE", "D", "DE"]
    license_expiry_date: str
    certifications: List[str] = Field(default_factory=list)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=100)
    max_daily_hours: float = Field(default=10, ge=1, le=15)
    max_weekly_hours: float = Field(default=56, ge=1, le=70)
    notes: Optional[str] = Field(default=None, max_length=500)


class DriverCreate(DriverBase):
    pass


class DriverUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=50)
    last_name: Optional[str] = Field(default=None, max_length=50)
    license_number: Optional[str] = Field(default=None, max_length=30)
    license_class: Optional[Literal["B", "C", "CE", "D", "DE"]] = None
    license_expiry_date: Optional[str] = None
    certifications: Optional[List[str]] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["available", "assigned", "on_duty", "off_duty", "on_leave"]] = None
    max_daily_hours: Optional[float] = Field(default=None, ge=1, le=15)
    max_weekly_hours: Optional[float] = Field(default=None, ge=1, le=70)
    hours_worked_today: Optional[float] = Field(default=None, ge=0)
    hours_worked_this_week: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=500)


class DriverResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    full_name: str
    license_number: str
    license_class: Literal["B", "C", "CE", "D", "DE"]
    license_expiry_date: str
    certifications: List[str]
    phone: Optional[str] = None
    email: Optional[str] = None
    status: Literal["available", "assigned", "on_duty", "off_duty", "on_leave"]
    max_daily_hours: float
    max_weekly_hours: float
    hours_worked_today: float
    hours_worked_this_week: float
    hours_remaining_today: float
    hours_remaining_this_week: float
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DriverListResponse(BaseModel):
    items: List[DriverResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# RouteInstance schemas
class RouteInstanceCreate(BaseModel):
    template_id: str
    execution_date: str
    start_time: str
    estimated_duration_minutes: Optional[int] = Field(default=None, ge=1, le=1440)
    notes: Optional[str] = Field(default=None, max_length=1000)


class RouteInstanceUpdate(BaseModel):
    execution_date: Optional[str] = None
    start_time: Optional[str] = None
    estimated_duration_minutes: Optional[int] = Field(default=None, ge=1, le=1440)
    notes: Optional[str] = Field(default=None, max_length=1000)


class RouteInstanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    route_number: str
    template_id: str
    template_name: str
    template_type: Literal["delivery", "pickup", "mixed", "shuttle"]
    execution_date: str
    start_time: str
    estimated_duration_minutes: int
    status: Literal["draft", "assigned", "dispatched", "in_progress", "completed", "cancelled"]
    vehicle_id: Optional[str] = None
    vehicle: Optional[VehicleResponse] = None
    driver_id: Optional[str] = None
    driver: Optional[DriverResponse] = None
    stops: List[StopResponse] = Field(default_factory=list)
    stop_count: int
    dispatch_notes: Optional[str] = None
    dispatched_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class RouteInstanceListResponse(BaseModel):
    items: List[RouteInstanceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class AssignVehicleRequest(BaseModel):
    vehicle_id: str


class AssignDriverRequest(BaseModel):
    driver_id: str


class DispatchRequest(BaseModel):
    dispatch_notes: Optional[str] = Field(default=None, max_length=500)


# Dashboard schemas
class RoutesByStatus(BaseModel):
    draft: int = 0
    assigned: int = 0
    dispatched: int = 0
    in_progress: int = 0
    completed: int = 0
    cancelled: int = 0


class DashboardStats(BaseModel):
    routes_by_status: RoutesByStatus
    total_routes: int
    todays_routes: int
    vehicles_available: int
    vehicles_assigned: int
    vehicles_in_maintenance: int
    drivers_available: int
    drivers_assigned: int
    drivers_on_leave: int
    upcoming_routes: List[RouteInstanceResponse]