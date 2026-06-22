from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Route Schemas
class RouteBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    scheduled_date: date
    total_distance_km: Optional[float] = Field(default=None, ge=0)
    estimated_duration_minutes: Optional[int] = Field(default=None, ge=0)
    status: Literal["planned", "in_progress", "completed"] = "planned"


class RouteCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    scheduled_date: date
    total_distance_km: Optional[float] = Field(default=None, ge=0)
    estimated_duration_minutes: Optional[int] = Field(default=None, ge=0)
    status: Literal["planned", "in_progress", "completed"] = "planned"


class RouteUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    scheduled_date: Optional[date] = None
    total_distance_km: Optional[float] = Field(default=None, ge=0)
    estimated_duration_minutes: Optional[int] = Field(default=None, ge=0)
    status: Optional[Literal["planned", "in_progress", "completed"]] = None


class RouteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    scheduled_date: date
    total_distance_km: Optional[float] = None
    estimated_duration_minutes: Optional[int] = None
    status: Literal["planned", "in_progress", "completed"]
    stores_count: int = 0
    completed_visits: int = 0
    created_at: datetime
    updated_at: datetime


class RouteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RouteResponse]
    total: int
    page: int
    page_size: int


# Store Schemas
class StoreBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    address: str = Field(..., max_length=300)
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    phone: Optional[str] = Field(default=None, max_length=20)
    priority: Literal["high", "medium", "low"] = "medium"
    contact_name: Optional[str] = Field(default=None, max_length=100)


class StoreCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    address: str = Field(..., max_length=300)
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    phone: Optional[str] = Field(default=None, max_length=20)
    priority: Literal["high", "medium", "low"] = "medium"
    contact_name: Optional[str] = Field(default=None, max_length=100)


class StoreUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    address: Optional[str] = Field(default=None, max_length=300)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    phone: Optional[str] = Field(default=None, max_length=20)
    priority: Optional[Literal["high", "medium", "low"]] = None
    contact_name: Optional[str] = Field(default=None, max_length=100)


class StoreResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    address: str
    latitude: float
    longitude: float
    phone: Optional[str] = None
    priority: Literal["high", "medium", "low"]
    contact_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class StoreListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StoreResponse]
    total: int
    page: int
    page_size: int


# Visit Schemas
class VisitCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    route_id: str
    store_id: str
    sequence_number: int = Field(..., ge=1)
    scheduled_time: Optional[datetime] = None
    estimated_duration_minutes: int = Field(default=30, ge=1)
    notes: Optional[str] = Field(default=None, max_length=500)


class VisitUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    sequence_number: Optional[int] = Field(default=None, ge=1)
    scheduled_time: Optional[datetime] = None
    estimated_duration_minutes: Optional[int] = Field(default=None, ge=1)
    status: Optional[Literal["planned", "in_progress", "completed", "skipped", "error"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class VisitResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    route_id: str
    store_id: str
    store_name: Optional[str] = None
    store_address: Optional[str] = None
    sequence_number: int
    scheduled_time: Optional[datetime] = None
    estimated_duration_minutes: Optional[int] = None
    status: Literal["planned", "in_progress", "completed", "skipped", "error"]
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    check_in_latitude: Optional[float] = None
    check_in_longitude: Optional[float] = None
    time_on_site_minutes: Optional[int] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class VisitListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[VisitResponse]
    total: int
    page: int
    page_size: int


class CheckInRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)


class CheckOutRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    notes: Optional[str] = Field(default=None, max_length=500)


# Activity Schemas
class ActivityCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    visit_id: str
    activity_type: Literal["stock", "rotate", "face", "reset", "audit", "clean", "repair", "other"]
    notes: Optional[str] = Field(default=None, max_length=500)
    photo_url: Optional[str] = Field(default=None, max_length=500)


class ActivityUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    activity_type: Optional[Literal["stock", "rotate", "face", "reset", "audit", "clean", "repair", "other"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)
    photo_url: Optional[str] = Field(default=None, max_length=500)


class ActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    visit_id: str
    activity_type: Literal["stock", "rotate", "face", "reset", "audit", "clean", "repair", "other"]
    notes: Optional[str] = None
    photo_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ActivityListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ActivityResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_routes: int
    total_visits: int
    completed_visits: int
    visit_completion_rate: float
    total_stores: int
    average_time_on_site_minutes: Optional[float] = None
    total_activities: int