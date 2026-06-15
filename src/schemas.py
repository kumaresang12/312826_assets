"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User Schemas
class UserSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str
    email: str
    avatar_url: Optional[str] = None


class UserCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(max_length=255)
    full_name: str = Field(max_length=255)
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    role: Literal["admin", "manager", "member"] = "member"
    is_active: bool = True


class UserUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: Optional[str] = Field(default=None, max_length=255)
    full_name: Optional[str] = Field(default=None, max_length=255)
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    role: Optional[Literal["admin", "manager", "member"]] = None
    is_active: Optional[bool] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    full_name: str
    avatar_url: Optional[str] = None
    role: Literal["admin", "manager", "member"]
    is_active: bool
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Category Schemas
class CategorySummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    color: str


class CategoryCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    color: str = Field(default="#6B7280", max_length=7)
    description: Optional[str] = Field(default=None, max_length=500)


class CategoryUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    color: Optional[str] = Field(default=None, max_length=7)
    description: Optional[str] = Field(default=None, max_length=500)


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    color: str
    description: Optional[str] = None
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class CategoryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CategoryResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Task Schemas
class TaskCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=5000)
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    status: Literal["pending", "in_progress", "completed", "on_hold", "cancelled"] = "pending"
    due_date: Optional[datetime] = None
    assignee_id: Optional[str] = None
    category_id: Optional[str] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    tags: Optional[List[str]] = None


class TaskUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=5000)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["pending", "in_progress", "completed", "on_hold", "cancelled"]] = None
    due_date: Optional[datetime] = None
    assignee_id: Optional[str] = None
    category_id: Optional[str] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    tags: Optional[List[str]] = None


class TaskStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["pending", "in_progress", "completed", "on_hold", "cancelled"]


class TaskAssignRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    assignee_id: str


class BulkAssignRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_ids: List[str] = Field(min_length=1)
    assignee_id: str


class BulkStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_ids: List[str] = Field(min_length=1)
    status: Literal["pending", "in_progress", "completed", "on_hold", "cancelled"]


class BulkOperationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    updated_count: int
    failed_ids: List[str]


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    priority: Literal["low", "medium", "high", "critical"]
    status: Literal["pending", "in_progress", "completed", "on_hold", "cancelled"]
    due_date: Optional[datetime] = None
    assignee_id: Optional[str] = None
    assignee: Optional[UserSummary] = None
    category_id: Optional[str] = None
    category: Optional[CategorySummary] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    tags: Optional[List[str]] = None
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Comment Schemas
class CommentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_id: str
    user_id: str
    content: str = Field(max_length=2000)


class CommentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    user_id: str
    user: Optional[UserSummary] = None
    content: str
    created_at: datetime


class CommentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CommentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    pending_tasks: int
    in_progress_tasks: int
    completed_tasks: int
    overdue_tasks: int
    tasks_due_today: int
    tasks_due_this_week: int
    completion_rate: float
    avg_completion_time_hours: float


class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    action: Literal["created", "updated", "status_changed", "assigned", "commented", "completed"]
    task_id: str
    task_title: str
    user: Optional[UserSummary] = None
    details: Optional[str] = None
    created_at: datetime


class ActivityListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ActivityItem]


# Report Schemas
class UserWorkload(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user: UserSummary
    total_tasks: int
    pending: int
    in_progress: int
    completed: int
    overdue: int
    estimated_hours: float


class WorkloadReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_workloads: List[UserWorkload]
    total_assigned: int
    total_unassigned: int


class CompletionDataPoint(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    period: str
    created: int
    completed: int


class CompletionReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data_points: List[CompletionDataPoint]
    total_created: int
    total_completed: int