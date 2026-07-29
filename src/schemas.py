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

# System Schemas
class SystemRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    system_type: Literal["S4HANA", "BTP", "SAC", "SuccessFactors", "Ariba", "Concur"]
    environment: Literal["production", "staging", "development"]
    endpoint: str = Field(..., max_length=500)
    description: Optional[str] = Field(None, max_length=1000)

class SystemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    system_type: Literal["S4HANA", "BTP", "SAC", "SuccessFactors", "Ariba", "Concur"]
    environment: Literal["production", "staging", "development"]
    endpoint: str
    description: Optional[str] = None
    status: Literal["healthy", "warning", "critical"]
    last_check: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Incident Schemas
class IncidentRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    severity: Literal["P1", "P2", "P3"]
    system_id: str
    affected_components: Optional[List[str]] = None
    business_impact: Optional[str] = Field(None, max_length=1000)

class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_number: str
    title: str
    description: Optional[str] = None
    severity: Literal["P1", "P2", "P3"]
    status: Literal["open", "investigating", "resolved"]
    system_id: str
    system_name: str
    affected_components: Optional[List[str]] = None
    business_impact: Optional[str] = None
    root_cause: Optional[str] = None
    resolution: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None

# Remediation Schemas
class RemediationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    action_type: Literal["restart_service", "clear_cache", "reset_connection", "scale_resources"]
    action_name: str = Field(..., max_length=255)
    parameters: Optional[dict[str, Any]] = None
    requires_approval: bool = False

class RemediationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_id: str
    action_type: Literal["restart_service", "clear_cache", "reset_connection", "scale_resources"]
    action_name: str
    status: Literal["pending", "executing", "completed", "failed"]
    parameters: Optional[dict[str, Any]] = None
    result: Optional[str] = None
    error_message: Optional[str] = None
    executed_at: datetime
    completed_at: Optional[datetime] = None

# Dashboard Schemas
class AlertSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    message: str
    severity: Literal["info", "warning", "critical"]
    system_name: str
    timestamp: datetime

class CorrelationEvent(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    event_type: str
    affected_systems: List[str]
    confidence_score: float
    timestamp: datetime

class MetricPoint(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    timestamp: datetime
    value: float

class SystemMetrics(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    cpu_usage: List[MetricPoint]
    memory_usage: List[MetricPoint]
    response_times: List[MetricPoint]
    error_rates: List[MetricPoint]

class ExecutiveDashboard(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    system_health: dict[str, Any]
    active_incidents: dict[str, int]
    performance_metrics: dict[str, Any]
    sla_status: dict[str, float]

class OperationsDashboard(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    real_time_metrics: dict[str, Any]
    recent_alerts: List[AlertSummary]
    correlation_events: List[CorrelationEvent]

# Paginated Response
class IncidentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[IncidentResponse]
    total: int
    page: int
    page_size: int

class SystemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[SystemResponse]