from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class LocationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    city: str = Field(..., min_length=2, max_length=50)
    timezone: str = Field(..., max_length=100)
    label: Optional[str] = Field(default=None, max_length=100)


class LocationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    city: Optional[str] = Field(default=None, min_length=2, max_length=50)
    timezone: Optional[str] = Field(default=None, max_length=100)
    label: Optional[str] = Field(default=None, max_length=100)


class LocationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    city: str
    timezone: str
    label: Optional[str] = None
    utc_offset: str
    is_dst: bool
    created_at: datetime
    updated_at: datetime


class LocationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LocationResponse]
    total: int


class BulkImportRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    format: Literal["csv", "json"]
    data: str


class BulkImportError(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    row: int
    message: str


class BulkImportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    imported_count: int
    skipped_count: int
    errors: List[BulkImportError]


class ImportValidationError(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    row: int
    field: Optional[str] = None
    message: str


class ImportValidationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    valid: bool
    total_rows: int
    valid_rows: int
    invalid_rows: int
    preview: List[LocationCreate]
    errors: List[ImportValidationError]


class TimezoneListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    timezones: List[str]


class AdminLoginRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    password: str = Field(..., min_length=1, max_length=128)


class AdminLoginResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str
    expires_at: datetime


class AdminLogoutResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str


class AdminSessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    authenticated: bool
    expires_at: Optional[datetime] = None


class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    action_type: Literal["create", "update", "delete", "bulk_import", "login", "logout"]
    entity_type: str
    entity_name: Optional[str] = None
    ip_address: str
    details: Optional[str] = None
    created_at: datetime


class AuditLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditLogResponse]
    total: int


class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    timestamp: datetime