from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict

# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    action_type: Literal["CREATE", "READ", "UPDATE", "DELETE", "LOGIN", "LOGOUT"]
    resource_type: str
    resource_id: Optional[str] = None
    timestamp: datetime
    ip_address: str
    user_agent: str
    details: Optional[dict[str, Any]] = None
    compliance_framework: Literal["HIPAA", "PCI_DSS", "SOC2"]
    severity: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]
    created_at: datetime

# Incident Schemas
class IncidentRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: str
    incident_type: Literal["DATA_BREACH", "UNAUTHORIZED_ACCESS", "SYSTEM_COMPROMISE", "COMPLIANCE_VIOLATION"]
    severity: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]
    status: Literal["OPEN", "INVESTIGATING", "RESOLVED", "CLOSED"] = "OPEN"
    assigned_to: Optional[str] = None
    detected_at: datetime
    affected_systems: Optional[List[str]] = []
    remediation_steps: Optional[str] = None

class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_number: str
    title: str
    description: str
    incident_type: Literal["DATA_BREACH", "UNAUTHORIZED_ACCESS", "SYSTEM_COMPROMISE", "COMPLIANCE_VIOLATION"]
    severity: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]
    status: Literal["OPEN", "INVESTIGATING", "RESOLVED", "CLOSED"]
    assigned_to: Optional[str] = None
    detected_at: datetime
    resolved_at: Optional[datetime] = None
    affected_systems: List[str]
    remediation_steps: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Compliance Check Schemas
class ComplianceCheckRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    framework: Literal["HIPAA", "PCI_DSS", "SOC2"]
    control_id: str = Field(..., max_length=50)
    control_category: str = Field(..., max_length=100)
    description: str
    check_script: str
    schedule: Literal["MANUAL", "HOURLY", "DAILY", "WEEKLY"] = "MANUAL"
    enabled: bool = True
    notification_threshold: Literal["ALL", "WARNING", "FAILURE"] = "FAILURE"

class ComplianceCheckResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    framework: Literal["HIPAA", "PCI_DSS", "SOC2"]
    control_id: str
    control_category: str
    description: str
    check_script: str
    schedule: Literal["MANUAL", "HOURLY", "DAILY", "WEEKLY"]
    enabled: bool
    status: Literal["PASSING", "FAILING", "WARNING", "NOT_TESTED"]
    last_run_at: Optional[datetime] = None
    last_result: Optional[str] = None
    notification_threshold: Literal["ALL", "WARNING", "FAILURE"]
    created_at: datetime
    updated_at: datetime

# Dashboard Metrics
class DashboardMetricsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_incidents: int
    open_incidents: int
    critical_incidents: int
    compliance_score: float
    framework_scores: dict[str, float]
    recent_incidents: List[IncidentResponse]
    top_violations: List[str]

# Paginated Response Types
class PaginatedAuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class PaginatedIncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[IncidentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class PaginatedComplianceCheckResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComplianceCheckResponse]
    total: int
    page: int
    page_size: int
    total_pages: int