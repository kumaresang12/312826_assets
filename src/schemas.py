from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Travel Request schemas
class TravelRequestBase(BaseModel):
    traveler_email: str = Field(..., max_length=255)
    traveler_name: str = Field(..., max_length=255)
    purpose: str = Field(..., max_length=1000)
    departure_date: date
    return_date: date
    origin: str = Field(..., max_length=255)
    destination: str = Field(..., max_length=255)
    department: str = Field(..., max_length=100)
    cost_center: str = Field(..., max_length=50)
    flight_class: Literal["economy", "business", "first"] = "economy"
    hotel_rating: int = Field(default=3, ge=1, le=5)
    estimated_cost: Optional[Decimal] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)

class TravelRequestCreate(TravelRequestBase):
    pass

class TravelRequestUpdate(BaseModel):
    purpose: Optional[str] = Field(default=None, max_length=1000)
    departure_date: Optional[date] = None
    return_date: Optional[date] = None
    origin: Optional[str] = Field(default=None, max_length=255)
    destination: Optional[str] = Field(default=None, max_length=255)
    flight_class: Optional[Literal["economy", "business", "first"]] = None
    hotel_rating: Optional[int] = Field(default=None, ge=1, le=5)
    estimated_cost: Optional[Decimal] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)

class TravelRequestResponse(TravelRequestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_number: str
    status: Literal["draft", "pending", "approved", "rejected", "booked"]
    created_at: datetime
    updated_at: datetime

# Approval schemas
class ApprovalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    travel_request_id: str
    approver_email: str = Field(..., max_length=255)
    approver_name: str = Field(..., max_length=255)
    status: Literal["pending", "approved", "rejected"]
    priority: Literal["low", "medium", "high", "urgent"]
    due_date: datetime
    comments: Optional[str] = Field(default=None, max_length=1000)
    approved_at: Optional[datetime] = None
    travel_request: Optional[TravelRequestResponse] = None
    created_at: datetime
    updated_at: datetime

# Booking schemas
class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    booking_number: str
    travel_request_id: str
    booking_type: Literal["flight", "hotel", "car"]
    status: Literal["pending", "confirmed", "cancelled"]
    provider: str = Field(..., max_length=255)
    confirmation_code: str = Field(..., max_length=100)
    total_cost: Decimal = Field(..., ge=0)
    booking_details: Optional[dict[str, Any]] = None
    cancelled_reason: Optional[str] = Field(default=None, max_length=500)
    travel_request: Optional[TravelRequestResponse] = None
    created_at: datetime
    updated_at: datetime

# Paginated response schemas
class TravelRequestList(BaseModel):
    items: List[TravelRequestResponse]
    total: int
    page: int
    page_size: int

class ApprovalList(BaseModel):
    items: List[ApprovalResponse]
    total: int
    page: int
    page_size: int

class BookingList(BaseModel):
    items: List[BookingResponse]
    total: int
    page: int
    page_size: int

# Dashboard schemas
class ActivityItem(BaseModel):
    type: Literal["request_submitted", "approval_completed", "booking_confirmed"]
    message: str
    timestamp: datetime

class DashboardStats(BaseModel):
    pending_requests: int = Field(..., ge=0)
    pending_approvals: int = Field(..., ge=0)
    active_bookings: int = Field(..., ge=0)
    total_spend: Decimal = Field(..., ge=0)
    compliance_rate: Decimal = Field(..., ge=0, le=100)
    recent_activity: Optional[List[ActivityItem]] = None

# Request body schemas
class ApprovalComments(BaseModel):
    comments: Optional[str] = Field(default=None, max_length=1000)

class RejectionComments(BaseModel):
    comments: str = Field(..., min_length=10, max_length=1000)

class CancellationReason(BaseModel):
    reason: str = Field(..., min_length=5, max_length=500)