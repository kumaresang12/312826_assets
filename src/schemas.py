from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Content Section Schemas
class ContentSectionBase(BaseModel):
    section_type: Literal['hero', 'features', 'testimonials', 'cta']
    title: str = Field(max_length=200)
    subtitle: Optional[str] = Field(default=None, max_length=500)
    content: str
    image_url: Optional[str] = Field(default=None, max_length=500)
    cta_text: Optional[str] = Field(default=None, max_length=100)
    cta_url: Optional[str] = Field(default=None, max_length=500)
    display_order: int = Field(ge=0, default=0)
    published: bool = Field(default=False)

class ContentSectionRequest(ContentSectionBase):
    pass

class ContentSectionResponse(ContentSectionBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Lead Schemas
class LeadBase(BaseModel):
    email: str = Field(max_length=255)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    company: Optional[str] = Field(default=None, max_length=200)
    phone: Optional[str] = Field(default=None, max_length=20)
    source: Literal['hero_cta', 'features_cta', 'footer_signup', 'social_share']
    utm_campaign: Optional[str] = Field(default=None, max_length=100)
    utm_source: Optional[str] = Field(default=None, max_length=100)
    utm_medium: Optional[str] = Field(default=None, max_length=100)

class LeadRequest(LeadBase):
    pass

class LeadUpdateRequest(BaseModel):
    status: Optional[Literal['new', 'contacted', 'qualified', 'converted', 'lost']] = None
    notes: Optional[str] = Field(default=None, max_length=1000)

class LeadResponse(LeadBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['new', 'contacted', 'qualified', 'converted', 'lost']
    notes: Optional[str] = Field(default=None, max_length=1000)
    created_at: datetime
    updated_at: datetime

# Pagination Response for Leads
class LeadListResponse(BaseModel):
    leads: List[LeadResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_pages: int = Field(ge=1)

# Analytics Schemas
class TopSource(BaseModel):
    source: str
    count: int = Field(ge=0)

class AnalyticsDashboardResponse(BaseModel):
    total_leads: int = Field(ge=0)
    conversion_rate: float = Field(ge=0, le=100)
    top_sources: List[TopSource]
    page_views: int = Field(ge=0)
    bounce_rate: float = Field(ge=0, le=100)
    avg_session_duration: Optional[int] = Field(default=None, ge=0)

class PageViewResponse(BaseModel):
    page_path: str
    views: int = Field(ge=0)
    unique_visitors: int = Field(ge=0)
    date: date