from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Candidate Schemas
class CandidateBase(BaseModel):
    name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    candidate_type: Literal["external", "internal", "referral", "agency"]
    region: Literal["US", "EU", "APAC", "LATAM"]
    current_stage: Literal[
        "application_review",
        "phone_screen",
        "technical_interview",
        "onsite_interview",
        "final_round",
        "offer_stage",
        "background_check",
    ]
    position_title: str = Field(..., max_length=200)
    is_internal: bool = False
    is_silver_medalist: bool = False
    has_legal_hold: bool = False
    referrer_employee_id: Optional[str] = Field(default=None, max_length=50)
    employee_id: Optional[str] = Field(default=None, max_length=50)
    ats_candidate_id: str = Field(..., max_length=100)


class CandidateCreate(BaseModel):
    name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    candidate_type: Literal["external", "internal", "referral", "agency"]
    region: Literal["US", "EU", "APAC", "LATAM"]
    current_stage: Literal[
        "application_review",
        "phone_screen",
        "technical_interview",
        "onsite_interview",
        "final_round",
        "offer_stage",
        "background_check",
    ]
    position_title: str = Field(..., max_length=200)
    is_internal: bool = False
    is_silver_medalist: bool = False
    has_legal_hold: bool = False
    referrer_employee_id: Optional[str] = Field(default=None, max_length=50)
    employee_id: Optional[str] = Field(default=None, max_length=50)
    ats_candidate_id: str = Field(..., max_length=100)


class CandidateUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    candidate_type: Optional[Literal["external", "internal", "referral", "agency"]] = None
    region: Optional[Literal["US", "EU", "APAC", "LATAM"]] = None
    status: Optional[Literal["active", "rejected", "hired", "withdrawn"]] = None
    current_stage: Optional[
        Literal[
            "application_review",
            "phone_screen",
            "technical_interview",
            "onsite_interview",
            "final_round",
            "offer_stage",
            "background_check",
        ]
    ] = None
    position_title: Optional[str] = Field(default=None, max_length=200)
    is_internal: Optional[bool] = None
    is_silver_medalist: Optional[bool] = None
    has_legal_hold: Optional[bool] = None
    referrer_employee_id: Optional[str] = Field(default=None, max_length=50)
    employee_id: Optional[str] = Field(default=None, max_length=50)


class CandidateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    candidate_type: Literal["external", "internal", "referral", "agency"]
    region: Literal["US", "EU", "APAC", "LATAM"]
    status: Literal["active", "rejected", "hired", "withdrawn"]
    current_stage: Literal[
        "application_review",
        "phone_screen",
        "technical_interview",
        "onsite_interview",
        "final_round",
        "offer_stage",
        "background_check",
    ]
    position_title: str
    is_internal: bool
    is_silver_medalist: bool
    has_legal_hold: bool
    referrer_employee_id: Optional[str] = None
    employee_id: Optional[str] = None
    ats_candidate_id: str
    created_at: datetime
    updated_at: datetime


