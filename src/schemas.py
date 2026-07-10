from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Literal
from datetime import datetime, date

# User Schemas
class UserBase(BaseModel):
    name: str = Field(..., max_length=255)
    email: str = Field(..., max_length=255)
    role: Literal["ADMIN", "PROJECT_MANAGER", "DEVELOPER", "VIEWER"] = "DEVELOPER"

class UserRequest(UserBase):
    password: str = Field(..., min_length=6)

class UserUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    email: Optional[str] = Field(None, max_length=255)
    password: Optional[str] = Field(None, min_length=6)
    role: Optional[Literal["ADMIN", "PROJECT_MANAGER", "DEVELOPER", "VIEWER"]] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Project Schemas
class ProjectBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: Optional[str] = None
    status: Literal["ACTIVE", "COMPLETED", "ARCHIVED"] = "ACTIVE"
    owner_id: str
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class ProjectRequest(ProjectBase):
    pass

class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None
    status: Optional[Literal["ACTIVE", "COMPLETED", "ARCHIVED"]] = None
    owner_id: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class ProjectResponse(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    owner: Optional[UserResponse] = None
    task_count: int = 0
    created_at: datetime
    updated_at: datetime

# Task Schemas
class TaskBase(BaseModel):
    title: str = Field(..., max_length=255)
    description: Optional[str] = None
    status: Literal["TODO", "IN_PROGRESS", "DONE", "CANCELLED"] = "TODO"
    priority: Literal["LOW", "MEDIUM", "HIGH", "URGENT"] = "MEDIUM"
    project_id: str
    assigned_to_id: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(None, ge=0)

class TaskRequest(TaskBase):
    pass

class TaskUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None
    status: Optional[Literal["TODO", "IN_PROGRESS", "DONE", "CANCELLED"]] = None
    priority: Optional[Literal["LOW", "MEDIUM", "HIGH", "URGENT"]] = None
    project_id: Optional[str] = None
    assigned_to_id: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(None, ge=0)

class TaskResponse(TaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project: Optional[ProjectResponse] = None
    assigned_to: Optional[UserResponse] = None
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime

# Auth Schemas
class LoginRequest(BaseModel):
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=6)

class LoginResponse(BaseModel):
    access_token: str
    refresh_token: str
    user: UserResponse

# Pagination Schema
class PaginationMeta(BaseModel):
    current_page: int
    per_page: int
    total: int
    last_page: int
    has_more: bool

# Error Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None