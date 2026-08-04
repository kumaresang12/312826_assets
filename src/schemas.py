from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Incident schemas
class IncidentBase(BaseModel):
    title: str = Field(max_length=200)
    description: str = Field(max_length=2000)
    system_id: str = Field(max_length=50)
    category: Literal['performance', 'availability', 'security', 'data', 'integration']
    priority: Literal['p1', 'p2', 'p3', 'p4']
    assigned_to: Optional[str] = None
    tags: Optional[List[str]] = None

class IncidentRequest(IncidentBase):
    pass

class IncidentUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    system_id: Optional[str] = Field(None, max_length=50)
    category: Optional[Literal['performance', 'availability', 'security', 'data', 'integration']] = None
    priority: Optional[Literal['p1', 'p2', 'p3', 'p4']] = None
    assigned_to: Optional[str] = None
    tags: Optional[List[str]] = None
    root_cause: Optional[str] = Field(None, max_length=1000)
    confidence_score: Optional[float] = Field(None, ge=0, le=1)
    status: Optional[Literal['open', 'in_progress', 'resolved', 'closed']] = None

class IncidentResponse(IncidentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_number: str
    status: Literal['open', 'in_progress', 'resolved', 'closed']
    root_cause: Optional[str] = Field(None, max_length=1000)
    confidence_score: Optional[float] = Field(None, ge=0, le=1)
    created_at: datetime
    updated_at: datetime

# Anomaly schemas
class AnomalyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    system_id: str = Field(max_length=50)
    metric_name: str = Field(max_length=100)
    current_value: float
    baseline_value: float
    deviation: float
    severity: Literal['critical', 'high', 'medium', 'low']
    status: Literal['active', 'acknowledged', 'resolved']
    description: Optional[str] = Field(None, max_length=500)
    detected_at: datetime
    acknowledged_at: Optional[datetime] = None

# Recommendation schemas
class RecommendationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_id: str
    title: str = Field(max_length=200)
    description: str = Field(max_length=1000)
    risk_level: Literal['low', 'medium', 'high']
    confidence_score: float = Field(ge=0, le=1)
    status: Literal['pending', 'approved', 'rejected', 'executed']
    approval_comment: Optional[str] = Field(None, max_length=500)
    rejection_reason: Optional[str] = Field(None, max_length=500)
    execution_steps: List[str]
    created_at: datetime
    approved_at: Optional[datetime] = None

class ApprovalRequest(BaseModel):
    comment: str = Field(max_length=500)

class RejectionRequest(BaseModel):
    reason: str = Field(max_length=500)

# Agent Decision schemas
class AgentDecisionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_type: Literal['triage', 'anomaly', 'rca', 'recommendation']
    decision_type: str = Field(max_length=100)
    incident_id: Optional[str] = None
    input_data: dict[str, Any]
    output_data: dict[str, Any]
    confidence_score: float = Field(ge=0, le=1)
    execution_time_ms: int = Field(ge=0)
    model_version: Optional[str] = Field(None, max_length=50)
    created_at: datetime

# Dashboard schemas
class IncidentTrend(BaseModel):
    date: str
    count: int = Field(ge=0)

class ExecutiveDashboardResponse(BaseModel):
    total_incidents: int = Field(ge=0)
    mttr_hours: float = Field(ge=0)
    fcr_percentage: float = Field(ge=0, le=100)
    sla_compliance: float = Field(ge=0, le=100)
    agent_resolved_percentage: float = Field(ge=0, le=100)
    incident_trends: List[IncidentTrend]

class SystemHealth(BaseModel):
    system_id: str = Field(max_length=50)
    status: Literal['healthy', 'warning', 'critical']
    health_score: float = Field(ge=0, le=100)

class OperationsDashboardResponse(BaseModel):
    active_incidents: int = Field(ge=0)
    pending_approvals: int = Field(ge=0)
    recent_anomalies: int = Field(ge=0)
    system_health: List[SystemHealth]

# Paginated response wrappers
class PaginatedIncidentResponse(BaseModel):
    items: List[IncidentResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)

class PaginatedAnomalyResponse(BaseModel):
    items: List[AnomalyResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)

class PaginatedRecommendationResponse(BaseModel):
    items: List[RecommendationResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)

class PaginatedAgentDecisionResponse(BaseModel):
    items: List[AgentDecisionResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)