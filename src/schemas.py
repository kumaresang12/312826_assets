from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Pipeline Schemas
class PipelineBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    source_type: Literal["sql_server", "oracle"]
    source_connection_string: str = Field(..., max_length=500)
    target_collection: Literal["customers", "products", "orders", "inventory"]
    sync_mode: Literal["full", "incremental", "dual_write"]
    schedule_cron: Optional[str] = Field(None, max_length=100)


class PipelineCreate(PipelineBase):
    pass


class PipelineUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    source_connection_string: Optional[str] = Field(None, max_length=500)
    status: Optional[Literal["active", "paused"]] = None
    sync_mode: Optional[Literal["full", "incremental", "dual_write"]] = None
    schedule_cron: Optional[str] = Field(None, max_length=100)


class PipelineResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    source_type: Literal["sql_server", "oracle"]
    source_connection_string: str
    target_collection: Literal["customers", "products", "orders", "inventory"]
    status: Literal["active", "paused", "error", "completed"]
    sync_mode: Literal["full", "incremental", "dual_write"]
    schedule_cron: Optional[str] = None
    last_run_at: Optional[datetime] = None
    records_synced: int = 0
    error_count: int = 0
    created_at: datetime
    updated_at: datetime


class PipelineListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PipelineResponse]
    total: int
    page: int
    page_size: int


# Execution Schemas
class ExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pipeline_id: str
    pipeline_name: Optional[str] = None
    status: Literal["running", "completed", "failed", "cancelled"]
    started_at: datetime
    ended_at: Optional[datetime] = None
    records_processed: int = 0
    records_failed: int = 0
    error_message: Optional[str] = None
    duration_seconds: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class ExecutionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ExecutionResponse]
    total: int
    page: int
    page_size: int


# TransformationRule Schemas
class TransformationRuleBase(BaseModel):
    pipeline_id: str
    name: str = Field(..., max_length=255)
    rule_type: Literal["field_mapping", "data_conversion", "embedding", "denormalization"]
    source_field: str = Field(..., max_length=255)
    target_field: str = Field(..., max_length=255)
    transformation_expression: Optional[str] = Field(None, max_length=1000)
    is_active: bool = True
    execution_order: int = Field(0, ge=0)


class TransformationRuleCreate(TransformationRuleBase):
    pass


class TransformationRuleUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    source_field: Optional[str] = Field(None, max_length=255)
    target_field: Optional[str] = Field(None, max_length=255)
    transformation_expression: Optional[str] = Field(None, max_length=1000)
    is_active: Optional[bool] = None
    execution_order: Optional[int] = Field(None, ge=0)


class TransformationRuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pipeline_id: str
    name: str
    rule_type: Literal["field_mapping", "data_conversion", "embedding", "denormalization"]
    source_field: str
    target_field: str
    transformation_expression: Optional[str] = None
    is_active: bool
    execution_order: int
    created_at: datetime
    updated_at: datetime


class TransformationRuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TransformationRuleResponse]
    total: int
    page: int
    page_size: int


# ValidationResult Schemas
class ValidationResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    execution_id: str
    validation_type: Literal["row_count", "checksum", "referential_integrity", "schema_validation"]
    status: Literal["passed", "failed", "warning"]
    source_value: str
    target_value: str
    discrepancy_details: Optional[str] = None
    validated_at: datetime
    created_at: datetime


class ValidationResultListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ValidationResultResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_pipelines: int = 0
    active_pipelines: int = 0
    pipelines_with_errors: int = 0
    total_executions_today: int = 0
    successful_executions_today: int = 0
    failed_executions_today: int = 0
    total_records_synced: int = 0
    validation_pass_rate: float = 0.0
    recent_executions: List[ExecutionResponse] = []