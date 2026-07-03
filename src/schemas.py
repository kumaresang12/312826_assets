from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, field_validator
import re


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User schemas
class UserCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    name: str = Field(..., min_length=1, max_length=100)

    @field_validator('email')
    @classmethod
    def validate_email(cls, v: str) -> str:
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(pattern, v):
            raise ValueError('Invalid email format')
        return v.lower()


class UserUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)

    @field_validator('email')
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(pattern, v):
            raise ValueError('Invalid email format')
        return v.lower()


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    name: str
    created_at: datetime
    updated_at: datetime


# Category schemas
class CategoryCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=50)
    color: str = Field(default="#3B82F6")

    @field_validator('color')
    @classmethod
    def validate_color(cls, v: str) -> str:
        pattern = r'^#[0-9A-Fa-f]{6}$'
        if not re.match(pattern, v):
            raise ValueError('Color must be in hex format (#RRGGBB)')
        return v


class CategoryUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    color: Optional[str] = None

    @field_validator('color')
    @classmethod
    def validate_color(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        pattern = r'^#[0-9A-Fa-f]{6}$'
        if not re.match(pattern, v):
            raise ValueError('Color must be in hex format (#RRGGBB)')
        return v


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    name: str
    color: str
    task_count: int
    created_at: datetime
    updated_at: datetime


# Task schemas
class TaskCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    due_date: Optional[datetime] = None
    priority: Literal['low', 'medium', 'high'] = 'medium'
    category_id: Optional[str] = None

    @field_validator('title')
    @classmethod
    def validate_title(cls, v: str) -> str:
        if not v.strip():
            raise ValueError('Title cannot be empty or whitespace only')
        return v


class TaskUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    due_date: Optional[datetime] = None
    priority: Optional[Literal['low', 'medium', 'high']] = None
    completed: Optional[bool] = None
    category_id: Optional[str] = None

    @field_validator('title')
    @classmethod
    def validate_title(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not v.strip():
            raise ValueError('Title cannot be empty or whitespace only')
        return v


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    title: str
    description: Optional[str] = None
    completed: bool
    due_date: Optional[datetime] = None
    priority: Literal['low', 'medium', 'high']
    category_id: Optional[str] = None
    category: Optional[CategoryResponse] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    limit: int
    total_pages: int


class TaskStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    completed_tasks: int
    active_tasks: int
    overdue_tasks: int
    tasks_due_today: int
    tasks_due_this_week: int
    by_priority: dict[str, int]


class ToggleCompletionRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    completed: bool


class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    timestamp: datetime