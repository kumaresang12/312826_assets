from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Extraction Field Config
class ExtractionFieldConfig(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    field_name: str = Field(..., max_length=100)
    field_type: Literal["string", "number", "date", "boolean", "array", "object"]
    required: bool = False
    description: Optional[str] = Field(default=None, max_length=500)
    extraction_hints: List[str] = []
    default_value: Optional[str] = None


# Pipeline Step
class PipelineStep(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    step_order: int = Field(..., ge=1)
    step_type: Literal["extraction", "validation", "transformation", "entry"]
    agent_id: str
    config_id: Optional[str] = None
    parameters: Optional[dict[str, Any]] = None
    on_failure: Literal["stop", "skip", "retry"] = "stop"
    retry_count: int = Field(default=0, ge=0, le=5)


# Step Result Item
class StepResultItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    step_order: int
    step_type: str
    status: Literal["pending", "running", "completed", "failed", "skipped"]
    output: Optional[dict[str, Any]] = None
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_ms: Optional[int] = None


# Validation Result Item
class ValidationResultItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    rule_id: str
    rule_name: str
    field_path: str
    passed: bool
    severity: Literal["error", "warning", "info"]
    message: str


# Document Schemas
class DocumentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    filename: str = Field(..., max_length=255)
    original_filename: str = Field(..., max_length=255)
    file_path: str = Field(..., max_length=1000)
    file_size: int = Field(..., ge=0)
    mime_type: str = Field(..., max_length=100)
    document_type: Literal["invoice", "receipt", "contract", "form", "report", "other"]
    status: Literal["pending", "processing", "extracted", "validated", "failed"] = "pending"
    metadata: Optional[dict[str, Any]] = None
    extracted_data: Optional[dict[str, Any]] = None
    extraction_confidence: Optional[float] = Field(default=None, ge=0, le=1)
    validation_errors: Optional[List[dict[str, Any]]] = None
    pipeline_config_id: Optional[str] = None


class DocumentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    document_type: Optional[Literal["invoice", "receipt", "contract", "form", "report", "other"]] = None
    metadata: Optional[dict[str, Any]] = None
    extracted_data: Optional[dict[str, Any]] = None


class DocumentResponse(DocumentBase):
    id: str
    created_at: datetime
    updated_at: datetime


# Extraction Job Schemas
class ExtractionJobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    document_id: str
    status: Literal["pending", "running", "completed", "failed"]
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    error_message: Optional[str] = None
    created_at: datetime


# Validation Job Schemas
class ValidationJobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    document_id: str
    status: Literal["pending", "running", "completed", "failed"]
    validation_results: List[ValidationResultItem] = []
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime


# Extraction Config Schemas
class ExtractionConfigBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    document_type: Literal["invoice", "receipt", "contract", "form", "report", "other"]
    extraction_fields: List[ExtractionFieldConfig]
    agent_id: Optional[str] = None
    preprocessing_steps: List[str] = []
    postprocessing_steps: List[str] = []
    is_active: bool = True


class ExtractionConfigCreateRequest(ExtractionConfigBase):
    pass


class ExtractionConfigUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    document_type: Optional[Literal["invoice", "receipt", "contract", "form", "report", "other"]] = None
    extraction_fields: Optional[List[ExtractionFieldConfig]] = None
    agent_id: Optional[str] = None
    preprocessing_steps: Optional[List[str]] = None
    postprocessing_steps: Optional[List[str]] = None
    is_active: Optional[bool] = None


class ExtractionConfigResponse(ExtractionConfigBase):
    id: str
    version: int
    created_at: datetime
    updated_at: datetime


# Validation Rule Schemas
class ValidationRuleBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    rule_type: Literal["regex", "range", "required", "format", "cross_field", "custom"]
    field_path: str = Field(..., max_length=500)
    rule_config: dict[str, Any]
    error_message: str = Field(..., max_length=500)
    severity: Literal["error", "warning", "info"]
    is_active: bool = True


class ValidationRuleCreateRequest(ValidationRuleBase):
    pass


class ValidationRuleUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    rule_type: Optional[Literal["regex", "range", "required", "format", "cross_field", "custom"]] = None
    field_path: Optional[str] = Field(default=None, max_length=500)
    rule_config: Optional[dict[str, Any]] = None
    error_message: Optional[str] = Field(default=None, max_length=500)
    severity: Optional[Literal["error", "warning", "info"]] = None
    is_active: Optional[bool] = None


class ValidationRuleResponse(ValidationRuleBase):
    id: str
    created_at: datetime
    updated_at: datetime


# Pipeline Schemas
class PipelineBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["active", "inactive", "draft"] = "draft"
    steps: List[PipelineStep]
    default_parameters: Optional[dict[str, Any]] = None


class PipelineCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["active", "inactive", "draft"] = "draft"
    steps: List[PipelineStep] = Field(..., min_length=1)
    default_parameters: Optional[dict[str, Any]] = None


class PipelineUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["active", "inactive", "draft"]] = None
    steps: Optional[List[PipelineStep]] = Field(default=None, min_length=1)
    default_parameters: Optional[dict[str, Any]] = None


class PipelineResponse(PipelineBase):
    id: str
    execution_count: int = 0
    last_executed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Pipeline Execution Schemas
class PipelineExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pipeline_id: str
    pipeline_name: str
    document_id: str
    document_filename: str
    status: Literal["pending", "running", "completed", "failed", "cancelled"]
    current_step: Optional[int] = None
    total_steps: int
    parameters: Optional[dict[str, Any]] = None
    step_results: List[StepResultItem] = []
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_ms: Optional[int] = None
    created_at: datetime


# Agent Schemas
class AgentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    agent_type: Literal["extractor", "validator", "transformer", "entry"]
    runtime: Literal["python", "nodejs"]
    version: str = Field(..., max_length=50)
    configuration_schema: Optional[dict[str, Any]] = None
    default_configuration: Optional[dict[str, Any]] = None
    capabilities: List[str] = []
    is_active: bool = True


class AgentCreateRequest(AgentBase):
    pass


class AgentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    version: Optional[str] = Field(default=None, max_length=50)
    configuration_schema: Optional[dict[str, Any]] = None
    default_configuration: Optional[dict[str, Any]] = None
    capabilities: Optional[List[str]] = None
    is_active: Optional[bool] = None


class AgentResponse(AgentBase):
    id: str
    health_status: Literal["healthy", "degraded", "unhealthy", "unknown"] = "unknown"
    last_health_check: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Integration Schemas
class IntegrationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    integration_type: Literal["database", "api", "file_storage", "erp", "crm", "webhook"]
    connection_config: dict[str, Any]
    auth_type: Literal["none", "api_key", "oauth2", "basic", "bearer"]
    is_active: bool = True


class IntegrationCreateRequest(IntegrationBase):
    auth_credentials: Optional[dict[str, Any]] = None


class IntegrationUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    connection_config: Optional[dict[str, Any]] = None
    auth_type: Optional[Literal["none", "api_key", "oauth2", "basic", "bearer"]] = None
    auth_credentials: Optional[dict[str, Any]] = None
    is_active: Optional[bool] = None


class IntegrationResponse(IntegrationBase):
    id: str
    connection_status: Literal["connected", "disconnected", "error", "unknown"] = "unknown"
    last_connected_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Workflow Schemas
class WorkflowBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["active", "inactive", "draft"] = "draft"
    trigger_type: Literal["manual", "scheduled", "event", "webhook"]
    trigger_config: Optional[dict[str, Any]] = None
    pipeline_id: str
    integration_id: Optional[str] = None
    entry_mapping: Optional[dict[str, Any]] = None


class WorkflowCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["active", "inactive", "draft"] = "draft"
    trigger_type: Literal["manual", "scheduled", "event", "webhook"]
    trigger_config: Optional[dict[str, Any]] = None
    pipeline_id: str
    integration_id: Optional[str] = None
    entry_mapping: Optional[dict[str, Any]] = None


class WorkflowUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["active", "inactive", "draft"]] = None
    trigger_type: Optional[Literal["manual", "scheduled", "event", "webhook"]] = None
    trigger_config: Optional[dict[str, Any]] = None
    pipeline_id: Optional[str] = None
    integration_id: Optional[str] = None
    entry_mapping: Optional[dict[str, Any]] = None


class WorkflowResponse(WorkflowBase):
    id: str
    pipeline_name: str
    integration_name: Optional[str] = None
    run_count: int = 0
    last_run_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Workflow Run Schemas
class WorkflowRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    workflow_id: str
    workflow_name: str
    execution_id: Optional[str] = None
    status: Literal["pending", "running", "completed", "failed", "cancelled"]
    trigger_source: Literal["manual", "scheduled", "event", "webhook"]
    input_data: Optional[dict[str, Any]] = None
    output_data: Optional[dict[str, Any]] = None
    entry_result: Optional[dict[str, Any]] = None
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_ms: Optional[int] = None
    created_at: datetime


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_documents: int
    documents_processed: int
    documents_pending: int
    documents_failed: int
    total_executions: int
    successful_executions: int
    failed_executions: int
    average_processing_time_ms: int
    active_pipelines: int
    active_workflows: int
    active_agents: int
    active_integrations: int
    documents_by_type: dict[str, int]
    executions_by_status: dict[str, int]
    period: str


class ActivityItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    activity_type: Literal[
        "document_uploaded",
        "extraction_completed",
        "validation_completed",
        "pipeline_executed",
        "workflow_triggered",
        "integration_connected"
    ]
    entity_type: str
    entity_id: str
    entity_name: str
    status: Literal["success", "failure", "warning"]
    message: str
    metadata: Optional[dict[str, Any]] = None
    occurred_at: datetime


# Paginated Response Schemas
class PaginatedDocuments(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedExtractionConfigs(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ExtractionConfigResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedValidationRules(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ValidationRuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedPipelines(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PipelineResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedExecutions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PipelineExecutionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedAgents(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedIntegrations(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[IntegrationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedWorkflows(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorkflowResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedWorkflowRuns(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorkflowRunResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ActivityListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ActivityItemResponse]