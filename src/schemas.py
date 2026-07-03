from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Task Schemas
class TaskCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=255)
    description: Optional[str] = Field(default=None, max_length=5000)
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    assignee_id: Optional[str] = None
    deadline: Optional[datetime] = None
    tags: List[str] = Field(default_factory=list)
    effort_hours: Optional[float] = Field(default=None, ge=0)


class TaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=5000)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    assignee_id: Optional[str] = None
    deadline: Optional[datetime] = None
    tags: Optional[List[str]] = None
    effort_hours: Optional[float] = Field(default=None, ge=0)


class TaskTransition(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    new_status: Literal["created", "backlog", "in_progress", "in_review", "blocked", "completed", "archived", "cancelled"]
    comment: Optional[str] = Field(default=None, max_length=1000)


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    status: Literal["created", "backlog", "in_progress", "in_review", "blocked", "completed", "archived", "cancelled"]
    priority: Literal["low", "medium", "high", "critical"]
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    deadline: Optional[datetime] = None
    tags: List[str] = Field(default_factory=list)
    effort_hours: Optional[float] = None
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


# Task History Schemas
class TaskHistoryEntry(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    action: Literal["created", "updated", "status_changed", "assigned", "deleted"]
    field_name: Optional[str] = None
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    changed_by_id: Optional[str] = None
    changed_by_name: Optional[str] = None
    comment: Optional[str] = None
    created_at: datetime


class TaskHistoryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskHistoryEntry]
    total: int
    page: int
    page_size: int
    total_pages: int


# User Schemas
class UserCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    full_name: str = Field(..., max_length=255)
    role: Literal["admin", "manager", "member"] = "member"
    is_active: bool = True


class UserUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: Optional[str] = Field(default=None, max_length=255)
    role: Optional[Literal["admin", "manager", "member"]] = None
    is_active: Optional[bool] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    full_name: str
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


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    tasks_by_status: dict[str, int]
    tasks_by_priority: dict[str, int]
    overdue_tasks: int
    tasks_due_this_week: int
    total_users: int
    active_users: int


class RecentActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    action: str
    task_id: Optional[str] = None
    task_title: Optional[str] = None
    user_name: Optional[str] = None
    description: str
    created_at: datetime


class RecentActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RecentActivityItem]