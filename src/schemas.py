from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Scenario Schemas
class ScenarioBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    type: Literal["jmeter", "postman", "har"]


class ScenarioCreate(ScenarioBase):
    pass


class ScenarioUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)


class ScenarioResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    type: Literal["jmeter", "postman", "har"]
    status: Literal["draft", "validated", "invalid"]
    file_name: str
    file_size: int
    s3_key: str
    endpoint_count: Optional[int] = None
    execution_count: int = 0
    created_at: datetime
    updated_at: datetime


class ScenarioListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ScenarioResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class EndpointPreview(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    method: str
    url: str
    name: Optional[str] = None


class ValidationResult(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    valid: bool
    endpoint_count: int
    endpoints: List[EndpointPreview]
    errors: List[str]


# Execution Schemas
class ExecutionCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    scenario_id: str
    name: Optional[str] = Field(default=None, max_length=200)
    virtual_users: int = Field(ge=1, le=1000)
    load_profile: Literal["constant", "step", "spike"]
    ramp_up_minutes: int = Field(default=0, ge=0, le=60)
    duration_minutes: int = Field(ge=1, le=1440)


class ExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    scenario_id: str
    scenario_name: Optional[str] = None
    name: Optional[str] = None
    status: Literal["pending", "running", "completed", "failed", "cancelled"]
    virtual_users: int
    load_profile: Literal["constant", "step", "spike"]
    ramp_up_minutes: int
    duration_minutes: int
    agent_count: Optional[int] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ExecutionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ExecutionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Metrics Schemas
class TimeSeriesPoint(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    timestamp: datetime
    p50_ms: float
    p95_ms: float
    p99_ms: float
    rps: float


class MetricsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    execution_id: str
    timestamp: datetime
    current_virtual_users: int
    target_virtual_users: int
    requests_per_second: float
    total_requests: int
    response_time_p50_ms: float
    response_time_p95_ms: float
    response_time_p99_ms: float
    error_rate_percent: float
    status_2xx_count: int
    status_3xx_count: int
    status_4xx_count: int
    status_5xx_count: int
    time_series: List[TimeSeriesPoint]


class EndpointMetric(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    endpoint: str
    method: str
    request_count: int
    response_time_p95_ms: float
    response_time_p99_ms: float
    error_rate_percent: float


class EndpointMetricsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    endpoints: List[EndpointMetric]


# Dashboard Schemas
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_scenarios: int
    total_executions: int
    active_executions: int
    executions_today: int
    avg_response_time_ms: float
    total_requests_today: int
    recent_executions: List[ExecutionResponse]