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


# Application Schemas
class ApplicationBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    app_type: Literal["customer_portal", "admin_dashboard", "internal_tool", "mobile_web"]
    angular_version: Optional[str] = Field(default=None, max_length=20)
    total_components: int = Field(default=0, ge=0)
    target_completion_date: Optional[date] = None
    tech_lead: Optional[str] = Field(default=None, max_length=100)


class ApplicationCreate(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    app_type: Literal["customer_portal", "admin_dashboard", "internal_tool", "mobile_web"]
    angular_version: Optional[str] = Field(default=None, max_length=20)
    total_components: int = Field(default=0, ge=0)
    target_completion_date: Optional[date] = None
    tech_lead: Optional[str] = Field(default=None, max_length=100)


class ApplicationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    app_type: Optional[Literal["customer_portal", "admin_dashboard", "internal_tool", "mobile_web"]] = None
    status: Optional[Literal["not_started", "in_progress", "testing", "completed", "on_hold"]] = None
    angular_version: Optional[str] = Field(default=None, max_length=20)
    total_components: Optional[int] = Field(default=None, ge=0)
    progress_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    target_completion_date: Optional[date] = None
    tech_lead: Optional[str] = Field(default=None, max_length=100)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    app_type: Literal["customer_portal", "admin_dashboard", "internal_tool", "mobile_web"]
    status: Literal["not_started", "in_progress", "testing", "completed", "on_hold"]
    angular_version: Optional[str] = None
    total_components: int
    migrated_components: int
    progress_percentage: int
    target_completion_date: Optional[date] = None
    tech_lead: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Component Schemas
class ComponentBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    application_id: str
    angular_path: Optional[str] = Field(default=None, max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    complexity: Literal["low", "medium", "high"]
    phase: int = Field(default=1, ge=0, le=4)
    estimated_hours: Optional[int] = Field(default=None, ge=0)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class ComponentCreate(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    application_id: str
    angular_path: Optional[str] = Field(default=None, max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    complexity: Literal["low", "medium", "high"]
    phase: int = Field(default=1, ge=0, le=4)
    estimated_hours: Optional[int] = Field(default=None, ge=0)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: Optional[str] = Field(default=None, max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    complexity: Optional[Literal["low", "medium", "high"]] = None
    status: Optional[Literal["pending", "in_progress", "code_review", "testing", "completed"]] = None
    phase: Optional[int] = Field(default=None, ge=0, le=4)
    estimated_hours: Optional[int] = Field(default=None, ge=0)
    actual_hours: Optional[int] = Field(default=None, ge=0)
    test_coverage: Optional[int] = Field(default=None, ge=0, le=100)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    application_id: str
    application_name: Optional[str] = None
    angular_path: Optional[str] = None
    react_path: Optional[str] = None
    complexity: Literal["low", "medium", "high"]
    status: Literal["pending", "in_progress", "code_review", "testing", "completed"]
    phase: int
    estimated_hours: Optional[int] = None
    actual_hours: Optional[int] = None
    test_coverage: Optional[int] = None
    assigned_to: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Defect Schemas
class DefectCreate(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    application_id: str
    component_id: Optional[str] = None
    severity: Literal["P0", "P1", "P2", "P3"]
    reported_by: Optional[str] = Field(default=None, max_length=100)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class DefectUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    component_id: Optional[str] = None
    severity: Optional[Literal["P0", "P1", "P2", "P3"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=1000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: Optional[str] = None
    application_id: str
    application_name: Optional[str] = None
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    severity: Literal["P0", "P1", "P2", "P3"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    reported_by: Optional[str] = None
    assigned_to: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DefectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class StatusCount(BaseModel):
    status: str
    count: int


class SeverityCount(BaseModel):
    severity: str
    count: int


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    completed_applications: int
    total_components: int
    migrated_components: int
    overall_progress_percentage: int
    open_defects: int
    p0_defects: int
    p1_defects: int
    avg_test_coverage: int
    applications_by_status: List[StatusCount]
    defects_by_severity: List[SeverityCount]