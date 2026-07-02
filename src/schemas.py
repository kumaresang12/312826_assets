from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Pipeline schemas
class PipelineBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    source_type: Literal["sql_server", "oracle"]
    source_connection_string: str = Field(max_length=500)
    target_collection: Literal["customers", "products", "orders", "inventory"]
    sync_mode: Literal["full", "incremental", "dual_write"]
    schedule_cron: Optional[str] = Field(default=None, max_length=100)


class PipelineCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    source_type: Literal["sql_server", "oracle"]
    source_connection_string: str = Field(max_length=500)
    target_collection: Literal["customers", "products", "orders", "inventory"]
    sync_mode: Literal["full", "incremental", "dual_write"]
    schedule_cron: Optional[str] = Field(default=None, max_length=100)


class PipelineUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    source_connection_string: Optional[str] = Field(default=None, max_length=500)
    sync_mode: Optional[Literal["full", "incremental", "dual_write"]] = None
    schedule_cron: Optional[str] = Field(default=None, max_length=100)


class PipelineResponse(PipelineBase):
    id: str
    status: Literal["active", "paused", "error", "completed"]
    last_run_at: Optional[datetime] = None
    records_synced: int
    error_count: int
    created_at: datetime
    updated_at: datetime


class PipelineListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PipelineResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Execution schemas
class ExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    execution_number: str
    pipeline_id: str
    pipeline_name: Optional[str] = None
    status: Literal["running", "completed", "failed", "cancelled"]
    started_at: datetime
    completed_at: Optional[datetime] = None
    records_extracted: int
    records_transformed: int
    records_loaded: int
    records_failed: int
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
    total_pages: int


# TransformationRule schemas
class TransformationRuleBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    target_collection: Literal["customers", "products", "orders", "inventory"]
    rule_type: Literal["field_mapping", "type_conversion", "denormalization", "embedding", "aggregation"]
    source_field: str = Field(max_length=255)
    target_field: str = Field(max_length=255)
    transformation_expression: Optional[str] = Field(default=None, max_length=2000)
    priority: int = Field(ge=1, le=100)
    is_active: bool = True


class TransformationRuleCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    target_collection: Literal["customers", "products", "orders", "inventory"]
    rule_type: Literal["field_mapping", "type_conversion", "denormalization", "embedding", "aggregation"]
    source_field: str = Field(max_length=255)
    target_field: str = Field(max_length=255)
    transformation_expression: Optional[str] = Field(default=None, max_length=2000)
    priority: int = Field(ge=1, le=100)
    is_active: bool = True


class TransformationRuleUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    source_field: Optional[str] = Field(default=None, max_length=255)
    target_field: Optional[str] = Field(default=None, max_length=255)
    transformation_expression: Optional[str] = Field(default=None, max_length=2000)
    priority: Optional[int] = Field(default=None, ge=1, le=100)
    is_active: Optional[bool] = None


class TransformationRuleResponse(TransformationRuleBase):
    id: str
    created_at: datetime
    updated_at: datetime


class TransformationRuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TransformationRuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# ValidationResult schemas
class ValidationResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    execution_id: str
    execution_number: Optional[str] = None
    validation_type: Literal["row_count", "checksum", "referential_integrity", "schema_validation"]
    target_collection: Literal["customers", "products", "orders", "inventory"]
    status: Literal["passed", "failed", "warning"]
    source_value: Optional[str] = None
    target_value: Optional[str] = None
    discrepancy_count: int
    details: Optional[str] = None
    validated_at: datetime
    created_at: datetime


class ValidationResultListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ValidationResultResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_pipelines: int
    active_pipelines: int
    paused_pipelines: int
    error_pipelines: int
    total_executions_today: int
    successful_executions_today: int
    failed_executions_today: int
    total_records_synced_today: int
    validation_pass_rate: float
    recent_executions: List[ExecutionResponse]