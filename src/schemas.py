from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Forecast Schemas
class ForecastBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    business_unit: str = Field(..., max_length=100)
    forecast_date: date
    target_value: float = Field(..., ge=0)
    currency: str = Field(default="USD", max_length=3)


class ForecastCreate(ForecastBase):
    pass


class ForecastUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    business_unit: Optional[str] = Field(default=None, max_length=100)
    forecast_date: Optional[date] = None
    target_value: Optional[float] = Field(default=None, ge=0)
    currency: Optional[str] = Field(default=None, max_length=3)
    status: Optional[Literal["draft", "in_review", "approved", "archived"]] = None


class ForecastResponse(ForecastBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    forecast_number: str
    status: Literal["draft", "in_review", "approved", "archived"]
    version_count: int
    created_at: datetime
    updated_at: datetime


class ForecastListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ForecastResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# ForecastVersion Schemas
class ForecastVersionBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    predicted_value: float = Field(..., ge=0)
    assumptions: str = Field(..., max_length=5000)
    methodology: Optional[str] = Field(default=None, max_length=1000)
    confidence_level: Optional[int] = Field(default=None, ge=0, le=100)


class ForecastVersionCreate(ForecastVersionBase):
    pass


class ForecastVersionUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    predicted_value: Optional[float] = Field(default=None, ge=0)
    assumptions: Optional[str] = Field(default=None, max_length=5000)
    methodology: Optional[str] = Field(default=None, max_length=1000)
    confidence_level: Optional[int] = Field(default=None, ge=0, le=100)
    is_active: Optional[bool] = None


class ForecastVersionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    forecast_id: str
    version_number: int
    predicted_value: float
    variance: float
    variance_percentage: float
    assumptions: str
    methodology: Optional[str] = None
    confidence_level: Optional[int] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ForecastVersionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ForecastVersionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TestCase Schemas
class TestCaseBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=255)
    test_type: Literal["functional", "technical", "security", "acceptance"]
    description: str = Field(..., max_length=5000)
    expected_result: str = Field(..., max_length=2000)
    forecast_id: Optional[str] = None
    priority: Literal["low", "medium", "high", "critical"] = "medium"


class TestCaseCreate(TestCaseBase):
    pass


class TestCaseUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255)
    test_type: Optional[Literal["functional", "technical", "security", "acceptance"]] = None
    description: Optional[str] = Field(default=None, max_length=5000)
    expected_result: Optional[str] = Field(default=None, max_length=2000)
    forecast_id: Optional[str] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["pending", "in_progress", "passed", "failed"]] = None


class TestCaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    test_case_number: str
    name: str
    test_type: Literal["functional", "technical", "security", "acceptance"]
    description: str
    expected_result: str
    forecast_id: Optional[str] = None
    forecast_name: Optional[str] = None
    priority: Literal["low", "medium", "high", "critical"]
    status: Literal["pending", "in_progress", "passed", "failed"]
    last_executed_at: Optional[datetime] = None
    execution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TestCaseListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestCaseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class TestExecutionCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["passed", "failed"]
    execution_notes: Optional[str] = Field(default=None, max_length=2000)


# Dashboard Schemas
class ForecastsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    draft: int = 0
    in_review: int = 0
    approved: int = 0
    archived: int = 0


class TestCasesByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    passed: int = 0
    failed: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_forecasts: int
    forecasts_by_status: ForecastsByStatus
    total_test_cases: int
    test_cases_by_status: TestCasesByStatus
    test_pass_rate: float
    recent_forecasts: List[ForecastResponse]