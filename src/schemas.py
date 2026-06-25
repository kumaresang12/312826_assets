from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


# Enums as Literals
SourceSystem = Literal["SAP_ERP", "WMS", "PIM", "SUPPLIER_PORTAL", "MARKETPLACE"]
JobType = Literal["CATALOG", "INVENTORY"]
SyncJobStatus = Literal["PENDING", "RUNNING", "COMPLETED", "FAILED", "CANCELLED"]
ExceptionType = Literal["DATA_MISMATCH", "MISSING_RECORD", "DUPLICATE", "VALIDATION_ERROR", "SYNC_FAILURE"]
Severity = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]
ExceptionStatus = Literal["OPEN", "UNDER_REVIEW", "APPROVED", "REJECTED", "AUTO_RESOLVED"]
EntityType = Literal["SYNC_JOB", "EXCEPTION", "PRODUCT", "INVENTORY"]
AuditAction = Literal["CREATE", "UPDATE", "DELETE", "APPROVE", "REJECT", "TRIGGER"]


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# SyncJob Schemas
class SyncJobBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    source_system: SourceSystem
    job_type: JobType


class SyncJobCreate(SyncJobBase):
    schedule_cron: Optional[str] = Field(default=None, max_length=50)


class SyncJobUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["PENDING", "CANCELLED"]] = None
    schedule_cron: Optional[str] = Field(default=None, max_length=50)


class SyncJobResponse(SyncJobBase):
    id: str
    job_number: str
    status: SyncJobStatus
    schedule_cron: Optional[str] = None
    last_run_at: Optional[datetime] = None
    next_run_at: Optional[datetime] = None
    records_processed: int = 0
    records_failed: int = 0
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class SyncJobListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[SyncJobResponse]
    total: int
    page: int
    page_size: int


# Exception Schemas
class ExceptionBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    exception_type: ExceptionType
    severity: Severity
    source_system: SourceSystem
    description: str = Field(..., max_length=1000)


class ExceptionCreate(ExceptionBase):
    sync_job_id: Optional[str] = None
    affected_sku: Optional[str] = Field(default=None, max_length=50)
    source_value: Optional[str] = Field(default=None, max_length=500)
    target_value: Optional[str] = Field(default=None, max_length=500)


class ExceptionUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    severity: Optional[Severity] = None
    status: Optional[Literal["OPEN", "UNDER_REVIEW"]] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=1000)


class ExceptionApproval(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    resolved_by: str = Field(..., max_length=100)
    resolution_notes: str = Field(..., max_length=1000)


class ExceptionRejection(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    resolved_by: str = Field(..., max_length=100)
    resolution_notes: str = Field(..., max_length=1000)


class ExceptionResponse(ExceptionBase):
    id: str
    exception_number: str
    sync_job_id: Optional[str] = None
    status: ExceptionStatus
    affected_sku: Optional[str] = None
    source_value: Optional[str] = None
    target_value: Optional[str] = None
    resolution_notes: Optional[str] = None
    resolved_by: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ExceptionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ExceptionResponse]
    total: int
    page: int
    page_size: int


# AuditLog Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: EntityType
    entity_id: str
    action: AuditAction
    performed_by: str
    old_values: Optional[dict[str, Any]] = None
    new_values: Optional[dict[str, Any]] = None
    ip_address: Optional[str] = None
    created_at: datetime


class AuditLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int


# Dashboard Summary
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_sync_jobs: int = 0
    running_jobs: int = 0
    failed_jobs_today: int = 0
    open_exceptions: int = 0
    critical_exceptions: int = 0
    exceptions_resolved_today: int = 0
    records_synced_today: int = 0
    last_updated_at: datetime