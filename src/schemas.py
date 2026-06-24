"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel, ConfigDict, Field
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Service Schemas
class ServiceBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    java_repository_url: str = Field(..., max_length=255)
    python_repository_url: Optional[str] = Field(default=None, max_length=255)
    team: str = Field(..., max_length=100)
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    java_lines_of_code: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ServiceCreate(ServiceBase):
    pass


class ServiceUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    java_repository_url: Optional[str] = Field(default=None, max_length=255)
    python_repository_url: Optional[str] = Field(default=None, max_length=255)
    team: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["pending", "in_progress", "converted", "testing", "approved", "deployed"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    java_lines_of_code: Optional[int] = Field(default=None, ge=0)
    python_lines_of_code: Optional[int] = Field(default=None, ge=0)
    conversion_progress: Optional[int] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ServiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: Optional[str] = None
    java_repository_url: str
    python_repository_url: Optional[str] = None
    team: str
    status: Literal["pending", "in_progress", "converted", "testing", "approved", "deployed"]
    priority: Literal["low", "medium", "high", "critical"]
    java_lines_of_code: Optional[int] = None
    python_lines_of_code: Optional[int] = None
    conversion_progress: Optional[int] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ServiceListResponse(BaseModel):
    items: List[ServiceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Benchmark Schemas
class BenchmarkBase(BaseModel):
    service_id: str
    test_type: Literal["load", "stress", "latency", "throughput"]
    java_latency_ms: float = Field(..., ge=0)
    python_latency_ms: Optional[float] = Field(default=None, ge=0)
    java_throughput_rps: float = Field(..., ge=0)
    python_throughput_rps: Optional[float] = Field(default=None, ge=0)
    java_memory_mb: Optional[float] = Field(default=None, ge=0)
    python_memory_mb: Optional[float] = Field(default=None, ge=0)
    result: Literal["pass", "fail", "pending"] = "pending"
    notes: Optional[str] = Field(default=None, max_length=2000)


class BenchmarkCreate(BenchmarkBase):
    pass


class BenchmarkUpdate(BaseModel):
    test_type: Optional[Literal["load", "stress", "latency", "throughput"]] = None
    java_latency_ms: Optional[float] = Field(default=None, ge=0)
    python_latency_ms: Optional[float] = Field(default=None, ge=0)
    java_throughput_rps: Optional[float] = Field(default=None, ge=0)
    python_throughput_rps: Optional[float] = Field(default=None, ge=0)
    java_memory_mb: Optional[float] = Field(default=None, ge=0)
    python_memory_mb: Optional[float] = Field(default=None, ge=0)
    result: Optional[Literal["pass", "fail", "pending"]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class BenchmarkResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    service_id: str
    service_name: Optional[str] = None
    test_type: Literal["load", "stress", "latency", "throughput"]
    java_latency_ms: float
    python_latency_ms: Optional[float] = None
    java_throughput_rps: float
    python_throughput_rps: Optional[float] = None
    java_memory_mb: Optional[float] = None
    python_memory_mb: Optional[float] = None
    result: Literal["pass", "fail", "pending"]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class BenchmarkListResponse(BaseModel):
    items: List[BenchmarkResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Cutover Schemas
class CutoverBase(BaseModel):
    service_id: str
    scheduled_date: datetime
    requested_by: str = Field(..., max_length=100)
    justification: Optional[str] = Field(default=None, max_length=2000)
    rollback_plan: Optional[str] = Field(default=None, max_length=2000)


class CutoverCreate(CutoverBase):
    pass


class CutoverUpdate(BaseModel):
    scheduled_date: Optional[datetime] = None
    approval_status: Optional[Literal["pending", "approved", "rejected"]] = None
    approved_by: Optional[str] = Field(default=None, max_length=100)
    justification: Optional[str] = Field(default=None, max_length=2000)
    rollback_plan: Optional[str] = Field(default=None, max_length=2000)
    rejection_reason: Optional[str] = Field(default=None, max_length=500)


class CutoverResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    service_id: str
    service_name: Optional[str] = None
    scheduled_date: datetime
    requested_by: str
    approval_status: Literal["pending", "approved", "rejected"]
    approved_by: Optional[str] = None
    justification: Optional[str] = None
    rollback_plan: Optional[str] = None
    rejection_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class CutoverListResponse(BaseModel):
    items: List[CutoverResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class ServicesByStatus(BaseModel):
    pending: int = 0
    in_progress: int = 0
    converted: int = 0
    testing: int = 0
    approved: int = 0
    deployed: int = 0


class DashboardStats(BaseModel):
    total_services: int
    services_by_status: ServicesByStatus
    total_benchmarks: int
    benchmarks_passed: int
    benchmarks_failed: int
    pending_cutovers: int
    approved_cutovers: int
    recent_services: List[ServiceResponse]