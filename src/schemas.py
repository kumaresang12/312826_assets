from pydantic import BaseModel, ConfigDict
from typing import Optional, Literal
from datetime import datetime, date

# Common schemas
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

class PaginationInfo(BaseModel):
    page: int
    page_size: int
    total_items: int
    total_pages: int

# User schemas
class UserSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    email: str
    avatar_url: Optional[str] = None

class UserBase(BaseModel):
    email: str
    first_name: str
    last_name: str
    role: Literal["admin", "project_manager", "developer", "viewer"]
    is_active: bool = True

class UserCreate(UserBase):
    pass

class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    role: Optional[Literal["admin", "project_manager", "developer", "viewer"]] = None
    is_active: Optional[bool] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    avatar_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Project schemas
class ProjectSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    status: Literal["planning", "active", "on_hold", "completed", "cancelled"]

class ProjectBase(BaseModel):
    name: str
    description: Optional[str] = None
    status: Literal["planning", "active", "on_hold", "completed", "cancelled"] = "planning"
    due_date: Optional[date] = None
    budget: Optional[float] = None

class ProjectCreate(ProjectBase):
    owner_id: str

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    status: Optional[Literal["planning", "active", "on_hold", "completed", "cancelled"]] = None
    due_date: Optional[date] = None
    budget: Optional[float] = None

class ProjectResponse(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    owner: UserSummary
    task_count: int
    completed_tasks: int
    progress_percentage: float
    created_at: datetime
    updated_at: datetime

# Task schemas
class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    status: Literal["todo", "in_progress", "review", "done"] = "todo"
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    due_date: Optional[date] = None
    estimated_hours: Optional[int] = None

class TaskCreate(TaskBase):
    project_id: str
    assignee_id: Optional[str] = None

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[Literal["todo", "in_progress", "review", "done"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    assignee_id: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[int] = None
    actual_hours: Optional[int] = None

class TaskResponse(TaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project: ProjectSummary
    assignee: Optional[UserSummary] = None
    actual_hours: Optional[int] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime