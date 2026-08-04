from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict

# Error Response
class ErrorResponse(BaseModel):
    status_code: int = Field(example=422)
    error_type: str = Field(example="validation_error")
    message: str = Field(example="Invalid input")
    details: Optional[dict[str, Any]] = None

# User schemas
class UserBase(BaseModel):
    email: str = Field(pattern=r'^[^@]+@[^@]+\.[^@]+$')
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    role: Literal['admin', 'agent', 'employee']
    is_active: bool = True

class CreateUserRequest(UserBase):
    password: str = Field(min_length=6)

class UpdateUserRequest(BaseModel):
    email: Optional[str] = Field(None, pattern=r'^[^@]+@[^@]+\.[^@]+$')
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    role: Optional[Literal['admin', 'agent', 'employee']] = None
    is_active: Optional[bool] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str
    last_login: Optional[datetime] = None
    created_at: datetime

# Auth schemas
class LoginRequest(BaseModel):
    email: str = Field(pattern=r'^[^@]+@[^@]+\.[^@]+$')
    password: str = Field(min_length=6)

class AuthResponse(BaseModel):
    user: UserResponse
    token: str

# Category schemas
class CategoryBase(BaseModel):
    name: str = Field(max_length=100)
    description: str
    is_active: bool = True

class CreateCategoryRequest(CategoryBase):
    pass

class UpdateCategoryRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = None
    is_active: Optional[bool] = None

class CategoryResponse(CategoryBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_count: int
    created_at: datetime

# Request schemas
class RequestBase(BaseModel):
    title: str = Field(max_length=200)
    description: str
    priority: Literal['low', 'medium', 'high', 'critical']
    due_date: Optional[datetime] = None

class CreateRequestRequest(RequestBase):
    category_id: str

class UpdateRequestRequest(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = None
    status: Optional[Literal['open', 'in_progress', 'resolved', 'closed']] = None
    priority: Optional[Literal['low', 'medium', 'high', 'critical']] = None
    assigned_to: Optional[str] = None
    due_date: Optional[datetime] = None

class AttachmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    filename: str
    file_size: int
    content_type: str
    download_url: str
    uploaded_by: UserResponse
    created_at: datetime

class RequestResponse(RequestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_number: str
    status: Literal['open', 'in_progress', 'resolved', 'closed']
    category: CategoryResponse
    requester: UserResponse
    assigned_to: Optional[UserResponse] = None
    resolved_at: Optional[datetime] = None
    sla_status: Literal['on_time', 'at_risk', 'overdue']
    attachments: List[AttachmentResponse] = []
    created_at: datetime
    updated_at: datetime

class RequestList(BaseModel):
    items: List[RequestResponse]
    total: int
    page: int
    page_size: int

# Comment schemas
class CreateCommentRequest(BaseModel):
    content: str
    visibility: Literal['public', 'internal']

class CommentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    content: str
    visibility: Literal['public', 'internal']
    author: UserResponse
    created_at: datetime

# SLA Policy schemas
class SLAPolicyBase(BaseModel):
    name: str = Field(max_length=100)
    response_time_hours: int = Field(ge=1)
    resolution_time_hours: int = Field(ge=1)
    is_active: bool = True

class CreateSLAPolicyRequest(SLAPolicyBase):
    category_id: str
    priority: Literal['low', 'medium', 'high', 'critical']

class UpdateSLAPolicyRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    response_time_hours: Optional[int] = Field(None, ge=1)
    resolution_time_hours: Optional[int] = Field(None, ge=1)
    is_active: Optional[bool] = None

class SLAPolicyResponse(SLAPolicyBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    category: CategoryResponse
    priority: Literal['low', 'medium', 'high', 'critical']
    created_at: datetime

# Dashboard schemas
class DashboardStats(BaseModel):
    total_requests: int
    open_requests: int
    overdue_requests: int
    resolved_today: int
    avg_resolution_time: Optional[float] = None
    sla_compliance: Optional[float] = None

# Report schemas
class ReportSummary(BaseModel):
    total_requests: Optional[int] = None
    resolved_requests: Optional[int] = None
    avg_resolution_time: Optional[float] = None
    sla_compliance: Optional[float] = None

class ReportTrend(BaseModel):
    date: str
    requests_created: Optional[int] = None
    requests_resolved: Optional[int] = None

class ReportCategory(BaseModel):
    category_name: Optional[str] = None
    request_count: Optional[int] = None

class ReportData(BaseModel):
    summary: ReportSummary
    trends: List[ReportTrend]
    by_category: Optional[List[ReportCategory]] = None

# Bulk update schemas
class BulkUpdateRequest(BaseModel):
    request_ids: List[str]
    status: Literal['open', 'in_progress', 'resolved', 'closed']
    assigned_to: Optional[str] = None

class BulkUpdateResponse(BaseModel):
    updated_count: int