class CandidateListResponse(BaseModel):
    items: List[CandidateResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Email Template Schemas
class EmailTemplateBase(BaseModel):
    name: str = Field(..., max_length=200)
    tier: Literal["tier_1", "tier_2", "tier_3", "tier_4"]
    stage: Literal[
        "application_review",
        "phone_screen",
        "technical_interview",
        "onsite_interview",
        "final_round",
        "offer_stage",
        "background_check",
    ]
    audience_type: Literal["external", "internal", "referral", "executive", "agency", "intern"]
    subject: str = Field(..., max_length=500)
    body_html: str
    body_text: str


class EmailTemplateCreate(BaseModel):
    name: str = Field(..., max_length=200)
    tier: Literal["tier_1", "tier_2", "tier_3", "tier_4"]
    stage: Literal[
        "application_review",
        "phone_screen",
        "technical_interview",
        "onsite_interview",
        "final_round",
        "offer_stage",
        "background_check",
    ]
    audience_type: Literal["external", "internal", "referral", "executive", "agency", "intern"]
    subject: str = Field(..., max_length=500)
    body_html: str
    body_text: str


class EmailTemplateUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    tier: Optional[Literal["tier_1", "tier_2", "tier_3", "tier_4"]] = None
    stage: Optional[
        Literal[
            "application_review",
            "phone_screen",
            "technical_interview",
            "onsite_interview",
            "final_round",
            "offer_stage",
            "background_check",
        ]
    ] = None
    audience_type: Optional[
        Literal["external", "internal", "referral", "executive", "agency", "intern"]
    ] = None
    subject: Optional[str] = Field(default=None, max_length=500)
    body_html: Optional[str] = None
    body_text: Optional[str] = None
    status: Optional[Literal["draft", "pending_approval", "approved", "archived"]] = None


class EmailTemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    tier: Literal["tier_1", "tier_2", "tier_3", "tier_4"]
    stage: Literal[
        "application_review",
        "phone_screen",
        "technical_interview",
        "onsite_interview",
        "final_round",
        "offer_stage",
        "background_check",
    ]
    audience_type: Literal["external", "internal", "referral", "executive", "agency", "intern"]
    subject: str
    body_html: str
    body_text: str
    status: Literal["draft", "pending_approval", "approved", "archived"]
    version: int
    created_at: datetime
    updated_at: datetime


class EmailTemplateListResponse(BaseModel):
    items: List[EmailTemplateResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Rejection Email Schemas
class RejectionEmailCreate(BaseModel):
    candidate_id: str
    template_id: str
    trigger_point: Literal["DT-01", "DT-02", "DT-03", "DT-04", "DT-05", "DT-06", "DT-07"]
    exception_type: Literal[
        "none", "EX-01", "EX-02", "EX-03", "EX-04", "EX-05", "EX-06", "EX-07", "EX-08"
    ] = "none"
    rejection_reason: str = Field(..., max_length=500)
    scheduled_at: Optional[datetime] = None


class RejectionEmailUpdate(BaseModel):
    template_id: Optional[str] = None
    exception_type: Optional[
        Literal["none", "EX-01", "EX-02", "EX-03", "EX-04", "EX-05", "EX-06", "EX-07", "EX-08"]
    ] = None
    rejection_reason: Optional[str] = Field(default=None, max_length=500)
    scheduled_at: Optional[datetime] = None


class RejectionEmailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    candidate_id: str
    candidate_name: str
    candidate_email: str
    template_id: str
    template_name: str
    trigger_point: Literal["DT-01", "DT-02", "DT-03", "DT-04", "DT-05", "DT-06", "DT-07"]
    exception_type: Literal[
        "none", "EX-01", "EX-02", "EX-03", "EX-04", "EX-05", "EX-06", "EX-07", "EX-08"
    ]
    status: Literal["pending", "in_review", "approved", "rejected", "sent", "failed"]
    sla_status: Literal["on_track", "at_risk", "breached"]
    rejection_reason: str
    subject: Optional[str] = None
    body_preview: Optional[str] = None
    scheduled_at: Optional[datetime] = None
    sent_at: Optional[datetime] = None
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    approval_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class RejectionEmailListResponse(BaseModel):
    items: List[RejectionEmailResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ApprovalRequest(BaseModel):
    approval_notes: Optional[str] = Field(default=None, max_length=500)


class RejectRequest(BaseModel):
    rejection_reason: str = Field(..., max_length=500)


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    event_type: Literal[
        "email_created",
        "email_approved",
        "email_rejected",
        "email_sent",
        "email_failed",
        "template_created",
        "template_updated",
        "candidate_updated",
        "exception_triggered",
    ]
    entity_type: Literal["rejection_email", "email_template", "candidate"]
    entity_id: str
    actor: str
    description: str
    metadata: Optional[dict[str, Any]] = None
    created_at: datetime


class AuditLogListResponse(BaseModel):
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_pending: int
    total_in_review: int
    total_sent_today: int
    total_failed: int
    sla_on_track: int
    sla_at_risk: int
    sla_breached: int
    automation_rate: float
    avg_time_to_rejection_hours: float


class RecentActivityResponse(BaseModel):
    items: List[AuditLogResponse]