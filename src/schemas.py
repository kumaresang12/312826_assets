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


# Project Schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    java_version: str = Field(..., max_length=20)
    target_python_version: Literal["3.6", "3.7", "3.8"]
    estimated_lines_of_code: int = Field(..., ge=1, le=100000)
    repository_url: Optional[str] = Field(default=None, max_length=500)
    target_completion_date: Optional[date] = None


class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    java_version: str = Field(..., max_length=20)
    target_python_version: Literal["3.6", "3.7", "3.8"]
    estimated_lines_of_code: int = Field(..., ge=1, le=100000)
    repository_url: Optional[str] = Field(default=None, max_length=500)
    target_completion_date: Optional[date] = None


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["planning", "in_progress", "completed", "on_hold"]] = None
    repository_url: Optional[str] = Field(default=None, max_length=500)
    target_completion_date: Optional[date] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    java_version: str
    target_python_version: str
    estimated_lines_of_code: int
    repository_url: Optional[str] = None
    status: Literal["planning", "in_progress", "completed", "on_hold"]
    target_completion_date: Optional[date] = None
    completion_percentage: int = Field(ge=0, le=100)
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    total: int
    page: int
    page_size: int


# Wave Schemas
class WaveCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    wave_type: Literal["foundation", "core_layer", "business_logic", "integrations", "hardening"]
    sequence_order: int = Field(..., ge=1, le=10)
    description: Optional[str] = Field(default=None, max_length=1000)
    planned_start_date: Optional[date] = None
    planned_end_date: Optional[date] = None


class WaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = None
    planned_start_date: Optional[date] = None
    planned_end_date: Optional[date] = None
    actual_start_date: Optional[date] = None
    actual_end_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    name: str
    wave_type: Literal["foundation", "core_layer", "business_logic", "integrations", "hardening"]
    sequence_order: int
    description: Optional[str] = None
    status: Literal["pending", "in_progress", "completed", "blocked"]
    planned_start_date: Optional[date] = None
    planned_end_date: Optional[date] = None
    actual_start_date: Optional[date] = None
    actual_end_date: Optional[date] = None
    notes: Optional[str] = None
    validation_passed: bool
    created_at: datetime
    updated_at: datetime


class WaveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WaveResponse]
    total: int


# Validation Schemas
class ValidationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    validation_type: Literal["test_coverage", "type_hints", "pylint_score", "performance"]
    score: float = Field(..., ge=0, le=100)
    target_score: Optional[float] = Field(default=None, ge=0, le=100)
    details: Optional[str] = Field(default=None, max_length=2000)


class ValidationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_id: str
    validation_type: Literal["test_coverage", "type_hints", "pylint_score", "performance"]
    score: float
    target_score: float
    passed: bool
    details: Optional[str] = None
    created_at: datetime


class ValidationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ValidationResponse]
    total: int


# Dashboard Stats
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_projects: int
    projects_in_progress: int
    projects_completed: int
    total_waves: int
    waves_completed: int
    average_completion_percentage: float
    validations_passed: int
    validations_failed: int