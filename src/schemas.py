from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Age Calculation Schemas
class AgeCalculationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    birth_date: datetime
    target_date: Optional[datetime] = None
    include_time: bool = False


class AgeCalculationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    years: int
    months: int
    days: int
    hours: Optional[int] = None
    minutes: Optional[int] = None
    total_days: int
    total_weeks: int
    total_months: int
    birth_date: datetime
    target_date: datetime
    is_leap_year_birthday: bool
    next_birthday: date
    days_until_next_birthday: int


# Anniversary Calculation Schemas
class AnniversaryMilestone(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    number: int
    date: datetime
    is_past: bool
    days_away: Optional[int] = None
    label: Optional[str] = None


class AnniversaryCalculationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    start_date: datetime
    anniversary_type: Literal["yearly", "monthly", "weekly", "daily", "custom"]
    custom_interval_days: Optional[int] = None
    milestone_count: int = Field(default=10, ge=1, le=50)
    reverse_mode: bool = False
    anniversary_number: Optional[int] = None
    reference_date: Optional[datetime] = None


class AnniversaryCalculationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    start_date: datetime
    anniversary_type: Literal["yearly", "monthly", "weekly", "daily", "custom"]
    custom_interval_days: Optional[int] = None
    milestones: List[AnniversaryMilestone]
    next_anniversary: Optional[AnniversaryMilestone] = None
    original_date_calculated: Optional[datetime] = None


# Elapsed Time Calculation Schemas
class ElapsedTimeResult(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    years: int
    months: int
    weeks: int
    days: int
    hours: Optional[int] = None
    minutes: Optional[int] = None
    formatted: Optional[str] = None


class AlternativeFormats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_years: Optional[float] = None
    total_months: Optional[float] = None
    total_weeks: Optional[float] = None
    total_days: Optional[int] = None
    total_hours: Optional[int] = None
    total_minutes: Optional[int] = None


class ElapsedTimeCalculationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    start_date: datetime
    end_date: datetime
    precision: Literal["full", "standard", "days_only", "hours_only", "minutes_only"] = "standard"


class ElapsedTimeCalculationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    start_date: datetime
    end_date: datetime
    precision: Literal["full", "standard", "days_only", "hours_only", "minutes_only"]
    result: ElapsedTimeResult
    alternative_formats: Optional[AlternativeFormats] = None


# Calculation History Schemas
class CalculationHistoryCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    calculation_type: Literal["age", "anniversary", "elapsed"]
    input_parameters: dict[str, Any]
    result_summary: str = Field(max_length=500)
    label: Optional[str] = Field(default=None, max_length=100)


class CalculationHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    calculation_type: Literal["age", "anniversary", "elapsed"]
    input_parameters: dict[str, Any]
    result_summary: str
    label: Optional[str] = None
    created_at: datetime


class CalculationHistoryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CalculationHistoryResponse]
    total: int
    page: int
    page_size: int


# Saved Date Schemas
class SavedDateCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    date: datetime
    category: Literal["birthday", "anniversary", "memorial", "custom"]
    notes: Optional[str] = Field(default=None, max_length=500)
    include_time: bool = False


class SavedDateUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    date: Optional[datetime] = None
    category: Optional[Literal["birthday", "anniversary", "memorial", "custom"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)
    include_time: Optional[bool] = None


class SavedDateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    date: datetime
    category: Literal["birthday", "anniversary", "memorial", "custom"]
    notes: Optional[str] = None
    include_time: bool
    created_at: datetime
    updated_at: datetime


class SavedDateListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[SavedDateResponse]
    total: int
    page: int
    page_size: int


# Share Link Schemas
class ShareLinkCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    calculation_type: Literal["age", "anniversary", "elapsed"]
    parameters: dict[str, Any]


class ShareLinkResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    code: str
    calculation_type: Literal["age", "anniversary", "elapsed"]
    parameters: dict[str, Any]
    share_url: str
    created_at: datetime