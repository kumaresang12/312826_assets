from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, field_validator
import re


# Lead Schemas
class LeadCreate(BaseModel):
    email: str = Field(..., max_length=255)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    company_name: Optional[str] = Field(default=None, max_length=200)
    phone: Optional[str] = Field(default=None, max_length=20)
    job_title: Optional[str] = Field(default=None, max_length=150)
    source: Literal["LC-01", "LC-02", "LC-03", "LC-04", "LC-05", "LC-06", "LC-07"]
    gdpr_consent: bool = False
    ccpa_do_not_sell: bool = False

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(pattern, v):
            raise ValueError("Invalid email format")
        return v.lower()


class LeadUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    company_name: Optional[str] = Field(default=None, max_length=200)
    phone: Optional[str] = Field(default=None, max_length=20)
    job_title: Optional[str] = Field(default=None, max_length=150)
    status: Optional[Literal["new", "contacted", "qualified", "nurturing", "converted", "disqualified"]] = None
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    gdpr_consent: Optional[bool] = None
    ccpa_do_not_sell: Optional[bool] = None


class LeadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    email: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    company_name: Optional[str] = None
    phone: Optional[str] = None
    job_title: Optional[str] = None
    source: Literal["LC-01", "LC-02", "LC-03", "LC-04", "LC-05", "LC-06", "LC-07"]
    score: int = 0
    segment: Literal["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "S9", "S10"]
    status: Literal["new", "contacted", "qualified", "nurturing", "converted", "disqualified"]
    assigned_to: Optional[str] = None
    gdpr_consent: bool = False
    ccpa_do_not_sell: bool = False
    last_activity_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class LeadListResponse(BaseModel):
    items: List[LeadResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Campaign Schemas
class CampaignCreate(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    track: Literal["A", "B", "C", "D"]
    target_segments: Optional[List[Literal["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "S9", "S10"]]] = None
    status: Literal["draft", "active", "paused", "completed"] = "draft"


class CampaignUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    target_segments: Optional[List[Literal["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "S9", "S10"]]] = None
    status: Optional[Literal["draft", "active", "paused", "completed"]] = None


class CampaignResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: Optional[str] = None
    track: Literal["A", "B", "C", "D"]
    target_segments: List[str] = []
    status: Literal["draft", "active", "paused", "completed"]
    enrolled_count: int = 0
    created_at: datetime
    updated_at: datetime


class CampaignListResponse(BaseModel):
    items: List[CampaignResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Enrollment Schemas
class EnrollmentRequest(BaseModel):
    lead_id: str


class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    lead_id: str
    campaign_id: str
    enrolled_at: datetime
    status: Literal["active", "completed", "unsubscribed"]


# Email Template Schemas
class EmailTemplateCreate(BaseModel):
    name: str = Field(..., max_length=200)
    template_code: Optional[str] = Field(default=None, max_length=50)
    subject: str = Field(..., max_length=300)
    body_html: str
    body_text: Optional[str] = None
    template_type: Literal["welcome", "nurture", "trigger", "notification"]
    track: Optional[Literal["A", "B", "C", "D"]] = None
    sequence_order: Optional[int] = Field(default=None, ge=1)


class EmailTemplateUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    subject: Optional[str] = Field(default=None, max_length=300)
    body_html: Optional[str] = None
    body_text: Optional[str] = None
    track: Optional[Literal["A", "B", "C", "D"]] = None
    sequence_order: Optional[int] = Field(default=None, ge=1)


class EmailTemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    template_code: Optional[str] = None
    subject: str
    body_html: str
    body_text: Optional[str] = None
    template_type: Literal["welcome", "nurture", "trigger", "notification"]
    track: Optional[Literal["A", "B", "C", "D"]] = None
    sequence_order: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class EmailTemplateListResponse(BaseModel):
    items: List[EmailTemplateResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_leads: int
    hot_leads: int
    active_campaigns: int
    email_templates: int
    avg_score: float
    leads_today: int
    conversion_rate: float


class SegmentDistribution(BaseModel):
    segment: Literal["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "S9", "S10"]
    count: int
    percentage: float


# Error Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None