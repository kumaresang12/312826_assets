from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Component Schemas
class ComponentBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    vue_file_path: str = Field(..., max_length=255)
    react_file_path: Optional[str] = Field(default=None, max_length=255)
    complexity: Literal["low", "medium", "high"]
    migration_status: Literal["pending", "in_progress", "review", "completed"] = "pending"
    assigned_to: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=2000)
    estimated_hours: Optional[float] = Field(default=None, ge=0)


class ComponentCreate(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    vue_file_path: str = Field(..., max_length=255)
    react_file_path: Optional[str] = Field(default=None, max_length=255)
    complexity: Literal["low", "medium", "high"]
    migration_status: Literal["pending", "in_progress", "review", "completed"] = "pending"
    assigned_to: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=2000)
    estimated_hours: Optional[float] = Field(default=None, ge=0)


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    vue_file_path: Optional[str] = Field(default=None, max_length=255)
    react_file_path: Optional[str] = Field(default=None, max_length=255)
    complexity: Optional[Literal["low", "medium", "high"]] = None
    migration_status: Optional[Literal["pending", "in_progress", "review", "completed"]] = None
    assigned_to: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=2000)
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: Optional[str] = None
    vue_file_path: str
    react_file_path: Optional[str] = None
    complexity: Literal["low", "medium", "high"]
    migration_status: Literal["pending", "in_progress", "review", "completed"]
    assigned_to: Optional[str] = None
    assigned_developer_name: Optional[str] = None
    notes: Optional[str] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Pattern Schemas
class PatternBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    category: Literal["hooks", "components", "state", "routing", "forms", "utilities"]
    vue_example: str = Field(..., max_length=5000)
    react_example: str = Field(..., max_length=5000)
    usage_notes: Optional[str] = Field(default=None, max_length=2000)


class PatternCreate(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    category: Literal["hooks", "components", "state", "routing", "forms", "utilities"]
    vue_example: str = Field(..., max_length=5000)
    react_example: str = Field(..., max_length=5000)
    usage_notes: Optional[str] = Field(default=None, max_length=2000)


class PatternUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    category: Optional[Literal["hooks", "components", "state", "routing", "forms", "utilities"]] = None
    vue_example: Optional[str] = Field(default=None, max_length=5000)
    react_example: Optional[str] = Field(default=None, max_length=5000)
    usage_notes: Optional[str] = Field(default=None, max_length=2000)


class PatternResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: Optional[str] = None
    category: Literal["hooks", "components", "state", "routing", "forms", "utilities"]
    vue_example: str
    react_example: str
    usage_notes: Optional[str] = None
    usage_count: int = 0
    created_at: datetime
    updated_at: datetime


class PatternListResponse(BaseModel):
    items: List[PatternResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Developer Schemas
class DeveloperBase(BaseModel):
    name: str = Field(..., max_length=100)
    email: EmailStr = Field(..., max_length=255)
    skill_level: Literal["junior", "mid", "senior"]
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class DeveloperCreate(BaseModel):
    name: str = Field(..., max_length=100)
    email: EmailStr = Field(..., max_length=255)
    skill_level: Literal["junior", "mid", "senior"]
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class DeveloperUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[EmailStr] = Field(default=None, max_length=255)
    skill_level: Optional[Literal["junior", "mid", "senior"]] = None
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class DeveloperResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    email: str
    skill_level: Literal["junior", "mid", "senior"]
    avatar_url: Optional[str] = None
    components_assigned: int = 0
    components_completed: int = 0
    created_at: datetime
    updated_at: datetime


class DeveloperListResponse(BaseModel):
    items: List[DeveloperResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    total_components: int = 0
    pending_count: int = 0
    in_progress_count: int = 0
    review_count: int = 0
    completed_count: int = 0
    completion_percentage: float = 0.0
    total_patterns: int = 0
    total_developers: int = 0
    total_estimated_hours: float = 0.0
    total_actual_hours: float = 0.0