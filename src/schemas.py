from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Health Response
class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str


# User Schemas
class UserSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    avatar_url: Optional[str] = None


class UserCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    name: str = Field(..., min_length=1, max_length=255)
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class UserUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    is_active: Optional[bool] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    name: str
    avatar_url: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Task Schemas
class TaskCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["TO_DO", "IN_PROGRESS", "DONE"]] = "TO_DO"
    priority: Optional[Literal["HIGH", "MEDIUM", "LOW"]] = "MEDIUM"
    assignee_id: Optional[str] = None
    created_by: str


class TaskUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["TO_DO", "IN_PROGRESS", "DONE"]] = None
    priority: Optional[Literal["HIGH", "MEDIUM", "LOW"]] = None
    assignee_id: Optional[str] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    status: Literal["TO_DO", "IN_PROGRESS", "DONE"]
    priority: Literal["HIGH", "MEDIUM", "LOW"]
    assignee_id: Optional[str] = None
    assignee: Optional[UserSummary] = None
    created_by: str
    creator: Optional[UserSummary] = None
    created_at: datetime
    updated_at: datetime
    status_updated_at: Optional[datetime] = None
    assigned_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Bulk Status Update
class BulkStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_ids: List[str] = Field(..., min_length=1, max_length=100)
    status: Literal["TO_DO", "IN_PROGRESS", "DONE"]


class BulkUpdateResult(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_id: str
    success: bool
    error: Optional[str] = None


class BulkStatusUpdateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    updated_count: int
    failed_count: int
    results: List[BulkUpdateResult]


# Audit Log Schemas
class AuditLogEntry(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    action: Literal["CREATED", "UPDATED", "STATUS_CHANGED", "ASSIGNED", "UNASSIGNED", "DELETED"]
    field_name: Optional[str] = None
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    changed_by: str
    changed_by_user: Optional[UserSummary] = None
    changed_at: datetime


class AuditLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditLogEntry]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class TasksByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    TO_DO: int = 0
    IN_PROGRESS: int = 0
    DONE: int = 0


class TasksByPriority(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    HIGH: int = 0
    MEDIUM: int = 0
    LOW: int = 0


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    tasks_by_status: TasksByStatus
    tasks_by_priority: TasksByPriority
    tasks_completed_today: int
    tasks_created_today: int
    overdue_tasks: int
    unassigned_tasks: Optional[int] = 0


class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    action: Literal["CREATED", "UPDATED", "STATUS_CHANGED", "ASSIGNED", "UNASSIGNED", "DELETED"]
    task_id: str
    task_title: str
    user: UserSummary
    description: Optional[str] = None
    timestamp: datetime


class RecentActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ActivityItem]