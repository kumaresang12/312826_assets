from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, field_validator
import re


# Enums as Literals
RoleType = Literal["REQUESTER", "APPROVER_L1", "APPROVER_L2", "AUDITOR", "ADMIN"]
CategoryType = Literal["PRODUCTIVITY", "DEVELOPMENT", "SECURITY", "DESIGN", "COMMUNICATION", "OTHER"]
UrgencyType = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]
StatusType = Literal["SUBMITTED", "PENDING_L1", "PENDING_L2", "APPROVED", "REJECTED", "CANCELLED"]
ApprovalLevelType = Literal["L1", "L2"]
DecisionType = Literal["APPROVED", "REJECTED"]


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Auth Schemas
class LoginRequest(BaseModel):
    username: str = Field(..., max_length=100)
    password: str = Field(..., max_length=100)


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "Bearer"
    expires_in: int = 1800
    user: "UserResponse"


# User Schemas
class UserBase(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: str = Field(..., max_length=255)
    full_name: Optional[str] = Field(None, max_length=200)
    roles: List[RoleType] = Field(..., min_length=1)
    active: bool = True


class CreateUserRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=100)
    full_name: Optional[str] = Field(None, max_length=200)
    roles: List[RoleType] = Field(..., min_length=1)
    active: bool = True

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if not re.search(r"[A-Z]", v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not re.search(r"[a-z]", v):
            raise ValueError("Password must contain at least one lowercase letter")
        if not re.search(r"\d", v):
            raise ValueError("Password must contain at least one digit")
        if not re.search(r"[!@#$%^&*(),.?\":{}|<>]", v):
            raise ValueError("Password must contain at least one special character")
        return v

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        if "@" not in v or "." not in v.split("@")[-1]:
            raise ValueError("Invalid email format")
        return v


class UpdateUserRequest(BaseModel):
    email: Optional[str] = Field(None, max_length=255)
    full_name: Optional[str] = Field(None, max_length=200)
    roles: Optional[List[RoleType]] = Field(None, min_length=1)
    active: Optional[bool] = None

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and ("@" not in v or "." not in v.split("@")[-1]):
            raise ValueError("Invalid email format")
        return v


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    username: str
    email: str
    full_name: Optional[str] = None
    roles: List[RoleType]
    active: bool
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Request Schemas
class CreateRequestRequest(BaseModel):
    software_name: str = Field(..., min_length=2, max_length=200)
    category: CategoryType
    business_justification: str = Field(..., min_length=20, max_length=2000)
    estimated_cost: float = Field(..., ge=0, le=999999.99)
    urgency: UrgencyType


class CancelRequestRequest(BaseModel):
    cancellation_reason: str = Field(..., min_length=10, max_length=500)


class RequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_number: str
    software_name: str
    category: CategoryType
    business_justification: str
    estimated_cost: float
    urgency: UrgencyType
    status: StatusType
    jsm_ticket_key: Optional[str] = None
    cancellation_reason: Optional[str] = None
    requester_id: str
    requester_name: str
    created_at: datetime
    updated_at: datetime


class RequestListResponse(BaseModel):
    items: List[RequestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ApprovalHistoryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    approver_level: ApprovalLevelType
    approver_id: str
    approver_name: str
    decision: DecisionType
    comments: Optional[str] = None
    decision_date: datetime


class RequestDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_number: str
    software_name: str
    category: CategoryType
    business_justification: str
    estimated_cost: float
    urgency: UrgencyType
    status: StatusType
    jsm_ticket_key: Optional[str] = None
    cancellation_reason: Optional[str] = None
    requester_id: str
    requester_name: str
    requester_email: str
    required_approval_levels: List[ApprovalLevelType]
    approval_history: List[ApprovalHistoryItem]
    created_at: datetime
    updated_at: datetime


class AuditRequestListResponse(BaseModel):
    items: List[RequestDetailResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Approval Schemas
class ApprovalDecisionRequest(BaseModel):
    comments: Optional[str] = Field(None, max_length=1000)


# Approval Rule Schemas
class CreateApprovalRuleRequest(BaseModel):
    category: CategoryType
    cost_threshold: float = Field(..., ge=0, le=999999.99)
    required_levels: List[ApprovalLevelType] = Field(..., min_length=1)
    active: bool = True


class UpdateApprovalRuleRequest(BaseModel):
    cost_threshold: Optional[float] = Field(None, ge=0, le=999999.99)
    required_levels: Optional[List[ApprovalLevelType]] = Field(None, min_length=1)
    active: Optional[bool] = None


class ApprovalRuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    category: CategoryType
    cost_threshold: float
    required_levels: List[ApprovalLevelType]
    active: bool
    created_at: datetime
    updated_at: datetime


class ApprovalRuleListResponse(BaseModel):
    items: List[ApprovalRuleResponse]
    total: int


# Health Check
class HealthResponse(BaseModel):
    status: str = "healthy"


# Update forward references
LoginResponse.model_rebuild()