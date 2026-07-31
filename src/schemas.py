from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Health Response
class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    timestamp: datetime
    version: Optional[str] = None


# Client Schemas
class ClientCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    tier: Literal["free", "standard", "premium"]
    scopes: List[Literal["time:read", "time:convert", "admin:manage"]] = Field(
        default=["time:read", "time:convert"]
    )
    contact_email: Optional[str] = Field(default=None, max_length=255)


class ClientUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    tier: Optional[Literal["free", "standard", "premium"]] = None
    scopes: Optional[List[Literal["time:read", "time:convert", "admin:manage"]]] = None
    status: Optional[Literal["active", "suspended", "revoked"]] = None
    contact_email: Optional[str] = Field(default=None, max_length=255)


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    tier: Literal["free", "standard", "premium"]
    status: Literal["active", "suspended", "revoked"]
    scopes: List[Literal["time:read", "time:convert", "admin:manage"]]
    rate_limit: int
    requests_today: int
    contact_email: Optional[str] = None
    last_used_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ClientCreateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_secret: str
    tier: Literal["free", "standard", "premium"]
    status: Literal["active", "suspended", "revoked"]
    scopes: List[Literal["time:read", "time:convert", "admin:manage"]]
    rate_limit: int
    created_at: datetime


class SecretRegenerateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_secret: str
    regenerated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Conversion Schemas
class ConvertRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    datetime: str
    source_timezone: str = Field(..., max_length=100)
    target_timezone: str = Field(..., max_length=100)


class ConvertResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    source_datetime: str
    source_timezone: str
    target_datetime: str
    target_timezone: str
    utc_offset_source: str
    utc_offset_target: str
    is_dst_source: bool
    is_dst_target: bool


class BatchConvertRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    conversions: List[ConvertRequest] = Field(..., min_length=1, max_length=100)


class BatchConvertResultItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    index: int
    success: bool
    result: Optional[ConvertResponse] = None
    error: Optional[str] = None


class BatchConvertResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    results: List[BatchConvertResultItem]
    total: int
    successful: int
    failed: int


# Timezone Schemas
class TimezoneInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str
    region: str
    utc_offset: str
    has_dst: bool


class TimezoneListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    timezones: List[TimezoneInfo]
    total: int


class TimezoneDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str
    region: str
    utc_offset: str
    utc_offset_seconds: int
    has_dst: bool
    dst_offset: Optional[str] = None
    dst_start: Optional[str] = None
    dst_end: Optional[str] = None
    current_time: str
    is_dst_active: bool
    abbreviation: Optional[str] = None


class CurrentTimeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    timezone: str
    datetime: str
    utc_offset: str
    is_dst: bool
    unix_timestamp: int
    day_of_week: Optional[str] = None
    week_number: Optional[int] = None


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: Optional[str] = None
    client_name: Optional[str] = None
    action: Literal[
        "token_issued",
        "token_refreshed",
        "token_revoked",
        "conversion",
        "batch_conversion",
        "client_created",
        "client_updated",
        "client_deleted",
    ]
    status: Literal["success", "failure"]
    ip_address: str
    user_agent: Optional[str] = None
    request_details: Optional[dict[str, Any]] = None
    response_time_ms: Optional[int] = None
    error_message: Optional[str] = None
    timestamp: datetime


class AuditLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int