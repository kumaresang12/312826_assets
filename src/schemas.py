from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Any, Literal
from datetime import datetime


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Document Schemas
class DocumentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    filename: str = Field(..., max_length=255)
    content_base64: str
    document_type: Literal["invoice", "receipt", "contract", "form", "report", "other"]
    source: Optional[Literal["upload", "email", "api", "scan"]] = "upload"
    metadata: Optional[dict[str, Any]] = None


class DocumentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    filename: Optional[str] = Field(default=None, max_length=255)
    document_type: Optional[Literal["invoice", "receipt", "contract", "form", "report", "other"]] = None
    metadata: Optional[dict[str, Any]] = None


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    filename: str
    document_type: Literal["invoice", "receipt", "contract", "form", "report", "other"]
    source: Literal["upload", "email", "api", "scan"]
    status: Literal["pending", "processing", "extracted", "validated", "failed"]
    file_size_bytes: int
    mime_type: str
    metadata: Optional[dict[str, Any]] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DocumentResponse]
    meta: PaginationMeta


class ProcessDocumentRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pipeline_id: Optional[str] = None
    priority: Optional[Literal["low", "normal", "high"]] = "normal"


# Extraction Schemas
class ExtractionUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    extracted_data: Optional[dict[str, Any]] = None
    status: Optional[Literal["pending", "completed", "failed", "reviewed"]] = None


class ExtractionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    document_id: str
    pipeline_execution_id: Optional[str] = None
    status: Literal["pending", "completed", "failed", "reviewed"]
    extracted_data: dict[str, Any]
    confidence_score: float
    field_confidences: dict[str, float]
    raw_text: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ExtractionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ExtractionResponse]
    meta: PaginationMeta


# Validation Schemas
class ValidateExtractionRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    rule_ids: Optional[List[str]] = None


class ValidationError(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    rule_id: str
    rule_name: str
    field_name: str
    message: str
    severity: Literal["error", "warning"]


class ValidationResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    extraction_id: str
    is_valid: bool
    errors: List[ValidationError]
    warnings: List[ValidationError]
    rules_executed: int
    created_at: datetime


class ValidationRuleCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    rule_type: Literal["format", "range", "required", "cross_field", "lookup", "custom"]
    field_name: str = Field(..., max_length=100)
    rule_config: dict[str, Any]
    error_message: str = Field(..., max_length=255)
    severity: Optional[Literal["error", "warning"]] = "error"
    priority: Optional[int] = Field(default=50, ge=1, le=100)
    is_active: Optional[bool] = True


class ValidationRuleUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    rule_type: Optional[Literal["format", "range", "required", "cross_field", "lookup", "custom"]] = None
    field_name: Optional[str] = Field(default=None, max_length=100)
    rule_config: Optional[dict[str, Any]] = None
    error_message: Optional[str] = Field(default=None, max_length=255)
    severity: Optional[Literal["error", "warning"]] = None
    priority: Optional[int] = Field(default=None, ge=1, le=100)
    is_active: Optional[bool] = None


class ValidationRuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    rule_type: Literal["format", "range", "required", "cross_field", "lookup", "custom"]
    field_name: str
    rule_config: dict[str, Any]
    error_message: str
    severity: Literal["error", "warning"]
    priority: int
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ValidationRuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ValidationRuleResponse]
    meta: PaginationMeta


# Pipeline Schemas
class PipelineStep(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    step_order: int = Field(..., ge=1)
    agent_id: str
    step_config: Optional[dict[str, Any]] = None
    on_failure: Optional[Literal["stop", "continue", "skip"]] = "stop"


class PipelineCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    document_type: Literal["invoice", "receipt", "contract", "form", "report", "other"]
    steps: List[PipelineStep] = Field(..., min_length=1)
    is_active: Optional[bool] = True
    config: Optional[dict[str, Any]] = None


class PipelineUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    document_type: Optional[Literal["invoice", "receipt", "contract", "form", "report", "other"]] = None
    steps: Optional[List[PipelineStep]] = Field(default=None, min_length=1)
    is_active: Optional[bool] = None
    config: Optional[dict[str, Any]] = None


class PipelineResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    document_type: Literal["invoice", "receipt", "contract", "form", "report", "other"]
    steps: List[PipelineStep]
    is_active: bool
    config: Optional[dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime


class PipelineListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PipelineResponse]
    meta: PaginationMeta


# Pipeline Execution Schemas
class StepResult(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    step_order: int
    agent_id: str
    status: Literal["pending", "running", "completed", "failed", "skipped"]
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    output: Optional[dict[str, Any]] = None
    error_message: Optional[str] = None


class PipelineExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pipeline_id: str
    document_id: str
    status: Literal["queued", "running", "completed", "failed", "cancelled"]
    current_step: Optional[int] = None
    total_steps: int
    step_results: List[StepResult]
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_ms: Optional[int] = None
    created_at: datetime


class PipelineExecutionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PipelineExecutionResponse]
    meta: PaginationMeta


# Agent Schemas
class AgentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    agent_type: Literal["extractor", "validator", "transformer", "router", "notifier"]
    config: dict[str, Any]
    is_active: Optional[bool] = True


class AgentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    agent_type: Optional[Literal["extractor", "validator", "transformer", "router", "notifier"]] = None
    config: Optional[dict[str, Any]] = None
    is_active: Optional[bool] = None


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    agent_type: Literal["extractor", "validator", "transformer", "router", "notifier"]
    config: dict[str, Any]
    is_active: bool
    created_at: datetime
    updated_at: datetime


class AgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentResponse]
    meta: PaginationMeta


class AgentTestRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    test_input: dict[str, Any]


class AgentTestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    success: bool
    output: Optional[dict[str, Any]] = None
    error_message: Optional[str] = None
    execution_time_ms: int


# Integration Schemas
class IntegrationCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    integration_type: Literal["database", "api", "file_storage", "email", "webhook", "erp", "crm"]
    config: dict[str, Any]
    credentials: Optional[dict[str, Any]] = None
    is_active: Optional[bool] = True


class IntegrationUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    integration_type: Optional[Literal["database", "api", "file_storage", "email", "webhook", "erp", "crm"]] = None
    config: Optional[dict[str, Any]] = None
    credentials: Optional[dict[str, Any]] = None
    is_active: Optional[bool] = None


class IntegrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    integration_type: Literal["database", "api", "file_storage", "email", "webhook", "erp", "crm"]
    config: dict[str, Any]
    is_active: bool
    last_tested_at: Optional[datetime] = None
    last_test_status: Optional[Literal["success", "failure"]] = None
    created_at: datetime
    updated_at: datetime


class IntegrationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[IntegrationResponse]
    meta: PaginationMeta


class IntegrationTestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    success: bool
    message: str
    response_time_ms: int
    details: Optional[dict[str, Any]] = None


# Workflow Schemas
class WorkflowStep(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    step_order: int = Field(..., ge=1)
    action_type: Literal["process_document", "validate", "transform", "send_to_integration", "notify", "conditional", "wait"]
    action_config: Optional[dict[str, Any]] = None
    on_failure: Optional[Literal["stop", "continue", "retry"]] = "stop"
    retry_count: Optional[int] = Field(default=0, ge=0, le=5)


class WorkflowCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    trigger_type: Literal["manual", "scheduled", "document_upload", "api_call", "webhook"]
    trigger_config: Optional[dict[str, Any]] = None
    steps: List[WorkflowStep] = Field(..., min_length=1)
    status: Optional[Literal["draft", "active", "paused", "archived"]] = "draft"


class WorkflowUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    trigger_type: Optional[Literal["manual", "scheduled", "document_upload", "api_call", "webhook"]] = None
    trigger_config: Optional[dict[str, Any]] = None
    steps: Optional[List[WorkflowStep]] = Field(default=None, min_length=1)
    status: Optional[Literal["draft", "active", "paused", "archived"]] = None


class WorkflowResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    trigger_type: Literal["manual", "scheduled", "document_upload", "api_call", "webhook"]
    trigger_config: Optional[dict[str, Any]] = None
    steps: List[WorkflowStep]
    status: Literal["draft", "active", "paused", "archived"]
    last_run_at: Optional[datetime] = None
    run_count: int
    created_at: datetime
    updated_at: datetime


class WorkflowListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorkflowResponse]
    meta: PaginationMeta


class WorkflowExecuteRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    input_data: Optional[dict[str, Any]] = None
    document_id: Optional[str] = None


# Workflow Execution Schemas
class WorkflowStepResult(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    step_order: int
    action_type: str
    status: Literal["pending", "running", "completed", "failed", "skipped"]
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    output: Optional[dict[str, Any]] = None
    error_message: Optional[str] = None


class WorkflowExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    workflow_id: str
    status: Literal["queued", "running", "completed", "failed", "cancelled"]
    current_step: Optional[int] = None
    total_steps: int
    step_results: List[WorkflowStepResult]
    input_data: Optional[dict[str, Any]] = None
    output_data: Optional[dict[str, Any]] = None
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime


class WorkflowExecutionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorkflowExecutionResponse]
    meta: PaginationMeta


# Dashboard Schemas
class TrendDataPoint(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: str
    count: int


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    period: Literal["today", "week", "month", "year"]
    documents_processed: int
    documents_pending: int
    documents_failed: int
    extractions_completed: int
    validations_passed: int
    validations_failed: int
    workflows_executed: int
    average_processing_time_ms: int
    average_confidence_score: float
    processing_trend: List[TrendDataPoint]


class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    activity_type: Literal["document_uploaded", "extraction_completed", "validation_completed", "workflow_executed", "pipeline_completed", "error_occurred"]
    entity_type: str
    entity_id: str
    entity_name: str
    status: str
    message: str
    timestamp: datetime


class DashboardActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ActivityItem]


# Configuration Template Schemas
class ConfigurationTemplateCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    template_type: Literal["pipeline", "agent", "integration", "workflow", "validation"]
    template_data: dict[str, Any]


class ConfigurationTemplateUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    template_type: Optional[Literal["pipeline", "agent", "integration", "workflow", "validation"]] = None
    template_data: Optional[dict[str, Any]] = None


class ConfigurationTemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    template_type: Literal["pipeline", "agent", "integration", "workflow", "validation"]
    template_data: dict[str, Any]
    created_at: datetime
    updated_at: datetime


class ConfigurationTemplateListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ConfigurationTemplateResponse]
    meta: PaginationMeta