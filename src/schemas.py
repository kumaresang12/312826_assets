"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, field_validator, EmailStr
import re


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Component Schemas
class ComponentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    angular_path: str = Field(..., max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    component_type: Literal["page", "feature", "shared", "layout"]
    status: Literal["pending", "in_progress", "completed", "blocked"] = "pending"
    priority: Literal["low", "medium", "high", "critical"]
    estimated_hours: float = Field(..., ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    assigned_to: Optional[str] = None
    description: Optional[str] = Field(default=None, max_length=2000)
    dependencies: Optional[str] = Field(default=None, max_length=1000)


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    angular_path: str = Field(..., max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    component_type: Literal["page", "feature", "shared", "layout"]
    status: Literal["pending", "in_progress", "completed", "blocked"] = "pending"
    priority: Literal["low", "medium", "high", "critical"]
    estimated_hours: float = Field(..., ge=0)
    assigned_to: Optional[str] = None
    description: Optional[str] = Field(default=None, max_length=2000)
    dependencies: Optional[str] = Field(default=None, max_length=1000)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    component_type: Optional[Literal["page", "feature", "shared", "layout"]] = None
    status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    assigned_to: Optional[str] = None
    description: Optional[str] = Field(default=None, max_length=2000)
    dependencies: Optional[str] = Field(default=None, max_length=1000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    angular_path: str
    react_path: Optional[str] = None
    component_type: Literal["page", "feature", "shared", "layout"]
    status: Literal["pending", "in_progress", "completed", "blocked"]
    priority: Literal["low", "medium", "high", "critical"]
    estimated_hours: float
    actual_hours: Optional[float] = None
    assigned_to: Optional[str] = None
    assigned_developer_name: Optional[str] = None
    description: Optional[str] = None
    dependencies: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Developer Schemas
class DeveloperBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    is_active: bool = True

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid email format")
        return v


class DeveloperCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    is_active: bool = True

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid email format")
        return v


class DeveloperUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    is_active: Optional[bool] = None

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid email format")
        return v


class DeveloperResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    is_active: bool
    assigned_components_count: int = 0
    created_at: datetime
    updated_at: datetime


class DeveloperListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DeveloperResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Migration Note Schemas
class MigrationNoteBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    note_type: Literal["issue", "decision", "todo", "info"]
    content: str = Field(..., max_length=5000)


class MigrationNoteCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    note_type: Literal["issue", "decision", "todo", "info"]
    content: str = Field(..., max_length=5000)


class MigrationNoteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: Optional[str] = None
    note_type: Literal["issue", "decision", "todo", "info"]
    content: str
    created_at: datetime


class MigrationNoteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MigrationNoteResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats Schema
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    pending_count: int
    in_progress_count: int
    completed_count: int
    blocked_count: int
    total_estimated_hours: float
    total_actual_hours: float
    completion_percentage: float
    active_developers: int