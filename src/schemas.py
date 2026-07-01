"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Service Schemas
class ServiceBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    target_latency_ms: int = Field(..., ge=1, le=10000)
    repository_url: Optional[str] = Field(default=None, max_length=255)
    owner: Optional[str] = Field(default=None, max_length=100)


class ServiceCreate(ServiceBase):
    pass


class ServiceUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    target_latency_ms: Optional[int] = Field(default=None, ge=1, le=10000)
    status: Optional[Literal["pending", "in_progress", "testing", "deployed", "rolled_back"]] = None
    repository_url: Optional[str] = Field(default=None, max_length=255)
    owner: Optional[str] = Field(default=None, max_length=100)


class ServiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    target_latency_ms: int
    status: Literal["pending", "in_progress", "testing", "deployed", "rolled_back"]
    repository_url: Optional[str] = None
    owner: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ServiceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ServiceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Benchmark Schemas
class BenchmarkCreate(BaseModel):
    service_id: str
    p99_latency_ms: float = Field(..., ge=0)
    p95_latency_ms: float = Field(..., ge=0)
    p50_latency_ms: float = Field(..., ge=0)
    requests_per_second: int = Field(..., ge=0)
    error_rate: float = Field(..., ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=500)


class BenchmarkResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    service_id: str
    service_name: str
    p99_latency_ms: float
    p95_latency_ms: float
    p50_latency_ms: float
    requests_per_second: int
    error_rate: float
    passed: bool
    notes: Optional[str] = None
    created_at: datetime


class BenchmarkListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[BenchmarkResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Task Schemas
class TaskCreate(BaseModel):
    service_id: str
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    priority: Literal["low", "medium", "high", "critical"]
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["todo", "in_progress", "review", "done"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    service_id: str
    service_name: str
    title: str
    description: Optional[str] = None
    status: Literal["todo", "in_progress", "review", "done"]
    priority: Literal["low", "medium", "high", "critical"]
    assignee: Optional[str] = None
    due_date: Optional[date] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats Schema
class ServicesByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    testing: int = 0
    deployed: int = 0
    rolled_back: int = 0


class TasksByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    todo: int = 0
    in_progress: int = 0
    review: int = 0
    done: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_services: int
    services_by_status: ServicesByStatus
    total_tasks: int
    tasks_by_status: TasksByStatus
    overdue_tasks: int
    recent_benchmarks_passed: int
    recent_benchmarks_failed: int
    avg_p99_latency_ms: Optional[float] = None