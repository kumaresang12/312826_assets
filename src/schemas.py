from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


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
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    component_type: Literal["primitive", "compound", "page", "feature"]
    wave: Literal[1, 2, 3]
    angular_path: str = Field(..., max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    priority: int = Field(default=3, ge=1, le=5)
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    assignee: Optional[str] = Field(default=None, max_length=100)


class ComponentCreateRequest(ComponentBase):
    pass


class ComponentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    component_type: Optional[Literal["primitive", "compound", "page", "feature"]] = None
    wave: Optional[Literal[1, 2, 3]] = None
    angular_path: Optional[str] = Field(default=None, max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    priority: Optional[int] = Field(default=None, ge=1, le=5)
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    migration_status: Optional[Literal["pending", "in_progress", "migrated", "tested", "deployed"]] = None
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    assignee: Optional[str] = Field(default=None, max_length=100)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    component_type: Literal["primitive", "compound", "page", "feature"]
    wave: Literal[1, 2, 3]
    angular_path: str
    react_path: Optional[str] = None
    priority: int
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    migration_status: Literal["pending", "in_progress", "migrated", "tested", "deployed"]
    test_coverage: Optional[float] = None
    assignee: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Wave Schemas
class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_number: Literal[1, 2, 3]
    name: str
    description: Optional[str] = None
    status: Literal["not_started", "in_progress", "completed"]
    planned_hours: int
    actual_hours: int
    start_date: date
    target_end_date: date
    actual_end_date: Optional[date] = None
    traffic_percentage: int
    components_total: int
    components_completed: int
    created_at: datetime
    updated_at: datetime


class WaveUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["not_started", "in_progress", "completed"]] = None
    actual_hours: Optional[int] = Field(default=None, ge=0)
    actual_end_date: Optional[date] = None
    traffic_percentage: Optional[int] = Field(default=None, ge=0, le=100)


class WaveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WaveResponse]
    total: int


# Issue Schemas
class IssueBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal["p1", "p2", "p3", "p4"]
    component_id: Optional[str] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    steps_to_reproduce: Optional[str] = Field(default=None, max_length=2000)


class IssueCreateRequest(IssueBase):
    pass


class IssueUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal["p1", "p2", "p3", "p4"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    component_id: Optional[str] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    steps_to_reproduce: Optional[str] = Field(default=None, max_length=2000)
    resolution: Optional[str] = Field(default=None, max_length=2000)


class IssueResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    issue_number: str
    title: str
    description: Optional[str] = None
    severity: Literal["p1", "p2", "p3", "p4"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    assignee: Optional[str] = None
    steps_to_reproduce: Optional[str] = None
    resolution: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class IssueListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[IssueResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_migrated: int
    components_in_progress: int
    components_pending: int
    overall_progress_percent: float
    average_test_coverage: float
    total_estimated_hours: float
    total_actual_hours: float
    open_issues_count: int
    p1_issues_count: int
    current_wave: int
    current_traffic_percentage: int