from datetime import datetime
from typing import Optional, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class TimezoneResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    timezone_id: str
    display_name: str
    region: str
    city: str
    abbreviation: str
    utc_offset: str
    utc_offset_minutes: int


class TimezoneDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    timezone_id: str
    display_name: str
    region: str
    city: str
    abbreviation: str
    utc_offset: str
    utc_offset_minutes: int
    is_dst_active: bool
    dst_start: Optional[datetime] = None
    dst_end: Optional[datetime] = None
    next_transition: Optional[datetime] = None
    next_transition_type: Optional[Literal["spring_forward", "fall_back"]] = None


class ConversionRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    input_datetime: str = Field(..., max_length=25)
    source_timezone: str = Field(..., max_length=100)
    target_timezone: str = Field(..., max_length=100)
    session_id: str
    dst_resolution: Optional[Literal["earlier", "later"]] = None


class ConversionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    input_datetime: str
    input_datetime_iso: datetime
    source_timezone: str
    source_abbreviation: str
    source_utc_offset: str
    target_timezone: str
    target_abbreviation: str
    target_utc_offset: str
    converted_datetime: str
    converted_datetime_iso: datetime
    time_difference: str
    time_difference_minutes: int
    dst_warning: Optional[str] = None
    dst_type: Literal["none", "gap", "overlap"]
    session_id: str
    created_at: datetime


class ConversionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ConversionResponse]
    total: int
    page: int
    page_size: int


class TimezoneListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[TimezoneResponse]
    total: int


class FavoriteRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    timezone_id: str = Field(..., max_length=100)
    session_id: str
    custom_label: Optional[str] = Field(default=None, max_length=50)
    display_order: int = Field(default=0, ge=0)


class FavoriteUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    custom_label: Optional[str] = Field(default=None, max_length=50)
    display_order: Optional[int] = Field(default=None, ge=0)


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    timezone_id: str
    display_name: str
    custom_label: Optional[str] = None
    region: str
    city: str
    abbreviation: str
    utc_offset: str
    display_order: int
    session_id: str
    created_at: datetime
    updated_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[FavoriteResponse]
    total: int