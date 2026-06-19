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


# ValidationRun Schemas
class ValidationRunBase(BaseModel):
    name: str = Field(..., max_length=255)
    validation_type: Literal["data_reconciliation", "feature_parity", "load_test", "integration"]
    description: Optional[str] = Field(default=None, max_length=2000)
    target_components: Optional[List[str]] = None
    expected_record_count: Optional[int] = Field(default=None, ge=0)


class ValidationRunCreate(ValidationRunBase):
    pass


class ValidationRunUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    target_components: Optional[List[str]] = None
    expected_record_count: Optional[int] = Field(default=None, ge=0)


class ValidationRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    run_number: str
    name: str
    validation_type: Literal["data_reconciliation", "feature_parity", "load_test", "integration"]
    status: Literal["pending", "running", "passed", "failed", "cancelled"]
    description: Optional[str] = None
    target_components: Optional[List[str]] = None
    expected_record_count: Optional[int] = None
    actual_record_count: Optional[int] = None
    discrepancy_count: Optional[int] = None
    pass_rate_percent: Optional[float] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ValidationRunListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ValidationRunResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# PerformanceTest Schemas
class PerformanceTestBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    concurrent_users: int = Field(..., ge=1, le=10000)
    duration_seconds: int = Field(..., ge=10, le=3600)
    target_latency_ms: int = Field(default=210, ge=1)
    target_throughput_rps: int = Field(default=650, ge=1)


class PerformanceTestCreate(PerformanceTestBase):
    pass


class PerformanceTestUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    concurrent_users: Optional[int] = Field(default=None, ge=1, le=10000)
    duration_seconds: Optional[int] = Field(default=None, ge=10, le=3600)
    target_latency_ms: Optional[int] = Field(default=None, ge=1)
    target_throughput_rps: Optional[int] = Field(default=None, ge=1)


class PerformanceTestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    test_number: str
    name: str
    description: Optional[str] = None
    status: Literal["pending", "running", "completed", "failed"]
    concurrent_users: int
    duration_seconds: int
    target_latency_ms: int
    target_throughput_rps: int
    p50_latency_ms: Optional[float] = None
    p95_latency_ms: Optional[float] = None
    p99_latency_ms: Optional[float] = None
    throughput_rps: Optional[float] = None
    error_rate_percent: Optional[float] = None
    total_requests: Optional[int] = None
    failed_requests: Optional[int] = None
    latency_target_met: Optional[bool] = None
    throughput_target_met: Optional[bool] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class PerformanceTestListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PerformanceTestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# CutoverEvent Schemas
class CutoverEventBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    scheduled_at: datetime
    downtime_window_minutes: int = Field(..., ge=30, le=480)
    rollback_deadline_minutes: int = Field(default=30, ge=15, le=120)


class CutoverEventCreate(CutoverEventBase):
    pass


class CutoverEventUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    scheduled_at: Optional[datetime] = None
    downtime_window_minutes: Optional[int] = Field(default=None, ge=30, le=480)
    rollback_deadline_minutes: Optional[int] = Field(default=None, ge=15, le=120)


class CutoverEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    event_number: str
    name: str
    description: Optional[str] = None
    status: Literal["scheduled", "in_progress", "completed", "rolled_back", "failed"]
    scheduled_at: datetime
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    downtime_window_minutes: int
    actual_downtime_minutes: Optional[int] = None
    rollback_deadline_minutes: int
    rollback_reason: Optional[str] = None
    data_reconciliation_status: Optional[Literal["pending", "in_progress", "passed", "failed"]] = None
    records_validated: Optional[int] = None
    records_discrepant: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class CutoverEventListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CutoverEventResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class RollbackRequest(BaseModel):
    reason: str = Field(..., max_length=1000)


# Dashboard Schema
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_validation_runs: int
    passed_validations: int
    failed_validations: int
    running_validations: int
    total_performance_tests: int
    tests_meeting_targets: int
    latest_p99_latency_ms: Optional[float] = None
    latest_throughput_rps: Optional[float] = None
    total_cutover_events: int
    completed_cutovers: int
    rollbacks_count: int
    next_scheduled_cutover: Optional[datetime] = None
    overall_readiness_percent: float


# Health Check Schema
class HealthResponse(BaseModel):
    status: str
    timestamp: datetime