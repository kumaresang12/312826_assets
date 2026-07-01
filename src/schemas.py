"""Pydantic schemas for request/response validation."""
from datetime import datetime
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
    name: str = Field(..., min_length=1, max_length=200)
    description: str = Field(..., max_length=2000)
    cpp_source_path: Optional[str] = Field(default=None, max_length=500)
    laravel_target_path: Optional[str] = Field(default=None, max_length=500)
    status: Literal["planning", "in_progress", "testing", "completed"] = "planning"


class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=200)
    description: str = Field(..., max_length=2000)
    cpp_source_path: Optional[str] = Field(default=None, max_length=500)
    laravel_target_path: Optional[str] = Field(default=None, max_length=500)
    status: Literal["planning", "in_progress", "testing", "completed"] = "planning"


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    cpp_source_path: Optional[str] = Field(default=None, max_length=500)
    laravel_target_path: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["planning", "in_progress", "testing", "completed"]] = None
    progress_percentage: Optional[int] = Field(default=None, ge=0, le=100)


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    cpp_source_path: Optional[str] = None
    laravel_target_path: Optional[str] = None
    status: Literal["planning", "in_progress", "testing", "completed"]
    progress_percentage: int
    entity_count: int = 0
    test_pass_rate: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Entity Schemas
class EntityBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    cpp_class_name: str = Field(..., max_length=150)
    laravel_model_name: str = Field(..., max_length=150)
    table_name: str = Field(..., max_length=150)
    cpp_code_snippet: Optional[str] = Field(default=None, max_length=10000)
    laravel_code_snippet: Optional[str] = Field(default=None, max_length=10000)
    migration_status: Literal["pending", "in_progress", "migrated", "verified"] = "pending"
    notes: Optional[str] = Field(default=None, max_length=2000)


class EntityCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    cpp_class_name: str = Field(..., max_length=150)
    laravel_model_name: str = Field(..., max_length=150)
    table_name: str = Field(..., max_length=150)
    cpp_code_snippet: Optional[str] = Field(default=None, max_length=10000)
    laravel_code_snippet: Optional[str] = Field(default=None, max_length=10000)
    migration_status: Literal["pending", "in_progress", "migrated", "verified"] = "pending"
    notes: Optional[str] = Field(default=None, max_length=2000)


class EntityUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    cpp_class_name: Optional[str] = Field(default=None, max_length=150)
    laravel_model_name: Optional[str] = Field(default=None, max_length=150)
    table_name: Optional[str] = Field(default=None, max_length=150)
    cpp_code_snippet: Optional[str] = Field(default=None, max_length=10000)
    laravel_code_snippet: Optional[str] = Field(default=None, max_length=10000)
    migration_status: Optional[Literal["pending", "in_progress", "migrated", "verified"]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class EntityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    project_name: str
    cpp_class_name: str
    laravel_model_name: str
    table_name: str
    cpp_code_snippet: Optional[str] = None
    laravel_code_snippet: Optional[str] = None
    migration_status: Literal["pending", "in_progress", "migrated", "verified"]
    notes: Optional[str] = None
    test_count: int = 0
    created_at: datetime
    updated_at: datetime


class EntityListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EntityResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Test Comparison Schemas
class TestComparisonBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    test_name: str = Field(..., max_length=200)
    test_description: Optional[str] = Field(default=None, max_length=1000)
    cpp_output: str = Field(..., max_length=50000)
    laravel_output: str = Field(..., max_length=50000)
    test_result: Literal["passed", "failed", "pending"] = "pending"
    difference_details: Optional[str] = Field(default=None, max_length=10000)


class TestComparisonCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    entity_id: str
    test_name: str = Field(..., max_length=200)
    test_description: Optional[str] = Field(default=None, max_length=1000)
    cpp_output: str = Field(..., max_length=50000)
    laravel_output: str = Field(..., max_length=50000)
    test_result: Literal["passed", "failed", "pending"] = "pending"
    difference_details: Optional[str] = Field(default=None, max_length=10000)


class TestComparisonUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    test_name: Optional[str] = Field(default=None, max_length=200)
    test_description: Optional[str] = Field(default=None, max_length=1000)
    cpp_output: Optional[str] = Field(default=None, max_length=50000)
    laravel_output: Optional[str] = Field(default=None, max_length=50000)
    test_result: Optional[Literal["passed", "failed", "pending"]] = None
    difference_details: Optional[str] = Field(default=None, max_length=10000)


class TestComparisonResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_id: str
    entity_name: str
    project_id: str
    test_name: str
    test_description: Optional[str] = None
    cpp_output: str
    laravel_output: str
    test_result: Literal["passed", "failed", "pending"]
    difference_details: Optional[str] = None
    executed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TestComparisonListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestComparisonResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_projects: int = 0
    projects_in_progress: int = 0
    projects_completed: int = 0
    total_entities: int = 0
    entities_verified: int = 0
    total_tests: int = 0
    tests_passed: int = 0
    tests_failed: int = 0
    overall_pass_rate: Optional[float] = None


# Health Check
class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str = "healthy"