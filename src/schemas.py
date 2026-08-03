from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Phase schemas
class PhaseBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    phase_number: int = Field(ge=0, le=10)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    start_date: date
    end_date: date
    status: Literal["not_started", "in_progress", "completed", "blocked"] = "not_started"
    target_components: int = Field(default=0, ge=0)


class PhaseCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    phase_number: int = Field(ge=0, le=10)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    start_date: date
    end_date: date
    status: Literal["not_started", "in_progress", "completed", "blocked"] = "not_started"
    target_components: int = Field(default=0, ge=0)


class PhaseUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal["not_started", "in_progress", "completed", "blocked"]] = None
    target_components: Optional[int] = Field(default=None, ge=0)


class PhaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    phase_number: int
    name: str
    description: Optional[str] = None
    start_date: date
    end_date: date
    status: Literal["not_started", "in_progress", "completed", "blocked"]
    target_components: int
    migrated_components: int
    progress_percentage: float
    created_at: datetime
    updated_at: datetime


# Component schemas
class ComponentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    component_type: Literal["atom", "molecule", "organism", "page"]
    phase_id: str
    angular_path: Optional[str] = Field(default=None, max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    status: Literal["pending", "in_progress", "migrated", "testing", "deployed"] = "pending"
    test_coverage: float = Field(default=0, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    component_type: Literal["atom", "molecule", "organism", "page"]
    phase_id: str
    angular_path: Optional[str] = Field(default=None, max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    status: Literal["pending", "in_progress", "migrated", "testing", "deployed"] = "pending"
    test_coverage: float = Field(default=0, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    component_type: Optional[Literal["atom", "molecule", "organism", "page"]] = None
    phase_id: Optional[str] = None
    angular_path: Optional[str] = Field(default=None, max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    status: Optional[Literal["pending", "in_progress", "migrated", "testing", "deployed"]] = None
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    component_type: Literal["atom", "molecule", "organism", "page"]
    phase_id: str
    phase_name: str
    angular_path: Optional[str] = None
    react_path: Optional[str] = None
    status: Literal["pending", "in_progress", "migrated", "testing", "deployed"]
    test_coverage: float
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Defect schemas
class DefectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    component_id: Optional[str] = None
    severity: Literal["p0", "p1", "p2", "p3"]
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    assignee: Optional[str] = Field(default=None, max_length=100)
    root_cause: Optional[str] = Field(default=None, max_length=2000)
    resolution: Optional[str] = Field(default=None, max_length=2000)


class DefectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    component_id: Optional[str] = None
    severity: Literal["p0", "p1", "p2", "p3"]
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    assignee: Optional[str] = Field(default=None, max_length=100)
    root_cause: Optional[str] = Field(default=None, max_length=2000)
    resolution: Optional[str] = Field(default=None, max_length=2000)


class DefectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    component_id: Optional[str] = None
    severity: Optional[Literal["p0", "p1", "p2", "p3"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    root_cause: Optional[str] = Field(default=None, max_length=2000)
    resolution: Optional[str] = Field(default=None, max_length=2000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: Optional[str] = None
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    severity: Literal["p0", "p1", "p2", "p3"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    assignee: Optional[str] = None
    root_cause: Optional[str] = None
    resolution: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DefectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard schemas
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_phases: int
    completed_phases: int
    total_components: int
    migrated_components: int
    overall_progress: float
    average_test_coverage: float
    open_defects: int
    p0_defects: int
    p1_defects: int