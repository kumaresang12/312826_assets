"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Component Schemas
class ComponentBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    original_path: str = Field(..., max_length=500)
    target_path: Optional[str] = Field(default=None, max_length=500)
    priority: Literal["low", "medium", "high", "critical"]
    status: Literal["pending", "in_progress", "migrated", "tested", "deployed"] = "pending"
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentCreateRequest(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    original_path: str = Field(..., max_length=500)
    target_path: Optional[str] = Field(default=None, max_length=500)
    priority: Literal["low", "medium", "high", "critical"]
    status: Optional[Literal["pending", "in_progress", "migrated", "tested", "deployed"]] = "pending"
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    original_path: Optional[str] = Field(default=None, max_length=500)
    target_path: Optional[str] = Field(default=None, max_length=500)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["pending", "in_progress", "migrated", "tested", "deployed"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    original_path: str
    target_path: Optional[str] = None
    priority: Literal["low", "medium", "high", "critical"]
    status: Literal["pending", "in_progress", "migrated", "tested", "deployed"]
    assignee: Optional[str] = None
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


# TestSuite Schemas
class TestSuiteCreateRequest(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    component_id: str
    test_type: Literal["unit", "integration", "e2e"]
    framework: Optional[Literal["jasmine_karma", "cypress", "jest"]] = "jasmine_karma"
    status: Optional[Literal["not_started", "writing", "passing", "failing"]] = "not_started"
    test_count: Optional[int] = Field(default=0, ge=0)
    passing_count: Optional[int] = Field(default=0, ge=0)
    file_path: Optional[str] = Field(default=None, max_length=500)


class TestSuiteUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    component_id: Optional[str] = None
    test_type: Optional[Literal["unit", "integration", "e2e"]] = None
    framework: Optional[Literal["jasmine_karma", "cypress", "jest"]] = None
    status: Optional[Literal["not_started", "writing", "passing", "failing"]] = None
    test_count: Optional[int] = Field(default=None, ge=0)
    passing_count: Optional[int] = Field(default=None, ge=0)
    file_path: Optional[str] = Field(default=None, max_length=500)


class TestSuiteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    component_id: str
    component_name: Optional[str] = None
    test_type: Literal["unit", "integration", "e2e"]
    framework: Literal["jasmine_karma", "cypress", "jest"]
    status: Literal["not_started", "writing", "passing", "failing"]
    test_count: int
    passing_count: int
    file_path: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TestSuiteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestSuiteResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Incident Schemas
class IncidentCreateRequest(BaseModel):
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    component_id: Optional[str] = None
    severity: Literal["low", "medium", "high", "critical"]
    status: Optional[Literal["open", "investigating", "resolved", "closed"]] = "open"
    reporter: Optional[str] = Field(default=None, max_length=100)
    assignee: Optional[str] = Field(default=None, max_length=100)
    resolution: Optional[str] = Field(default=None, max_length=2000)


class IncidentUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    component_id: Optional[str] = None
    severity: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["open", "investigating", "resolved", "closed"]] = None
    reporter: Optional[str] = Field(default=None, max_length=100)
    assignee: Optional[str] = Field(default=None, max_length=100)
    resolution: Optional[str] = Field(default=None, max_length=2000)


class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_number: str
    title: str
    description: Optional[str] = None
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["open", "investigating", "resolved", "closed"]
    reporter: Optional[str] = None
    assignee: Optional[str] = None
    resolution: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class IncidentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[IncidentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class ComponentsByStatus(BaseModel):
    pending: int = 0
    in_progress: int = 0
    migrated: int = 0
    tested: int = 0
    deployed: int = 0


class TestSuitesByStatus(BaseModel):
    not_started: int = 0
    writing: int = 0
    passing: int = 0
    failing: int = 0


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_by_status: ComponentsByStatus
    total_test_suites: int
    test_suites_by_status: TestSuitesByStatus
    total_incidents: int
    open_incidents: int
    critical_incidents: int