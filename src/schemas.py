from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from enum import Enum

# Error response schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Conversion schemas
class ConversionRequest(BaseModel):
    from_timezone: str = Field(..., max_length=100)
    to_timezone: str = Field(..., max_length=100)
    datetime: datetime

class ConversionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    from_timezone: str = Field(max_length=100)
    to_timezone: str = Field(max_length=100)
    from_datetime: datetime
    to_datetime: datetime
    created_at: datetime

# Favorite schemas
class FavoriteRequest(BaseModel):
    label: str = Field(..., max_length=100)
    from_timezone: str = Field(..., max_length=100)
    to_timezone: str = Field(..., max_length=100)
    is_primary: bool = False

class FavoriteUpdate(BaseModel):
    label: Optional[str] = Field(None, max_length=100)
    from_timezone: Optional[str] = Field(None, max_length=100)
    to_timezone: Optional[str] = Field(None, max_length=100)
    is_primary: Optional[bool] = None

class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    label: str = Field(max_length=100)
    from_timezone: str = Field(max_length=100)
    to_timezone: str = Field(max_length=100)
    is_primary: bool
    usage_count: int = Field(ge=0)
    last_used: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Meeting schemas
class MeetingRequest(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    start_time: datetime
    end_time: datetime
    timezone: str = Field(..., max_length=100)
    participant_emails: Optional[List[str]] = Field(default=[], max_items=50)
    location: Optional[str] = Field(None, max_length=200)

class MeetingUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    timezone: Optional[str] = Field(None, max_length=100)
    participant_emails: Optional[List[str]] = Field(None, max_items=50)
    location: Optional[str] = Field(None, max_length=200)

class MeetingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    title: str = Field(max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    start_time: datetime
    end_time: datetime
    timezone: str = Field(max_length=100)
    participant_emails: List[str] = []
    location: Optional[str] = Field(None, max_length=200)
    status: Literal["scheduled", "confirmed", "cancelled"] = "scheduled"
    calendar_event_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Calendar schemas
class CalendarRequest(BaseModel):
    provider: Literal["google", "outlook"]
    external_id: str = Field(..., max_length=200)
    name: str = Field(..., max_length=100)
    timezone: Optional[str] = Field(None, max_length=100)
    sync_enabled: bool = True
    color: Optional[str] = Field(None, max_length=7, pattern=r"^#[0-9A-Fa-f]{6}$")

class CalendarUpdate(BaseModel):
    provider: Optional[Literal["google", "outlook"]] = None
    external_id: Optional[str] = Field(None, max_length=200)
    name: Optional[str] = Field(None, max_length=100)
    timezone: Optional[str] = Field(None, max_length=100)
    sync_enabled: Optional[bool] = None
    color: Optional[str] = Field(None, max_length=7, pattern=r"^#[0-9A-Fa-f]{6}$")

class CalendarResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    provider: Literal["google", "outlook"]
    external_id: str = Field(max_length=200)
    name: str = Field(max_length=100)
    timezone: Optional[str] = Field(None, max_length=100)
    sync_enabled: bool
    color: Optional[str] = Field(None, max_length=7)
    last_sync: Optional[datetime] = None
    sync_status: Literal["active", "error", "pending"] = "pending"
    created_at: datetime
    updated_at: datetime

# Timezone schema
class TimezoneResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    region: str
    offset: str
    dst_active: bool

# Paginated response schemas
class ConversionsListResponse(BaseModel):
    conversions: List[ConversionResponse]
    total: int
    page: int
    page_size: int

class FavoritesListResponse(BaseModel):
    favorites: List[FavoriteResponse]

class MeetingsListResponse(BaseModel):
    meetings: List[MeetingResponse]
    total: int
    page: int
    page_size: int

class CalendarsListResponse(BaseModel):
    calendars: List[CalendarResponse]

class TimezonesListResponse(BaseModel):
    timezones: List[TimezoneResponse]

class HealthResponse(BaseModel):
    status: str