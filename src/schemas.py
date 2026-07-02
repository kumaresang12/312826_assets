from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date

# Error response schemas
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Project schemas
class ProjectBase(BaseModel):
    name: str = Field(max_length=200)
    description: str = Field(max_length=2000)
    php_framework: Literal["laravel", "symfony", "codeigniter", "zend", "other"]
    target_version: str = Field(max_length=50)

class ProjectCreateRequest(ProjectBase):
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["planning", "active", "testing", "completed", "on-hold"]] = None
    progress_percentage: Optional[int] = Field(None, ge=0, le=100)
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class ProjectResponse(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["planning", "active", "testing", "completed", "on-hold"]
    progress_percentage: int = Field(ge=0, le=100)
    component_count: int = Field(ge=0)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime

# Component schemas
class ComponentBase(BaseModel):
    name: str = Field(max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    php_path: str = Field(max_length=500)
    jakarta_path: str = Field(max_length=500)
    component_type: Literal["controller", "service", "model", "repository", "utility", "middleware"]

class ComponentCreateRequest(ComponentBase):
    project_id: str
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    estimated_hours: Optional[int] = Field(None, ge=0)

class ComponentUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    jakarta_path: Optional[str] = Field(None, max_length=500)
    status: Optional[Literal["pending", "in-progress", "testing", "completed", "blocked"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    estimated_hours: Optional[int] = Field(None, ge=0)
    actual_hours: Optional[int] = Field(None, ge=0)
    notes: Optional[str] = Field(None, max_length=2000)

class ComponentResponse(ComponentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    project_name: str
    status: Literal["pending", "in-progress", "testing", "completed", "blocked"]
    priority: Literal["low", "medium", "high", "critical"]
    estimated_hours: Optional[int] = Field(None, ge=0)
    actual_hours: Optional[int] = Field(None, ge=0)
    test_coverage: Optional[float] = Field(None, ge=0, le=100)
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Test Suite schemas
class TestSuiteBase(BaseModel):
    name: str = Field(max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    type: Literal["unit", "integration", "e2e", "performance", "security"]

class TestSuiteCreateRequest(TestSuiteBase):
    component_id: str
    test_framework: Optional[str] = Field(None, max_length=100)
    test_command: Optional[str] = Field(None, max_length=500)

class TestSuiteUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    status: Optional[Literal["draft", "active", "disabled", "deprecated"]] = None
    test_framework: Optional[str] = Field(None, max_length=100)
    test_command: Optional[str] = Field(None, max_length=500)
    expected_coverage: Optional[float] = Field(None, ge=0, le=100)

class TestSuiteResponse(TestSuiteBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: str
    status: Literal["draft", "active", "disabled", "deprecated"]
    test_framework: Optional[str] = None
    test_command: Optional[str] = None
    expected_coverage: Optional[float] = Field(None, ge=0, le=100)
    last_coverage: Optional[float] = Field(None, ge=0, le=100)
    last_run_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime