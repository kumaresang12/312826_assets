from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Pagination Response
class PaginationResponse(BaseModel):
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)

# User Schemas
class UserBase(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    email: str = Field(max_length=255)
    role: Literal["admin", "project_manager", "team_lead", "developer", "designer"]
    status: Literal["active", "inactive"] = "active"

class UserCreate(UserBase):
    password: str = Field(min_length=6, max_length=255)

class UserUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    email: Optional[str] = Field(None, max_length=255)
    password: Optional[str] = Field(None, min_length=6, max_length=255)
    role: Optional[Literal["admin", "project_manager", "team_lead", "developer", "designer"]] = None
    status: Optional[Literal["active", "inactive"]] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class UserListResponse(BaseModel):
    data: List[UserResponse]
    pagination: PaginationResponse

# Login Schema
class LoginRequest(BaseModel):
    email: str = Field(max_length=255)
    password: str = Field(min_length=6, max_length=255)

class LoginResponse(BaseModel):
    token: str
    user: UserResponse

# Project Schemas
class ProjectBase(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    owner_id: str
    status: Literal["planning", "active", "on_hold", "completed", "cancelled"] = "planning"
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class ProjectCreate(ProjectBase):
    pass

class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    owner_id: Optional[str] = None
    status: Optional[Literal["planning", "active", "on_hold", "completed", "cancelled"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class ProjectResponse(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    owner_name: str
    task_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime

class ProjectListResponse(BaseModel):
    data: List[ProjectResponse]
    pagination: PaginationResponse

# Task Schemas
class TaskBase(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    project_id: str
    assignee_id: Optional[str] = None
    status: Literal["todo", "in_progress", "review", "done", "blocked"] = "todo"
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(None, ge=0)

class TaskCreate(TaskBase):
    pass

class TaskUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    project_id: Optional[str] = None
    assignee_id: Optional[str] = None
    status: Optional[Literal["todo", "in_progress", "review", "done", "blocked"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(None, ge=0)

class TaskResponse(TaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    assignee_name: Optional[str] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime

class TaskListResponse(BaseModel):
    data: List[TaskResponse]
    pagination: PaginationResponse

# Document Schemas
class DocumentBase(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    project_id: str
    type: Literal["requirement", "design", "specification", "report", "other"]
    content: Optional[str] = Field(None, max_length=50000)
    file_url: Optional[str] = Field(None, max_length=500)

class DocumentCreate(DocumentBase):
    pass

class DocumentUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    project_id: Optional[str] = None
    type: Optional[Literal["requirement", "design", "specification", "report", "other"]] = None
    content: Optional[str] = Field(None, max_length=50000)
    file_url: Optional[str] = Field(None, max_length=500)

class DocumentResponse(DocumentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    file_size: Optional[int] = Field(None, ge=0)
    created_at: datetime
    updated_at: datetime

class DocumentListResponse(BaseModel):
    data: List[DocumentResponse]
    pagination: PaginationResponse