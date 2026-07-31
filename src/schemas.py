from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Auth Schemas
class LoginRequest(BaseModel):
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)


class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    role: Literal["admin", "manager", "senior_dispatcher", "dispatcher", "driver", "viewer"]
    permissions: List[str]
    status: Literal["active", "inactive"]
    created_at: datetime


class LoginResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    access_token: str
    token_type: str = "bearer"
    expires_in: int = 3600
    user: UserProfileResponse


# User Schemas
class UserBase(BaseModel):
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    role: Literal["admin", "manager", "senior_dispatcher", "dispatcher", "driver", "viewer"]
    status: Literal["active", "inactive"] = "active"


class CreateUserRequest(BaseModel):
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    role: Literal["admin", "manager", "senior_dispatcher", "dispatcher", "driver", "viewer"]
    status: Literal["active", "inactive"] = "active"


class UpdateUserRequest(BaseModel):
    email: Optional[str] = Field(None, max_length=255)
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    role: Optional[Literal["admin", "manager", "senior_dispatcher", "dispatcher", "driver", "viewer"]] = None
    status: Optional[Literal["active", "inactive"]] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    role: Literal["admin", "manager", "senior_dispatcher", "dispatcher", "driver", "viewer"]
    status: Literal["active", "inactive"]
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Driver Schemas
class DriverBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    phone: str = Field(..., max_length=20)
    vehicle_type: Literal["sedan", "suv", "van", "truck"]
    vehicle_plate: str = Field(..., max_length=20)
    current_location: Optional[str] = Field(None, max_length=255)


class CreateDriverRequest(BaseModel):
    user_id: str
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    phone: str = Field(..., max_length=20)
    vehicle_type: Literal["sedan", "suv", "van", "truck"]
    vehicle_plate: str = Field(..., max_length=20)
    current_location: Optional[str] = Field(None, max_length=255)


class UpdateDriverRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    vehicle_type: Optional[Literal["sedan", "suv", "van", "truck"]] = None
    vehicle_plate: Optional[str] = Field(None, max_length=20)
    current_location: Optional[str] = Field(None, max_length=255)


class UpdateDriverStatusRequest(BaseModel):
    status: Literal["available", "busy", "offline", "on_break"]


class DriverResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    first_name: str
    last_name: str
    phone: str
    status: Literal["available", "busy", "offline", "on_break"]
    vehicle_type: Literal["sedan", "suv", "van", "truck"]
    vehicle_plate: str
    current_location: Optional[str] = None
    active_transport_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DriverListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DriverResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Transport Schemas
class CreateTransportRequest(BaseModel):
    customer_name: str = Field(..., max_length=200)
    customer_phone: str = Field(..., max_length=20)
    pickup_address: str = Field(..., max_length=500)
    dropoff_address: str = Field(..., max_length=500)
    scheduled_time: datetime
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    notes: Optional[str] = Field(None, max_length=1000)


class UpdateTransportRequest(BaseModel):
    customer_name: Optional[str] = Field(None, max_length=200)
    customer_phone: Optional[str] = Field(None, max_length=20)
    pickup_address: Optional[str] = Field(None, max_length=500)
    dropoff_address: Optional[str] = Field(None, max_length=500)
    scheduled_time: Optional[datetime] = None
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    notes: Optional[str] = Field(None, max_length=1000)


class AssignDriverRequest(BaseModel):
    driver_id: str
    force_assign: bool = False


class ReassignTransportRequest(BaseModel):
    driver_id: str
    reason: Optional[str] = Field(None, max_length=500)
    force_assign: bool = False


class CancelTransportRequest(BaseModel):
    reason: str = Field(..., max_length=500)


class TransportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    transport_number: str
    customer_name: str
    customer_phone: str
    pickup_address: str
    dropoff_address: str
    scheduled_time: datetime
    status: Literal["pending", "assigned", "in_progress", "completed", "cancelled"]
    priority: Literal["low", "medium", "high", "urgent"]
    notes: Optional[str] = None
    assigned_driver_id: Optional[str] = None
    assigned_driver_name: Optional[str] = None
    assigned_by_id: Optional[str] = None
    assigned_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class AssignmentHistoryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    action: Literal["assign", "reassign", "force_assign", "cancel"]
    previous_driver_id: Optional[str] = None
    previous_driver_name: Optional[str] = None
    new_driver_id: Optional[str] = None
    new_driver_name: Optional[str] = None
    performed_by_id: str
    performed_by_name: str
    reason: Optional[str] = None
    created_at: datetime


class TransportDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    transport_number: str
    customer_name: str
    customer_phone: str
    pickup_address: str
    dropoff_address: str
    scheduled_time: datetime
    status: Literal["pending", "assigned", "in_progress", "completed", "cancelled"]
    priority: Literal["low", "medium", "high", "urgent"]
    notes: Optional[str] = None
    assigned_driver: Optional[DriverResponse] = None
    assigned_by_id: Optional[str] = None
    assigned_at: Optional[datetime] = None
    assignment_history: List[AssignmentHistoryItem] = []
    created_at: datetime
    updated_at: datetime


class TransportListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TransportResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    action_type: Literal["assign", "reassign", "force_assign", "cancel"]
    transport_id: str
    transport_number: str
    previous_driver_id: Optional[str] = None
    previous_driver_name: Optional[str] = None
    new_driver_id: Optional[str] = None
    new_driver_name: Optional[str] = None
    performed_by_id: str
    performed_by_name: str
    reason: Optional[str] = None
    created_at: datetime


class AuditLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending_transports: int
    assigned_transports: int
    in_progress_transports: int
    completed_today: int
    available_drivers: int
    busy_drivers: int
    offline_drivers: int
    urgent_pending: int