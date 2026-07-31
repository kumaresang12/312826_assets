"""Pydantic schemas for request/response validation."""
from datetime import date, datetime
from typing import Any, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Phase Schemas
class PhaseBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    phase_number: int = Field(ge=0, le=10)
    name: str = Field(max_length=100)
    description: str = Field(max_length=1000)
    target_components: int = Field(ge=1)
    target_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    start_date: date
    end_date: date


class PhaseCreate(PhaseBase):
    pass


class PhaseUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    target_components: Optional[int] = Field(default=None, ge=1)
    target_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    status: Optional[Literal["not_started", "in_progress", "completed"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class PhaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    phase_number: int
    name: str
    description: str
    target_components: int
    completed_components: int
    target_coverage: Optional[float] = None
    status: Literal["not_started", "in_progress", "completed"]
    start_date: date
    end_date: date
    created_at: datetime
    updated_at: datetime


# Component Schemas
class ComponentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    angular_path: str = Field(max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    phase_id: str
    complexity: Literal["low", "medium", "high"]
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentCreate(ComponentBase):
    pass


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    react_path: Optional[str] = Field(default=None, max_length=255)
    phase_id: Optional[str] = None
    complexity: Optional[Literal["low", "medium", "high"]] = None
    status: Optional[Literal["pending", "in_progress", "testing", "completed"]] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    angular_path: str
    react_path: Optional[str] = None
    phase_id: str
    phase_name: str
    complexity: Literal["low", "medium", "high"]
    status: Literal["pending", "in_progress", "testing", "completed"]
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    test_coverage: Optional[float] = None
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


# Defect Schemas
class DefectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=200)
    description: str = Field(max_length=5000)
    component_id: Optional[str] = None
    severity: Literal["p0", "p1", "p2", "p3"]
    reported_by: Optional[str] = Field(default=None, max_length=100)


class DefectCreate(DefectBase):
    pass


class DefectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    component_id: Optional[str] = None
    severity: Optional[Literal["p0", "p1", "p2", "p3"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: str
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    severity: Literal["p0", "p1", "p2", "p3"]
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


# Dashboard Stats Schema
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    completed_components: int
    in_progress_components: int
    pending_components: int
    overall_progress_percent: float
    open_defects: int
    p0_defects: int
    average_test_coverage: float
    current_phase_number: Optional[int] = None
    current_phase_name: Optional[str] = None