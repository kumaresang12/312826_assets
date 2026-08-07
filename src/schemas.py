from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Employee Schemas
class EmployeeBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employee_code: str = Field(max_length=20)
    full_name: str = Field(max_length=200)
    email: str = Field(max_length=255)
    department: str = Field(max_length=100)
    manager_id: Optional[str] = None
    travel_grade: int = Field(ge=1, le=10)
    cost_center: str = Field(max_length=20)


class EmployeeResponse(EmployeeBase):
    id: str
    manager_name: Optional[str] = None
    flight_class_entitlement: Literal["economy", "business", "first"]
    hotel_tier_entitlement: Literal["budget", "standard", "premium"]
    created_at: datetime
    updated_at: datetime


class EmployeeListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EmployeeResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Travel Request Schemas
class TravelRequestCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employee_id: str
    purpose_category: Literal["client_meeting", "conference", "training", "site_visit", "other"]
    purpose_description: str = Field(max_length=500)
    business_justification: str = Field(max_length=2000)
    cost_center: str = Field(max_length=20)
    hotel_tier: Optional[Literal["budget", "standard", "premium"]] = None
    location_preference: Optional[str] = Field(default=None, max_length=200)
    room_type: Optional[Literal["single", "double", "suite"]] = None
    special_requests: Optional[str] = Field(default=None, max_length=1000)


class TravelRequestUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    purpose_category: Optional[Literal["client_meeting", "conference", "training", "site_visit", "other"]] = None
    purpose_description: Optional[str] = Field(default=None, max_length=500)
    business_justification: Optional[str] = Field(default=None, max_length=2000)
    cost_center: Optional[str] = Field(default=None, max_length=20)
    hotel_tier: Optional[Literal["budget", "standard", "premium"]] = None
    location_preference: Optional[str] = Field(default=None, max_length=200)
    room_type: Optional[Literal["single", "double", "suite"]] = None
    special_requests: Optional[str] = Field(default=None, max_length=1000)


class TravelRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_id: str
    employee_id: str
    employee_name: str
    department: str
    travel_grade: int
    purpose_category: Literal["client_meeting", "conference", "training", "site_visit", "other"]
    purpose_description: str
    business_justification: str
    cost_center: str
    departure_date: Optional[str] = None
    return_date: Optional[str] = None
    business_days: Optional[int] = None
    hotel_tier: Optional[Literal["budget", "standard", "premium"]] = None
    location_preference: Optional[str] = None
    room_type: Optional[Literal["single", "double", "suite"]] = None
    special_requests: Optional[str] = None
    status: Literal["draft", "pending_validation", "pending_approval", "approved", "rejected", "cancelled"]
    compliance_status: Optional[Literal["compliant", "non_compliant", "requires_exception"]] = None
    estimated_total_cost: Optional[float] = None
    destination_count: int
    created_at: datetime
    updated_at: datetime


class TravelRequestListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TravelRequestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Destination Schemas
class DestinationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    city: str = Field(max_length=100)
    country: str = Field(max_length=100)
    arrival_date: str
    departure_date: str
    sequence_order: int = Field(ge=1, le=10)
    is_international: bool = False


class DestinationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    city: Optional[str] = Field(default=None, max_length=100)
    country: Optional[str] = Field(default=None, max_length=100)
    arrival_date: Optional[str] = None
    departure_date: Optional[str] = None
    sequence_order: Optional[int] = Field(default=None, ge=1, le=10)
    is_international: Optional[bool] = None


class DestinationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    travel_request_id: str
    city: str
    country: str
    arrival_date: str
    departure_date: str
    sequence_order: int
    is_international: bool
    nights: int
    created_at: datetime
    updated_at: datetime


# Approval Schemas
class ApprovalDecision(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    approver_id: str
    comments: Optional[str] = Field(default=None, max_length=2000)


class ApprovalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    travel_request_id: str
    request_id: str
    requester_name: str
    department: str
    purpose_category: Literal["client_meeting", "conference", "training", "site_visit", "other"]
    estimated_cost: Optional[float] = None
    approval_type: Literal["manager", "finance", "department_head", "vp", "exception"]
    approver_id: Optional[str] = None
    approver_name: Optional[str] = None
    status: Literal["pending", "approved", "rejected"]
    comments: Optional[str] = None
    decided_at: Optional[datetime] = None
    due_date: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ApprovalListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApprovalResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Expense Estimate Schema
class ExpenseEstimateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    travel_request_id: str
    airfare_estimate: float
    accommodation_estimate: float
    ground_transport_estimate: float
    meals_per_diem_estimate: float
    incidentals_estimate: float
    total_estimate: float
    airfare_percentage: float
    accommodation_percentage: float
    ground_transport_percentage: float
    meals_percentage: float
    incidentals_percentage: float
    budget_remaining: float
    budget_utilization_percent: float
    budget_status: Literal["green", "amber", "red"]


# Dashboard Stats Schema
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_requests: int
    pending_requests: int
    approved_requests: int
    rejected_requests: int
    pending_approvals: int
    total_estimated_cost: float
    compliant_percentage: float
    avg_processing_days: float