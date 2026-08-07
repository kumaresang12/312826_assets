from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Campaign schemas
class CampaignBase(BaseModel):
    name: str = Field(max_length=255)
    description: Optional[str] = None
    type: Literal["welcome", "nurture", "scoring", "alert"]
    triggers: List[str]
    constraints: Optional[dict[str, Any]] = None
    flow_steps: List[dict[str, Any]]

class CampaignCreate(CampaignBase):
    pass

class CampaignUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None
    status: Optional[Literal["draft", "active", "paused", "completed"]] = None
    constraints: Optional[dict[str, Any]] = None
    flow_steps: Optional[List[dict[str, Any]]] = None

class Campaign(CampaignBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    status: Literal["draft", "active", "paused", "completed"]
    created_at: datetime
    updated_at: datetime

# Lead schemas  
class LeadBase(BaseModel):
    email: str = Field(max_length=255)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    company: str = Field(max_length=255)
    job_title: Optional[str] = Field(None, max_length=255)
    company_size: Optional[Literal["1-100", "101-1000", "1001-5000", "5001-10000", "10000+"]] = None
    industry: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=50)
    utm_source: Optional[str] = Field(None, max_length=100)
    utm_medium: Optional[str] = Field(None, max_length=100)
    utm_campaign: Optional[str] = Field(None, max_length=100)
    consent_gdpr: bool = False
    consent_ccpa: bool = False
    consent_casl: bool = False

class LeadCreate(LeadBase):
    pass

class LeadUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    company: Optional[str] = Field(None, max_length=255)
    job_title: Optional[str] = Field(None, max_length=255)
    company_size: Optional[Literal["1-100", "101-1000", "1001-5000", "5001-10000", "10000+"]] = None
    industry: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=50)
    lead_score: Optional[int] = Field(None, ge=0)
    lead_status: Optional[Literal["inquiry", "marketing_engaged", "mql", "sal", "sql", "sales_engaged"]] = None
    territory: Optional[str] = Field(None, max_length=50)
    do_not_contact: Optional[bool] = None
    last_engagement_date: Optional[datetime] = None

class Lead(LeadBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    lead_score: int = 0
    lead_status: Literal["inquiry", "marketing_engaged", "mql", "sal", "sql", "sales_engaged"]
    territory: Optional[str] = Field(None, max_length=50)
    do_not_contact: bool = False
    last_engagement_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Sales Alert schemas
class SalesAlertBase(BaseModel):
    lead_id: str
    alert_type: Literal["demo_request", "email_reply", "high_score", "pricing_visit", "high_value_account"]
    territory: str = Field(max_length=50)
    assigned_to: Optional[str] = None
    message: Optional[str] = None
    metadata: Optional[dict[str, Any]] = None

class SalesAlertCreate(SalesAlertBase):
    pass

class SalesAlertUpdate(BaseModel):
    status: Optional[Literal["pending", "sent", "acknowledged", "failed"]] = None
    assigned_to: Optional[str] = None
    acknowledged_at: Optional[datetime] = None

class SalesAlert(SalesAlertBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    status: Literal["pending", "sent", "acknowledged", "failed"]
    sent_at: Optional[datetime] = None
    acknowledged_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime