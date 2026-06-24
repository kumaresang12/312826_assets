"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int = Field(..., example=422)
    error_type: str = Field(..., example="validation_error")
    message: str = Field(..., example="Invalid input")
    details: Optional[dict[str, Any]] = None


# Module Schemas
class ModuleBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=500)
    source_language: Literal["java"]
    target_language: Literal["python"]
    source_path: Optional[str] = Field(default=None, max_length=500)
    target_path: Optional[str] = Field(default=None, max_length=500)
    has_ai_features: bool = Field(default=False)
    ai_capabilities: Optional[str] = Field(default=None, max_length=1000)
    priority: Literal["low", "medium", "high", "critical"] = Field(default="medium")


class ModuleCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=500)
    source_language: Literal["java"]
    target_language: Literal["python"]
    source_path: Optional[str] = Field(default=None, max_length=500)
    target_path: Optional[str] = Field(default=None, max_length=500)
    has_ai_features: bool = Field(default=False)
    ai_capabilities: Optional[str] = Field(default=None, max_length=1000)
    priority: Literal["low", "medium", "high", "critical"] = Field(default="medium")


class ModuleUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=500)
    source_path: Optional[str] = Field(default=None, max_length=500)
    target_path: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["pending", "in_progress", "completed", "validated"]] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    has_ai_features: Optional[bool] = None
    ai_capabilities: Optional[str] = Field(default=None, max_length=1000)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    source_language: Literal["java"]
    target_language: Literal["python"]
    source_path: Optional[str] = None
    target_path: Optional[str] = None
    status: Literal["pending", "in_progress", "completed", "validated"]
    progress_percent: int
    has_ai_features: bool
    ai_capabilities: Optional[str] = None
    priority: Literal["low", "medium", "high", "critical"]
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModuleResponse]
    total: int
    page: int
    page_size: int


# Validation Schemas
class ValidationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    module_id: str
    test_input: str = Field(..., max_length=5000)
    notes: Optional[str] = Field(default=None, max_length=500)


class ValidationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    module_id: str
    module_name: Optional[str] = None
    test_input: str
    java_output: Optional[str] = None
    python_output: Optional[str] = None
    status: Literal["running", "passed", "failed", "error"]
    execution_time_ms: Optional[int] = None
    difference_summary: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ValidationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ValidationResponse]
    total: int
    page: int
    page_size: int


# Benchmark Schemas
class BenchmarkCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    module_id: str
    metric_type: Literal["latency", "throughput", "memory", "cpu"]
    java_value: float = Field(..., ge=0)
    python_value: float = Field(..., ge=0)
    unit: str = Field(..., max_length=50)
    test_iterations: int = Field(default=1000, ge=1)
    notes: Optional[str] = Field(default=None, max_length=500)


class BenchmarkResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    module_id: str
    module_name: Optional[str] = None
    metric_type: Literal["latency", "throughput", "memory", "cpu"]
    java_value: float
    python_value: float
    unit: str
    improvement_percent: Optional[float] = None
    test_iterations: int
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class BenchmarkListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[BenchmarkResponse]
    total: int
    page: int
    page_size: int


# Dashboard Stats Schema
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int
    modules_pending: int
    modules_in_progress: int
    modules_completed: int
    modules_validated: int
    ai_enabled_modules: int
    total_validations: int
    validations_passed: int
    validations_failed: int
    average_progress_percent: float