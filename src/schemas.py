from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, field_validator


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Employee Schemas
class EmployeeBase(BaseModel):
    employee_code: str = Field(max_length=20)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    department: str = Field(max_length=100)
    job_title: Optional[str] = Field(default=None, max_length=100)
    manager_id: Optional[str] = None
    cost_center: Optional[str] = Field(default=None, max_length=50)
    is_approver: bool = False
    approver_type: Optional[Literal["MANAGER", "FINANCE", "SENIOR_HR"]] = None


class EmployeeCreate(EmployeeBase):
    pass


class EmployeeUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    department: Optional[str] = Field(default=None, max_length=100)
    job_title: Optional[str] = Field(default=None, max_length=100)
    manager_id: Optional[str] = None
    cost_center: Optional[str] = Field(default=None, max_length=50)
    is_approver: Optional[bool] = None
    approver_type: Optional[Literal["MANAGER", "FINANCE", "SENIOR_HR"]] = None


class EmployeeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_code: str
    first_name: str
    last_name: str
    full_name: str
    email: str
    phone: Optional[str] = None
    department: str
    job_title: Optional[str] = None
    manager_id: Optional[str] = None
    manager_name: Optional[str] = None
    cost_center: Optional[str] = None
    is_approver: bool
    approver_type: Optional[Literal["MANAGER", "FINANCE", "SENIOR_HR"]] = None
    violation_count: int
    created_at: datetime
    updated_at: datetime


# Travel Request Schemas
class TravelRequestBase(BaseModel):
    employee_id: str
    departure_date: date
    return_date: date
    origin_city: str = Field(max_length=100)
    origin_state: str = Field(max_length=2)
    destination_city: str = Field(max_length=100)
    destination_state: str = Field(max_length=2)
    business_purpose: str = Field(max_length=500)
    cost_center: str = Field(max_length=50)
    project_code: Optional[str] = Field(default=None, max_length=50)
    estimated_flight_cost: float = Field(ge=0)
    estimated_hotel_cost: float = Field(ge=0)
    estimated_car_cost: Optional[float] = Field(default=None, ge=0)
    flight_preference: Literal["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS"] = "ECONOMY"
    hotel_required: bool = True
    car_required: bool = False


class TravelRequestCreate(TravelRequestBase):
    pass


class TravelRequestUpdate(BaseModel):
    departure_date: Optional[date] = None
    return_date: Optional[date] = None
    origin_city: Optional[str] = Field(default=None, max_length=100)
    origin_state: Optional[str] = Field(default=None, max_length=2)
    destination_city: Optional[str] = Field(default=None, max_length=100)
    destination_state: Optional[str] = Field(default=None, max_length=2)
    business_purpose: Optional[str] = Field(default=None, max_length=500)
    cost_center: Optional[str] = Field(default=None, max_length=50)
    project_code: Optional[str] = Field(default=None, max_length=50)
    estimated_flight_cost: Optional[float] = Field(default=None, ge=0)
    estimated_hotel_cost: Optional[float] = Field(default=None, ge=0)
    estimated_car_cost: Optional[float] = Field(default=None, ge=0)
    flight_preference: Optional[Literal["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS"]] = None
    hotel_required: Optional[bool] = None
    car_required: Optional[bool] = None


class TravelRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_number: str
    employee_id: str
    employee_name: str
    employee_email: str
    department: str
    departure_date: date
    return_date: date
    origin_city: str
    origin_state: str
    destination_city: str
    destination_state: str
    business_purpose: str
    cost_center: str
    project_code: Optional[str] = None
    estimated_flight_cost: float
    estimated_hotel_cost: float
    estimated_car_cost: Optional[float] = None
    estimated_total: float
    flight_preference: Literal["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS"]
    hotel_required: bool
    car_required: bool
    status: Literal["DRAFT", "PENDING_VALIDATION", "PENDING_MANAGER", "PENDING_FINANCE", "PENDING_SENIOR", "APPROVED", "REJECTED", "CANCELLED"]
    policy_violations: List[str]
    rejection_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Approval Schemas
class ApprovalAction(BaseModel):
    comments: Optional[str] = Field(default=None, max_length=500)


class RejectionAction(BaseModel):
    reason: str = Field(max_length=500)
    comments: Optional[str] = Field(default=None, max_length=500)


class ApprovalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    travel_request_id: str
    request_number: str
    employee_name: str
    destination: str
    departure_date: date
    estimated_total: float
    approval_type: Literal["MANAGER", "FINANCE", "SENIOR_HR"]
    approver_id: str
    approver_name: str
    status: Literal["PENDING", "APPROVED", "REJECTED"]
    due_at: datetime
    is_overdue: bool
    comments: Optional[str] = None
    rejection_reason: Optional[str] = None
    decided_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Activity Log Schemas
class ActivityLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    travel_request_id: str
    request_number: str
    action_type: Literal["CREATED", "SUBMITTED", "VALIDATED", "APPROVED", "REJECTED", "ESCALATED", "BOOKED", "CANCELLED"]
    performed_by: str
    performer_name: str
    description: str
    previous_status: Optional[str] = None
    new_status: Optional[str] = None
    details: Optional[dict[str, Any]] = None
    ip_address: Optional[str] = None
    created_at: datetime


# Pagination Schemas
class PaginatedEmployeeResponse(BaseModel):
    items: List[EmployeeResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedTravelRequestResponse(BaseModel):
    items: List[TravelRequestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedApprovalResponse(BaseModel):
    items: List[ApprovalResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedActivityLogResponse(BaseModel):
    items: List[ActivityLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int