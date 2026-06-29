from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Dataset Schemas
class DatasetBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    data_source: Literal["php_legacy", "django_new", "dual_write"]
    schema_definition: str
    freshness_threshold_minutes: int = Field(default=5, ge=1, le=1440)
    enable_temporal_tracking: bool = True
    enable_immutable_layers: bool = True


class DatasetCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    data_source: Literal["php_legacy", "django_new", "dual_write"]
    schema_definition: str
    freshness_threshold_minutes: int = Field(default=5, ge=1, le=1440)
    enable_temporal_tracking: bool = True
    enable_immutable_layers: bool = True


class DatasetUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["draft", "active", "deprecated", "archived"]] = None
    freshness_threshold_minutes: Optional[int] = Field(default=None, ge=1, le=1440)
    enable_temporal_tracking: Optional[bool] = None
    enable_immutable_layers: Optional[bool] = None


class DatasetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    data_source: Literal["php_legacy", "django_new", "dual_write"]
    status: Literal["draft", "active", "deprecated", "archived"]
    schema_definition: str
    freshness_threshold_minutes: int
    enable_temporal_tracking: bool
    enable_immutable_layers: bool
    record_count: int
    last_sync_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Validation Schemas
class ValidationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    dataset_id: str
    validation_type: Literal["schema", "freshness", "completeness", "accuracy", "consistency"]
    parameters: str = "{}"


class ValidationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    dataset_id: str
    dataset_name: str
    validation_type: Literal["schema", "freshness", "completeness", "accuracy", "consistency"]
    result: Literal["passed", "failed", "warning", "skipped"]
    score: Optional[float] = Field(default=None, ge=0, le=100)
    records_checked: int
    records_failed: int
    error_details: Optional[str] = None
    parameters: Optional[str] = None
    executed_at: datetime
    duration_ms: Optional[int] = None
    created_at: datetime


# Reconciliation Schemas
class ReconciliationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    dataset_id: str
    sample_size: int = Field(default=10000, ge=100, le=1000000)
    comparison_fields: str = "[]"


class ReconciliationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    dataset_id: str
    dataset_name: str
    status: Literal["pending", "running", "completed", "failed"]
    php_record_count: int
    django_record_count: int
    matched_count: int
    mismatched_count: int
    missing_in_php_count: int
    missing_in_django_count: int
    match_rate: Optional[float] = Field(default=None, ge=0, le=100)
    meets_threshold: Optional[bool] = None
    sample_size: int
    comparison_fields: Optional[str] = None
    error_message: Optional[str] = None
    started_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime


# Paginated List Responses
class DatasetListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DatasetResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ValidationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ValidationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ReconciliationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ReconciliationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_datasets: int
    active_datasets: int
    total_validations_today: int
    validations_passed_today: int
    validations_failed_today: int
    total_reconciliations_today: int
    avg_match_rate: Optional[float] = None
    datasets_below_threshold: int
    recent_validations: List[ValidationResponse]
    recent_reconciliations: List[ReconciliationResponse]


# Health Response
class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    timestamp: datetime