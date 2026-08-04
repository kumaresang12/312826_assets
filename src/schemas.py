from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime
import re

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Webinar schemas
class WebinarBase(BaseModel):
    title: str = Field(max_length=200)
    description: str = Field(max_length=2000)
    scheduled_at: datetime
    duration_minutes: int = Field(ge=15, le=480)
    max_attendees: Optional[int] = Field(default=None, ge=1, le=10000)
    status: Literal['draft', 'scheduled', 'live', 'completed', 'cancelled'] = 'draft'

class WebinarRequest(WebinarBase):
    pass

class WebinarUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    scheduled_at: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(default=None, ge=15, le=480)
    max_attendees: Optional[int] = Field(default=None, ge=1, le=10000)
    status: Optional[Literal['draft', 'scheduled', 'live', 'completed', 'cancelled']] = None

class WebinarResponse(WebinarBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    registration_count: int
    created_at: datetime
    updated_at: datetime

# Registration schemas
class RegistrationBase(BaseModel):
    webinar_id: str
    email: str = Field(max_length=254)
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    company: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=15)
    language: Literal['en', 'es', 'fr', 'de', 'ja'] = 'en'
    utm_source: Optional[str] = Field(default=None, max_length=100)
    utm_medium: Optional[str] = Field(default=None, max_length=100)
    utm_campaign: Optional[str] = Field(default=None, max_length=100)

    @field_validator('email')
    @classmethod
    def validate_email(cls, v):
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_pattern, v):
            raise ValueError('Invalid email format')
        return v

    @field_validator('phone')
    @classmethod
    def validate_phone(cls, v):
        if v is not None:
            phone_pattern = r'^\+[1-9]\d{1,14}$'
            if not re.match(phone_pattern, v):
                raise ValueError('Phone must be in E.164 format (+1234567890)')
        return v

class RegistrationRequest(RegistrationBase):
    pass

class RegistrationResponse(RegistrationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ip_address: str
    user_agent: str
    created_at: datetime

# Pagination responses
class WebinarListResponse(BaseModel):
    data: List[WebinarResponse]
    total: int
    page: int
    page_size: int

class RegistrationListResponse(BaseModel):
    data: List[RegistrationResponse]
    total: int
    page: int
    page_size: int

# Dashboard response
class DashboardStatsResponse(BaseModel):
    total_webinars: int
    total_registrations: int
    upcoming_webinars: int
    recent_registrations: List[RegistrationResponse]