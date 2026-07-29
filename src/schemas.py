from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Incident Schemas
class IncidentBase(BaseModel):
    title: str
    description: Optional[str] = None
    severity: Literal['P1', 'P2', 'P3', 'P4']
    sap_domain: Literal['Dialog', 'Batch', 'Database', 'RFC', 'Business']
    source_system_id: str
    assigned_to: Optional[str] = None
    tags: Optional[List[str]] = []

class IncidentCreate(IncidentBase):
    pass

class IncidentUpdate(BaseModel):
    status: Optional[Literal['open', 'in_progress', 'resolved', 'closed']] = None
    assigned_to: Optional[str] = None
    resolution_notes: Optional[str] = None
    tags: Optional[List[str]] = None

class IncidentResponse(IncidentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['open', 'in_progress', 'resolved', 'closed']
    confidence_score: Optional[float] = None
    root_cause_hypothesis: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None

# SAP System Schemas
class SapSystemBase(BaseModel):
    name: str
    system_id: str
    system_type: Literal['S4HANA', 'BI4', 'BTP', 'ProcessMining']
    host: str
    port: int = 3300
    client: str
    description: Optional[str] = None

class SapSystemCreate(SapSystemBase):
    pass

class SapSystemUpdate(BaseModel):
    name: Optional[str] = None
    status: Optional[Literal['active', 'inactive', 'maintenance']] = None
    host: Optional[str] = None
    port: Optional[int] = None
    description: Optional[str] = None

class SapSystemResponse(SapSystemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['active', 'inactive', 'maintenance']
    last_heartbeat: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Remediation Action Schemas
class RemediationExecute(BaseModel):
    action_type: Literal['restart_service', 'clear_cache', 'scale_resources', 'failover', 'custom_script']
    parameters: Optional[dict[str, Any]] = None
    requires_approval: bool = False

class RemediationActionUpdate(BaseModel):
    status: Optional[Literal['approved', 'cancelled']] = None
    approval_notes: Optional[str] = None

class RemediationActionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_id: str
    action_type: Literal['restart_service', 'clear_cache', 'scale_resources', 'failover', 'custom_script']
    status: Literal['pending', 'approved', 'executing', 'completed', 'failed', 'cancelled']
    parameters: Optional[dict[str, Any]] = None
    requires_approval: bool
    approval_notes: Optional[str] = None
    execution_log: Optional[str] = None
    risk_score: Optional[float] = None
    created_at: datetime
    updated_at: datetime
    executed_at: Optional[datetime] = None

# Dashboard Metrics Schema
class SystemHealthResponse(BaseModel):
    Dialog: Literal['healthy', 'warning', 'critical']
    Batch: Literal['healthy', 'warning', 'critical']
    Database: Literal['healthy', 'warning', 'critical']
    RFC: Literal['healthy', 'warning', 'critical']

class DashboardMetricsResponse(BaseModel):
    total_incidents: int
    active_incidents: int
    mttr_minutes: float
    auto_remediation_rate: float
    system_health: SystemHealthResponse
    sla_compliance: Optional[float] = None