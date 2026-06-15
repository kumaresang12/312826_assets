from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Document Schemas
class DocumentCreateRequest(BaseModel):
    filename: str = Field(..., max_length=255)
    content_base64: str
    document_type: Literal["invoice", "receipt", "contract", "form", "report", "other"]
    mime_type: Optional[str] = Field(default=None, max_length=100)
    metadata: Optional[dict[str, Any]] = None


class DocumentUpdateRequest(BaseModel):
    filename: Optional[str] = Field(default=None, max_length=255)
    document_type: Optional[Literal["invoice", "receipt", "contract", "form", "report", "other"]] = None
    metadata: Optional[dict[str, Any]] = None


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    filename: str
    document_type: Literal["invoice", "receipt", "contract", "form", "report", "other"]
    mime_type: Optional[str] = None
    file_size_bytes: int
    status: Literal["pending", "processing", "extracted", "validated", "failed"]
    metadata: Optional[dict[str, Any]] = None
    storage_path: str
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Extraction Job Schemas
class ExtractionOptionsRequest(BaseModel):
    agent_id: Optional[str] = None
    configuration_id: Optional[str] = None
    priority: Optional[Literal["low", "normal", "high"]] = "normal"
    options: Optional[dict[str, Any]] = None


class ExtractionJobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    document_id: str
    agent_id: Optional[str] = None
    configuration_id: Optional[str] = None
    status: Literal["queued", "running", "completed", "failed"]
    priority: Literal["low", "normal", "high"]
    progress_percent: int
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ExtractionJobListResponse(BaseModel):
    items: List[ExtractionJobResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Extracted Data Schemas
class ExtractedDataResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    document_id: str
    job_id: str
    field_name: str
    field_value: str
    field_type: Literal["text", "number", "date", "currency", "boolean", "array", "object"]
    confidence_score: float
    bounding_box: Optional[dict[str, Any]] = None
    validation_status: Literal["pending", "valid", "invalid", "needs_review"]
    is_manually_corrected: bool
    original_value: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ExtractedDataUpdateRequest(BaseModel):
    field_value: Optional[str] = None
    validation_status: Optional[Literal["pending", "valid", "invalid", "needs_review"]] = None


class ExtractedDataListResponse(BaseModel):
    items: List[ExtractedDataResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Validation Rule Schemas
class ValidationRuleCreateRequest(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    rule_type: Literal["regex", "range", "lookup", "custom", "required", "format"]
    field_name: str = Field(..., max_length=100)
    rule_definition: dict[str, Any]
    error_message: str = Field(..., max_length=255)
    priority: int = Field(default=50, ge=1, le=100)
    is_active: bool = True


class ValidationRuleUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    rule_type: Optional[Literal["regex", "range", "lookup", "custom", "required", "format"]] = None
    field_name: Optional[str] = Field(default=None, max_length=100)
    rule_definition: Optional[dict[str, Any]] = None
    error_message: Optional[str] = Field(default=None, max_length=255)
    priority: Optional[int] = Field(default=None, ge=1, le=100)
    is_active: Optional[bool] = None


class ValidationRuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    rule_type: Literal["regex", "range", "lookup", "custom", "required", "format"]
    field_name: str
    rule_definition: dict[str, Any]
    error_message: str
    priority: int
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ValidationRuleListResponse(BaseModel):
    items: List[ValidationRuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Validation Result Schemas
class ValidationResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    extracted_data_id: str
    rule_id: str
    is_valid: bool
    error_message: Optional[str] = None
    validated_value: str
    created_at: datetime


class ValidationResultListResponse(BaseModel):
    items: List[ValidationResultResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Workflow Step Schema
class WorkflowStep(BaseModel):
    step_order: int = Field(..., ge=1)
    step_type: Literal["extract", "validate", "transform", "load", "notify", "condition"]
    action: str = Field(..., max_length=100)
    config: Optional[dict[str, Any]] = None
    on_failure: Literal["stop", "continue", "retry"] = "stop"


# Workflow Schemas
class WorkflowCreateRequest(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    trigger_type: Literal["manual", "scheduled", "on_extraction", "on_validation"]
    trigger_config: Optional[dict[str, Any]] = None
    steps: List[WorkflowStep]
    status: Optional[Literal["draft", "active", "paused", "archived"]] = "draft"


class WorkflowUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    trigger_type: Optional[Literal["manual", "scheduled", "on_extraction", "on_validation"]] = None
    trigger_config: Optional[dict[str, Any]] = None
    steps: Optional[List[WorkflowStep]] = None
    status: Optional[Literal["draft", "active", "paused", "archived"]] = None


class WorkflowResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    trigger_type: Literal["manual", "scheduled", "on_extraction", "on_validation"]
    trigger_config: Optional[dict[str, Any]] = None
    steps: List[WorkflowStep]
    status: Literal["draft", "active", "paused", "archived"]
    last_run_at: Optional[datetime] = None
    run_count: int
    created_at: datetime
    updated_at: datetime


class WorkflowListResponse(BaseModel):
    items: List[WorkflowResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Workflow Execution Schemas
class WorkflowExecuteRequest(BaseModel):
    document_ids: Optional[List[str]] = None
    parameters: Optional[dict[str, Any]] = None


class WorkflowExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    workflow_id: str
    status: Literal["pending", "running", "completed", "failed", "cancelled"]
    current_step: int
    total_steps: int
    input_parameters: Optional[dict[str, Any]] = None
    output_data: Optional[dict[str, Any]] = None
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class WorkflowExecutionListResponse(BaseModel):
    items: List[WorkflowExecutionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Agent Schemas
class AgentCreateRequest(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    agent_type: Literal["extractor", "validator", "transformer", "loader"]
    version: Optional[str] = Field(default=None, max_length=50)
    capabilities: Optional[List[str]] = None
    configuration: Optional[dict[str, Any]] = None
    status: Optional[Literal["active", "inactive", "error"]] = "active"


class AgentUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    version: Optional[str] = Field(default=None, max_length=50)
    capabilities: Optional[List[str]] = None
    configuration: Optional[dict[str, Any]] = None
    status: Optional[Literal["active", "inactive", "error"]] = None


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    agent_type: Literal["extractor", "validator", "transformer", "loader"]
    version: Optional[str] = None
    capabilities: Optional[List[str]] = None
    configuration: Optional[dict[str, Any]] = None
    status: Literal["active", "inactive", "error"]
    last_heartbeat_at: Optional[datetime] = None
    jobs_processed: int
    created_at: datetime
    updated_at: datetime


class AgentListResponse(BaseModel):
    items: List[AgentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Configuration Schemas
class ConfigurationCreateRequest(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    config_type: Literal["extraction", "validation", "workflow", "integration"]
    config_data: dict[str, Any]
    is_active: bool = True


class ConfigurationUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    config_data: Optional[dict[str, Any]] = None
    is_active: Optional[bool] = None


class ConfigurationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    config_type: Literal["extraction", "validation", "workflow", "integration"]
    config_data: dict[str, Any]
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ConfigurationListResponse(BaseModel):
    items: List[ConfigurationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Integration Schemas
class IntegrationCreateRequest(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    integration_type: Literal["database", "api", "file_storage", "message_queue", "webhook"]
    connection_config: dict[str, Any]
    credentials: Optional[dict[str, Any]] = None


class IntegrationUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    connection_config: Optional[dict[str, Any]] = None
    credentials: Optional[dict[str, Any]] = None


class IntegrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    integration_type: Literal["database", "api", "file_storage", "message_queue", "webhook"]
    connection_config: dict[str, Any]
    status: Literal["connected", "disconnected", "error"]
    last_connected_at: Optional[datetime] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class IntegrationListResponse(BaseModel):
    items: List[IntegrationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class IntegrationTestResponse(BaseModel):
    success: bool
    message: str
    latency_ms: int
    tested_at: datetime


# Dashboard Schemas
class TrendDataPoint(BaseModel):
    date: date
    count: int


class DashboardStatsResponse(BaseModel):
    total_documents: int
    documents_processed: int
    documents_pending: int
    documents_failed: int
    extraction_jobs_running: int
    extraction_jobs_completed: int
    validation_success_rate: float
    active_workflows: int
    active_agents: int
    connected_integrations: int
    processing_trend: List[TrendDataPoint]


# Activity Schemas
class ActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    activity_type: Literal[
        "document_uploaded",
        "extraction_started",
        "extraction_completed",
        "validation_completed",
        "workflow_executed",
        "agent_registered",
        "integration_connected",
    ]
    entity_type: str
    entity_id: str
    entity_name: str
    description: str
    created_at: datetime


class ActivityListResponse(BaseModel):
    items: List[ActivityResponse]