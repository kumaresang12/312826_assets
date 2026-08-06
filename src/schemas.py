from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Reset Request schemas
class ResetRequestBase(BaseModel):
    user_email: str
    user_id: Optional[str] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    location: Optional[str] = None

class ResetRequestCreate(ResetRequestBase):
    pass

class ResetRequestUpdate(BaseModel):
    status: Optional[Literal['pending', 'in_progress', 'completed', 'failed', 'expired']] = None
    verification_step: Optional[int] = None
    failure_reason: Optional[str] = None
    completed_at: Optional[datetime] = None

class ResetRequestResponse(ResetRequestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_number: str
    status: Literal['pending', 'in_progress', 'completed', 'failed', 'expired']
    risk_score: int
    risk_level: Literal['low', 'medium', 'high']
    verification_step: int
    failure_reason: Optional[str] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Ticket schemas
class TicketBase(BaseModel):
    category: Literal['account_locked', 'verification_failure', 'policy_exception', 'unregistered_user']
    priority: Literal['P1', 'P2', 'P3', 'P4']
    title: str
    description: str
    user_email: str
    assigned_team: Optional[str] = None

class TicketCreate(TicketBase):
    reset_request_id: Optional[str] = None

class TicketUpdate(BaseModel):
    status: Optional[Literal['open', 'in_progress', 'resolved', 'closed', 'cancelled']] = None
    assigned_team: Optional[str] = None
    assignee: Optional[str] = None
    resolution_notes: Optional[str] = None
    resolved_at: Optional[datetime] = None

class TicketResponse(TicketBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_number: str
    status: Literal['open', 'in_progress', 'resolved', 'closed', 'cancelled']
    reset_request_id: Optional[str] = None
    assignee: Optional[str] = None
    resolution_notes: Optional[str] = None
    sla_due_date: datetime
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Audit Log schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    event_type: Literal['reset_initiated', 'verification_passed', 'verification_failed', 'risk_calculated', 'password_changed', 'notification_sent', 'ticket_created']
    user_id: Optional[str] = None
    reset_request_id: Optional[str] = None
    ticket_id: Optional[str] = None
    user_context: dict[str, Any]
    request_context: Optional[dict[str, Any]] = None
    risk_context: Optional[dict[str, Any]] = None
    details: Optional[dict[str, Any]] = None
    timestamp: datetime
    created_at: datetime

# Risk Assessment schemas
class RiskAssessmentBase(BaseModel):
    user_id: str
    ip_address: str
    location: str
    device_fingerprint: Optional[str] = None
    user_agent: Optional[str] = None
    is_vpn: bool = False
    time_of_day: Optional[int] = None

class RiskAssessmentCreate(RiskAssessmentBase):
    pass

class RiskAssessmentResponse(RiskAssessmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    risk_score: int
    risk_level: Literal['low', 'medium', 'high']
    location_change_distance: Optional[float] = None
    anomaly_flags: Optional[List[str]] = None
    created_at: datetime

# Paginated response schemas
class PaginatedResetRequests(BaseModel):
    items: List[ResetRequestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class PaginatedTickets(BaseModel):
    items: List[TicketResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class PaginatedAuditLogs(BaseModel):
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class PaginatedRiskAssessments(BaseModel):
    items: List[RiskAssessmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int