from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# FeatureFlag Schemas
class FeatureFlagBase(BaseModel):
    name: str = Field(..., max_length=100)
    key: str = Field(..., max_length=50)
    description: Optional[str] = Field(None, max_length=500)
    status: Literal["enabled", "disabled"] = "disabled"
    target_framework: Literal["react", "angular", "both"]
    rollout_percentage: int = Field(0, ge=0, le=100)


class FeatureFlagCreate(BaseModel):
    name: str = Field(..., max_length=100)
    key: str = Field(..., max_length=50)
    description: Optional[str] = Field(None, max_length=500)
    status: Literal["enabled", "disabled"] = "disabled"
    target_framework: Literal["react", "angular", "both"]
    rollout_percentage: int = Field(0, ge=0, le=100)


class FeatureFlagUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    status: Optional[Literal["enabled", "disabled"]] = None
    target_framework: Optional[Literal["react", "angular", "both"]] = None
    rollout_percentage: Optional[int] = Field(None, ge=0, le=100)


class FeatureFlagResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    key: str
    description: Optional[str] = None
    status: Literal["enabled", "disabled"]
    target_framework: Literal["react", "angular", "both"]
    rollout_percentage: int
    created_at: datetime
    updated_at: datetime


class FeatureFlagListResponse(BaseModel):
    items: List[FeatureFlagResponse]
    total: int
    page: int
    page_size: int


# MigrationTask Schemas
class MigrationTaskBase(BaseModel):
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(None, max_length=1000)
    component_type: Literal["page", "component", "service", "utility"]
    source_path: Optional[str] = Field(None, max_length=255)
    target_path: Optional[str] = Field(None, max_length=255)
    status: Literal["pending", "in_progress", "completed", "blocked"] = "pending"
    priority: Literal["low", "medium", "high", "critical"]
    estimated_hours: float = Field(..., ge=0)
    actual_hours: Optional[float] = Field(None, ge=0)
    due_date: Optional[date] = None
    notes: Optional[str] = Field(None, max_length=2000)


class MigrationTaskCreate(BaseModel):
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(None, max_length=1000)
    component_type: Literal["page", "component", "service", "utility"]
    source_path: Optional[str] = Field(None, max_length=255)
    target_path: Optional[str] = Field(None, max_length=255)
    status: Literal["pending", "in_progress", "completed", "blocked"] = "pending"
    priority: Literal["low", "medium", "high", "critical"]
    estimated_hours: float = Field(..., ge=0)
    due_date: Optional[date] = None
    notes: Optional[str] = Field(None, max_length=2000)


class MigrationTaskUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=150)
    description: Optional[str] = Field(None, max_length=1000)
    component_type: Optional[Literal["page", "component", "service", "utility"]] = None
    source_path: Optional[str] = Field(None, max_length=255)
    target_path: Optional[str] = Field(None, max_length=255)
    status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    estimated_hours: Optional[float] = Field(None, ge=0)
    actual_hours: Optional[float] = Field(None, ge=0)
    due_date: Optional[date] = None
    notes: Optional[str] = Field(None, max_length=2000)


class MigrationTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    task_number: str
    name: str
    description: Optional[str] = None
    component_type: Literal["page", "component", "service", "utility"]
    source_path: Optional[str] = None
    target_path: Optional[str] = None
    status: Literal["pending", "in_progress", "completed", "blocked"]
    priority: Literal["low", "medium", "high", "critical"]
    estimated_hours: float
    actual_hours: Optional[float] = None
    due_date: Optional[date] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MigrationTaskListResponse(BaseModel):
    items: List[MigrationTaskResponse]
    total: int
    page: int
    page_size: int


# SharedComponent Schemas
class SharedComponentBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    category: Literal["api_client", "utility", "type_definition", "business_logic"]
    package_path: Optional[str] = Field(None, max_length=255)
    version: str = Field(..., max_length=20)
    dependencies: Optional[str] = Field(None, max_length=1000)
    usage_example: Optional[str] = Field(None, max_length=2000)


class SharedComponentCreate(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    category: Literal["api_client", "utility", "type_definition", "business_logic"]
    package_path: Optional[str] = Field(None, max_length=255)
    version: str = Field(..., max_length=20)
    dependencies: Optional[str] = Field(None, max_length=1000)
    usage_example: Optional[str] = Field(None, max_length=2000)


class SharedComponentUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    category: Optional[Literal["api_client", "utility", "type_definition", "business_logic"]] = None
    package_path: Optional[str] = Field(None, max_length=255)
    version: Optional[str] = Field(None, max_length=20)
    dependencies: Optional[str] = Field(None, max_length=1000)
    usage_example: Optional[str] = Field(None, max_length=2000)


class SharedComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: Optional[str] = None
    category: Literal["api_client", "utility", "type_definition", "business_logic"]
    package_path: Optional[str] = None
    version: str
    dependencies: Optional[str] = None
    usage_example: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class SharedComponentListResponse(BaseModel):
    items: List[SharedComponentResponse]
    total: int
    page: int
    page_size: int


# Dashboard Stats Schemas
class TasksByStatus(BaseModel):
    pending: int = 0
    in_progress: int = 0
    completed: int = 0
    blocked: int = 0


class TasksByPriority(BaseModel):
    low: int = 0
    medium: int = 0
    high: int = 0
    critical: int = 0


class ComponentsByCategory(BaseModel):
    api_client: int = 0
    utility: int = 0
    type_definition: int = 0
    business_logic: int = 0


class DashboardStats(BaseModel):
    total_tasks: int
    tasks_by_status: TasksByStatus
    tasks_by_priority: TasksByPriority
    total_feature_flags: int
    enabled_flags: int
    total_shared_components: int
    components_by_category: ComponentsByCategory