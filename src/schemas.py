from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Dashboard Schemas
class DashboardBase(BaseModel):
    name: str
    description: Optional[str] = None
    type: Literal["supply_chain", "production", "financial", "system_health", "compliance"]
    region: str
    config: Optional[dict[str, Any]] = None

class DashboardCreate(DashboardBase):
    pass

class DashboardUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    status: Optional[Literal["active", "inactive", "maintenance"]] = None
    config: Optional[dict[str, Any]] = None
    last_updated_by: Optional[str] = None

class Dashboard(DashboardBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["active", "inactive", "maintenance"] = "active"
    last_updated_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Incident Schemas
class IncidentBase(BaseModel):
    title: str
    description: Optional[str] = None
    severity: Literal["critical", "high", "medium", "low"]
    system: str

class IncidentCreate(IncidentBase):
    assignee: Optional[str] = None
    reporter: Optional[str] = None

class IncidentUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    severity: Optional[Literal["critical", "high", "medium", "low"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    assignee: Optional[str] = None
    resolution_notes: Optional[str] = None

class Incident(IncidentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_number: str
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    assignee: Optional[str] = None
    reporter: Optional[str] = None
    resolution_notes: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Agent Schemas
class AgentBase(BaseModel):
    name: str
    description: Optional[str] = None
    type: Literal["supply_chain", "production", "financial", "system_health", "compliance"]
    region: str
    configuration: Optional[dict[str, Any]] = None

class AgentCreate(AgentBase):
    pass

class AgentUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    status: Optional[Literal["active", "inactive", "error"]] = None
    configuration: Optional[dict[str, Any]] = None

class Agent(AgentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["active", "inactive", "error"] = "inactive"
    last_execution: Optional[datetime] = None
    execution_count: int = 0
    success_rate: Optional[float] = None
    created_at: datetime
    updated_at: datetime

# Response wrapper schemas for pagination
class DashboardListResponse(BaseModel):
    data: List[Dashboard]
    total: int
    page: int
    page_size: int

class IncidentListResponse(BaseModel):
    data: List[Incident]
    total: int
    page: int
    page_size: int

class AgentListResponse(BaseModel):
    data: List[Agent]
    total: int
    page: int
    page_size: int