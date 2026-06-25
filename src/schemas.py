"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Job Schemas
class JobBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    job_type: Literal["ETL", "AGGREGATION", "ANALYTICS"]
    schedule_cron: str = Field(..., max_length=100)
    timeout_minutes: int = Field(default=60, ge=1, le=1440)
    max_retries: int = Field(default=3, ge=0, le=10)
    parallelism: int = Field(default=4, ge=1, le=32)
    memory_limit_gb: int = Field(default=16, ge=1, le=256)
    configuration: Optional[dict[str, Any]] = None
    status: Literal["active", "inactive", "archived"] = "active"


class JobCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    job_type: Literal["ETL", "AGGREGATION", "ANALYTICS"]
    schedule_cron: str = Field(..., max_length=100)
    timeout_minutes: int = Field(default=60, ge=1, le=1440)
    max_retries: int = Field(default=3, ge=0, le=10)
    parallelism: int = Field(default=4, ge=1, le=32)
    memory_limit_gb: int = Field(default=16, ge=1, le=256)
    configuration: Optional[dict[str, Any]] = None
    status: Literal["active", "inactive", "archived"] = "active"


class JobUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    schedule_cron: Optional[str] = Field(default=None, max_length=100)
    timeout_minutes: Optional[int] = Field(default=None, ge=1, le=1440)
    max_retries: Optional[int] = Field(default=None, ge=0, le=10)
    parallelism: Optional[int] = Field(default=None, ge=1, le=32)
    memory_limit_gb: Optional[int] = Field(default=None, ge=1, le=256)
    configuration: Optional[dict[str, Any]] = None
    status: Optional[Literal["active", "inactive", "archived"]] = None


class JobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    job_type: Literal["ETL", "AGGREGATION", "ANALYTICS"]
    schedule_cron: str
    timeout_minutes: int
    max_retries: int
    parallelism: int
    memory_limit_gb: int
    configuration: Optional[dict[str, Any]] = None
    status: Literal["active", "inactive", "archived"]
    last_run_at: Optional[datetime] = None
    next_run_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class JobListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[JobResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Execution Schemas
class ExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    job_id: str
    job_name: str
    execution_number: str
    status: Literal["pending", "running", "completed", "failed", "cancelled"]
    trigger_type: Literal["scheduled", "manual"]
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_seconds: Optional[int] = None
    records_processed: Optional[int] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ExecutionDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    job_id: str
    job_name: str
    execution_number: str
    status: Literal["pending", "running", "completed", "failed", "cancelled"]
    trigger_type: Literal["scheduled", "manual"]
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_seconds: Optional[int] = None
    records_processed: Optional[int] = None
    error_message: Optional[str] = None
    runtime_parameters: Optional[dict[str, Any]] = None
    peak_memory_gb: Optional[float] = None
    avg_cpu_percent: Optional[float] = None
    throughput_records_per_sec: Optional[float] = None
    worker_count: Optional[int] = None
    logs: Optional[List[str]] = None
    created_at: datetime
    updated_at: datetime


class ExecutionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ExecutionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class TriggerJobRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    parameters: Optional[dict[str, Any]] = None


# Metric Schemas
class MetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    execution_id: str
    job_id: str
    job_name: str
    metric_type: Literal["throughput", "latency", "memory", "cpu"]
    value: float
    unit: str
    baseline_value: Optional[float] = None
    variance_percent: Optional[float] = None
    recorded_at: datetime
    created_at: datetime


class MetricListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MetricResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class MetricsSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_jobs: int
    active_jobs: int
    total_executions: int
    successful_executions: int
    failed_executions: int
    success_rate_percent: float
    avg_throughput_parity_percent: float
    avg_latency_variance_percent: float
    avg_memory_overhead_percent: float
    period: Literal["day", "week", "month"]


# Health Response
class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    timestamp: datetime