"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Pipeline Schemas
class PipelineBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    source_type: Literal["sql_server", "oracle"]
    source_connection_string: str = Field(..., max_length=500)
    source_table: Optional[str] = Field(default=None, max_length=200)
    target_collection: Literal["customers", "products", "orders", "inventory"]
    sync_interval_minutes: int = Field(default=60, ge=1, le=1440)
    batch_size: int = Field(default=1000, ge=100, le=10000)
    enable_dual_write: bool = Field(default=True)


class PipelineCreate(PipelineBase):
    pass


class PipelineUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    source_connection_string: Optional[str] = Field(default=None, max_length=500)
    source_table: Optional[str] = Field(default=None, max_length=200)
    sync_interval_minutes: Optional[int] = Field(default=None, ge=1, le=1440)
    batch_size: Optional[int] = Field(default=None, ge=100, le=10000)
    enable_dual_write: Optional[bool] = None


class PipelineResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    source_type: Literal["sql_server", "oracle"]
    source_connection_string: str
    source_table: Optional[str] = None
    target_collection: Literal["customers", "products", "orders", "inventory"]
    status: Literal["active", "paused", "error", "completed"]
    sync_interval_minutes: int
    batch_size: int
    enable_dual_write: bool
    last_sync_at: Optional[datetime] = None
    records_synced: int
    created_at: datetime
    updated_at: datetime


class PipelineListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PipelineResponse]
    total: int
    page: int
    page_size: int


# SyncJob Schemas
class SyncJobCreate(BaseModel):
    pipeline_id: str
    job_type: Literal["full_sync", "incremental", "validation", "reconciliation"]


class SyncJobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pipeline_id: str
    pipeline_name: str
    job_type: Literal["full_sync", "incremental", "validation", "reconciliation"]
    status: Literal["pending", "running", "completed", "failed"]
    records_processed: int
    records_failed: int
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_seconds: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class SyncJobListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[SyncJobResponse]
    total: int
    page: int
    page_size: int


# TransformationRule Schemas
class TransformationRuleBase(BaseModel):
    pipeline_id: str
    source_table: Optional[str] = Field(default=None, max_length=200)
    source_field: str = Field(..., max_length=200)
    target_collection: Optional[Literal["customers", "products", "orders", "inventory"]] = None
    target_field: str = Field(..., max_length=200)
    transformation_type: Literal["direct_map", "type_cast", "concatenate", "split", "lookup", "embed_document", "custom_expression"]
    transformation_expression: Optional[str] = Field(default=None, max_length=1000)
    default_value: Optional[str] = Field(default=None, max_length=500)
    is_active: bool = Field(default=True)


class TransformationRuleCreate(TransformationRuleBase):
    pass


class TransformationRuleUpdate(BaseModel):
    source_table: Optional[str] = Field(default=None, max_length=200)
    source_field: Optional[str] = Field(default=None, max_length=200)
    target_field: Optional[str] = Field(default=None, max_length=200)
    transformation_type: Optional[Literal["direct_map", "type_cast", "concatenate", "split", "lookup", "embed_document", "custom_expression"]] = None
    transformation_expression: Optional[str] = Field(default=None, max_length=1000)
    default_value: Optional[str] = Field(default=None, max_length=500)
    is_active: Optional[bool] = None


class TransformationRuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pipeline_id: str
    pipeline_name: str
    source_table: Optional[str] = None
    source_field: str
    target_collection: Optional[Literal["customers", "products", "orders", "inventory"]] = None
    target_field: str
    transformation_type: Literal["direct_map", "type_cast", "concatenate", "split", "lookup", "embed_document", "custom_expression"]
    transformation_expression: Optional[str] = None
    default_value: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class TransformationRuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TransformationRuleResponse]
    total: int
    page: int
    page_size: int


# ErrorLog Schemas
class ErrorLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pipeline_id: Optional[str] = None
    pipeline_name: Optional[str] = None
    job_id: Optional[str] = None
    severity: Literal["warning", "error", "critical"]
    error_code: str
    error_message: str
    source_record_id: Optional[str] = None
    stack_trace: Optional[str] = None
    is_resolved: bool
    resolution_notes: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime


class ErrorLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ErrorLogResponse]
    total: int
    page: int
    page_size: int


class ResolveErrorLogRequest(BaseModel):
    resolution_notes: str = Field(..., max_length=1000)


# Dashboard Stats
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_pipelines: int
    active_pipelines: int
    paused_pipelines: int
    error_pipelines: int
    total_sync_jobs_today: int
    completed_jobs_today: int
    failed_jobs_today: int
    total_records_synced: int
    unresolved_errors: int
    recent_jobs: List[SyncJobResponse]