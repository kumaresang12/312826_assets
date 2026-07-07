from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int = Field(example=422)
    error_type: str = Field(example="validation_error")
    message: str = Field(example="Invalid input")
    details: Optional[dict[str, Any]] = None

# User Schemas
class UserBase(BaseModel):
    email: str = Field(max_length=255)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    role: Literal['admin', 'user', 'viewer']
    status: Literal['active', 'inactive'] = 'active'
    phone: Optional[str] = Field(None, max_length=20)
    department: Optional[str] = Field(None, max_length=100)

class UserRequest(UserBase):
    pass

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Setting Schemas
class SettingRequest(BaseModel):
    value: str = Field(max_length=1000)

class SettingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    key: str = Field(max_length=100)
    value: str = Field(max_length=1000)
    category: Literal['system', 'security', 'notifications', 'integrations']
    description: str = Field(max_length=500)
    is_sensitive: bool = False
    updated_at: datetime

# Metrics Response Schema
class MetricsResponse(BaseModel):
    total_users: int = Field(ge=0)
    active_users: int = Field(ge=0)
    total_reports: int = Field(ge=0)
    system_uptime: float = Field(description="Uptime percentage")
    storage_used_gb: Optional[float] = Field(None, ge=0)
    period: Optional[Literal['1d', '7d', '30d', '90d']] = None

# Report Schemas
class ReportBase(BaseModel):
    name: str = Field(max_length=200)
    category: Literal['system', 'user', 'security']
    date_range_start: date
    date_range_end: date
    filters: Optional[dict[str, Any]] = None

class ReportRequest(ReportBase):
    pass

class ReportResponse(ReportBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['pending', 'processing', 'completed', 'failed'] = 'pending'
    file_size_bytes: Optional[int] = Field(None, ge=0)
    row_count: Optional[int] = Field(None, ge=0)
    created_at: datetime
    updated_at: datetime

# Paginated Response Schemas
class UserListResponse(BaseModel):
    users: List[UserResponse]
    total: int
    page: int
    page_size: int

class ReportListResponse(BaseModel):
    reports: List[ReportResponse]
    total: int
    page: int
    page_size: int