from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime
from decimal import Decimal

# Request schemas
class RequestBase(BaseModel):
    title: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    department: str = Field(max_length=100)
    location_address: str = Field(max_length=500)
    location_coordinates: Optional[str] = Field(default=None, max_length=50)
    camera_count: Optional[int] = Field(default=None, ge=1, le=50)
    camera_type: Optional[Literal["indoor", "outdoor", "ptz", "dome"]] = None
    priority: Literal["low", "medium", "high", "critical"]
    estimated_cost: Optional[Decimal] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)

class RequestCreate(RequestBase):
    pass

class RequestUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    location_address: Optional[str] = Field(default=None, max_length=500)
    location_coordinates: Optional[str] = Field(default=None, max_length=50)
    camera_count: Optional[int] = Field(default=None, ge=1, le=50)
    camera_type: Optional[Literal["indoor", "outdoor", "ptz", "dome"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    estimated_cost: Optional[Decimal] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)

class RequestResponse(RequestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_number: str
    status: Literal["draft", "submitted", "under_review", "approved", "scheduled", "in_progress", "completed", "closed"]
    created_at: datetime
    updated_at: datetime

# Approval schemas
class ApprovalAction(BaseModel):
    comments: str = Field(max_length=1000)

class ApprovalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_id: str
    level: int
    status: Literal["pending", "approved", "rejected"]
    comments: Optional[str] = None
    approved_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Technician schemas
class TechnicianBase(BaseModel):
    name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: str = Field(max_length=20)
    skills: List[str]
    hourly_rate: Optional[Decimal] = Field(default=None, ge=0)

class TechnicianCreate(TechnicianBase):
    pass

class TechnicianUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    skills: Optional[List[str]] = None
    hourly_rate: Optional[Decimal] = Field(default=None, ge=0)
    status: Optional[Literal["active", "inactive"]] = None

class TechnicianResponse(TechnicianBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["active", "inactive"]
    total_assignments: int
    rating: Optional[Decimal] = None
    created_at: datetime
    updated_at: datetime

# Assignment schemas
class AssignmentCreate(BaseModel):
    request_id: str
    technician_id: str
    scheduled_date: datetime
    estimated_hours: Optional[Decimal] = Field(default=None, ge=0.5)

class AssignmentComplete(BaseModel):
    actual_hours: Decimal = Field(ge=0.1)
    completion_notes: Optional[str] = Field(default=None, max_length=1000)
    photo_urls: Optional[List[str]] = None

class AssignmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_id: str
    technician_id: str
    technician_name: str
    request_title: str
    scheduled_date: datetime
    estimated_hours: Optional[Decimal] = None
    actual_hours: Optional[Decimal] = None
    status: Literal["scheduled", "in_progress", "completed"]
    completion_notes: Optional[str] = None
    photo_urls: Optional[List[str]] = None
    created_at: datetime
    updated_at: datetime

# Dashboard schema
class DashboardResponse(BaseModel):
    total_requests: int
    pending_approvals: int
    active_assignments: int
    completion_rate: Decimal
    avg_approval_time_hours: Decimal
    monthly_cost: Decimal
    request_trend: List[dict]
    status_breakdown: dict