from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, Literal, Any
from datetime import datetime
import re

# Common response schemas
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class PaginationResponse(BaseModel):
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total: int = Field(ge=0)
    total_pages: int = Field(ge=0)

# Task schemas
class TaskBase(BaseModel):
    title: str = Field(max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    due_date: Optional[datetime] = None
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    category_id: Optional[str] = None

class TaskRequest(TaskBase):
    pass

class TaskUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    due_date: Optional[datetime] = None
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    category_id: Optional[str] = None

class TaskResponse(TaskBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    status: Literal["pending", "completed", "archived"]
    category_name: Optional[str] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime

# Category schemas
class CategoryBase(BaseModel):
    name: str = Field(max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    color: str = Field(default="#3B82F6")
    
    @field_validator('color')
    @classmethod
    def validate_color(cls, v: str) -> str:
        if not re.match(r'^#[0-9a-fA-F]{6}$', v):
            raise ValueError('Color must be a valid hex color (#RRGGBB)')
        return v

class CategoryRequest(CategoryBase):
    pass

class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    color: Optional[str] = None
    
    @field_validator('color')
    @classmethod
    def validate_color(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not re.match(r'^#[0-9a-fA-F]{6}$', v):
            raise ValueError('Color must be a valid hex color (#RRGGBB)')
        return v

class CategoryResponse(CategoryBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    task_count: int
    created_at: datetime
    updated_at: datetime

# Settings schemas
class SettingsBase(BaseModel):
    default_priority: Literal["low", "medium", "high", "urgent"] = "medium"
    auto_archive_completed: bool = False
    archive_after_days: int = Field(default=30, ge=1, le=365)
    notifications_enabled: bool = True
    theme: Literal["light", "dark", "auto"] = "auto"

class SettingsRequest(SettingsBase):
    default_priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    auto_archive_completed: Optional[bool] = None
    archive_after_days: Optional[int] = Field(None, ge=1, le=365)
    notifications_enabled: Optional[bool] = None
    theme: Optional[Literal["light", "dark", "auto"]] = None

class SettingsResponse(SettingsBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    updated_at: datetime