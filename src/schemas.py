from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Application Schemas
class ApplicationBase(BaseModel):
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    tier: int = Field(..., ge=1, le=5)
    migration_strategy: Literal["refactor", "replatform", "rehost"]
    wave: int = Field(..., ge=1, le=5)
    data_size_gb: Optional[float] = Field(default=0, ge=0)
    target_service: str = Field(..., max_length=100)
    owner: str = Field(..., max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ApplicationCreate(ApplicationBase):
    pass


class ApplicationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    tier: Optional[int] = Field(default=None, ge=1, le=5)
    migration_strategy: Optional[Literal["refactor", "replatform", "rehost"]] = None
    status: Optional[Literal["pending", "in_progress", "migrated", "validated", "failed"]] = None
    wave: Optional[int] = Field(default=None, ge=1, le=5)
    data_size_gb: Optional[float] = Field(default=None, ge=0)
    target_service: Optional[str] = Field(default=None, max_length=100)
    owner: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ApplicationResponse(ApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    status: Literal["pending", "in_progress", "migrated", "validated", "failed"]
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Migration Schemas
class MigrationBase(BaseModel):
    application_id: str
    task_name: str = Field(..., max_length=200)
    task_type: Literal["database", "cache", "messaging", "search", "compute", "storage"]
    source_system: str = Field(..., max_length=150)
    target_system: str = Field(..., max_length=150)
    data_transferred_gb: Optional[float] = Field(default=0, ge=0)


class MigrationCreate(MigrationBase):
    pass


class MigrationUpdate(BaseModel):
    task_name: Optional[str] = Field(default=None, max_length=200)
    status: Optional[Literal["pending", "in_progress", "completed", "failed", "rollback"]] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    data_transferred_gb: Optional[float] = Field(default=None, ge=0)
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    error_message: Optional[str] = Field(default=None, max_length=2000)


class MigrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    application_id: str
    task_name: str
    task_type: Literal["database", "cache", "messaging", "search", "compute", "storage"]
    status: Literal["pending", "in_progress", "completed", "failed", "rollback"]
    progress_percent: int
    source_system: str
    target_system: str
    data_transferred_gb: float
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MigrationListResponse(BaseModel):
    items: List[MigrationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Validation Schemas
class ValidationBase(BaseModel):
    application_id: str
    validation_name: str = Field(..., max_length=200)
    validation_type: Literal["data_consistency", "performance", "security", "functional"]
    source_row_count: Optional[int] = Field(default=None, ge=0)
    target_row_count: Optional[int] = Field(default=None, ge=0)
    checksum_match: Optional[bool] = None
    execution_time_ms: Optional[int] = Field(default=None, ge=0)
    details: Optional[str] = Field(default=None, max_length=5000)


class ValidationCreate(ValidationBase):
    pass


class ValidationUpdate(BaseModel):
    validation_name: Optional[str] = Field(default=None, max_length=200)
    validation_type: Optional[Literal["data_consistency", "performance", "security", "functional"]] = None
    result: Optional[Literal["pass", "fail", "warning", "pending"]] = None
    source_row_count: Optional[int] = Field(default=None, ge=0)
    target_row_count: Optional[int] = Field(default=None, ge=0)
    checksum_match: Optional[bool] = None
    execution_time_ms: Optional[int] = Field(default=None, ge=0)
    details: Optional[str] = Field(default=None, max_length=5000)
    executed_at: Optional[datetime] = None


class ValidationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    application_id: str
    validation_name: str
    validation_type: Literal["data_consistency", "performance", "security", "functional"]
    result: Literal["pass", "fail", "warning", "pending"]
    source_row_count: Optional[int] = None
    target_row_count: Optional[int] = None
    checksum_match: Optional[bool] = None
    execution_time_ms: Optional[int] = None
    details: Optional[str] = None
    executed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ValidationListResponse(BaseModel):
    items: List[ValidationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class ApplicationsByStatus(BaseModel):
    pending: int = 0
    in_progress: int = 0
    migrated: int = 0
    validated: int = 0
    failed: int = 0


class ApplicationsByTier(BaseModel):
    tier_1: int = 0
    tier_2: int = 0
    tier_3: int = 0
    tier_4: int = 0
    tier_5: int = 0


class DashboardSummary(BaseModel):
    total_applications: int
    applications_by_status: ApplicationsByStatus
    applications_by_tier: ApplicationsByTier
    total_data_size_gb: float
    data_migrated_gb: float
    active_migrations: int
    validations_passed: int
    validations_failed: int