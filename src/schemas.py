from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Any, Literal
from datetime import datetime


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Retry Policy
class RetryPolicy(BaseModel):
    max_retries: int = Field(default=3, ge=0, le=10)
    retry_delay_seconds: int = Field(default=60, ge=1, le=3600)
    exponential_backoff: bool = True


# Pipeline Step
class PipelineStep(BaseModel):
    step_id: str = Field(max_length=100)
    name: Optional[str] = Field(default=None, max_length=255)
    agent_type: Literal["orchestrator", "ingestion", "analysis", "ml", "insights", "visualization"]
    action: str = Field(max_length=100)
    parameters: Optional[dict[str, Any]] = None
    depends_on: Optional[List[str]] = None
    timeout_seconds: Optional[int] = Field(default=None, ge=10, le=7200)


# Step Result
class StepResult(BaseModel):
    step_id: str
    status: Literal["pending", "running", "completed", "failed", "skipped"]
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    output: Optional[dict[str, Any]] = None
    error_message: Optional[str] = None


# Agent Schemas
class AgentBase(BaseModel):
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    agent_type: Literal["orchestrator", "ingestion", "analysis", "ml", "insights", "visualization"]
    configuration: Optional[dict[str, Any]] = Field(default_factory=dict)
    capabilities: Optional[List[str]] = Field(default_factory=list)
    max_concurrent_tasks: int = Field(default=5, ge=1, le=100)


class AgentCreate(AgentBase):
    pass


class AgentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    configuration: Optional[dict[str, Any]] = None
    capabilities: Optional[List[str]] = None
    max_concurrent_tasks: Optional[int] = Field(default=None, ge=1, le=100)


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    agent_type: Literal["orchestrator", "ingestion", "analysis", "ml", "insights", "visualization"]
    status: Literal["active", "idle", "busy", "error", "offline"]
    configuration: dict[str, Any]
    capabilities: List[str]
    max_concurrent_tasks: int
    current_task_count: int
    last_active_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Pipeline Schemas
class PipelineBase(BaseModel):
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    pipeline_type: Literal["data_ingestion", "analysis", "ml_training", "insights_generation", "visualization", "composite"]


class PipelineCreate(PipelineBase):
    steps: Optional[List[PipelineStep]] = Field(default_factory=list)
    schedule_cron: Optional[str] = Field(default=None, max_length=100)
    timeout_seconds: int = Field(default=3600, ge=60, le=86400)
    retry_policy: Optional[RetryPolicy] = None


class PipelineUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    steps: Optional[List[PipelineStep]] = None
    status: Optional[Literal["draft", "active", "paused"]] = None
    schedule_cron: Optional[str] = Field(default=None, max_length=100)
    timeout_seconds: Optional[int] = Field(default=None, ge=60, le=86400)
    retry_policy: Optional[RetryPolicy] = None


class PipelineResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    pipeline_type: Literal["data_ingestion", "analysis", "ml_training", "insights_generation", "visualization", "composite"]
    status: Literal["draft", "active", "paused", "completed", "failed"]
    steps: List[PipelineStep]
    schedule_cron: Optional[str] = None
    timeout_seconds: int
    retry_policy: Optional[RetryPolicy] = None
    last_run_at: Optional[datetime] = None
    next_run_at: Optional[datetime] = None
    total_executions: int
    successful_executions: int
    created_at: datetime
    updated_at: datetime


# Execution Schemas
class ExecutionCreate(BaseModel):
    parameters: Optional[dict[str, Any]] = Field(default_factory=dict)
    priority: Literal["low", "normal", "high"] = "normal"


class ExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pipeline_id: str
    pipeline_name: str
    status: Literal["pending", "running", "completed", "failed", "cancelled"]
    priority: Literal["low", "normal", "high"]
    parameters: dict[str, Any]
    current_step: Optional[str] = None
    progress_percent: int
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_ms: Optional[int] = None
    error_message: Optional[str] = None
    step_results: List[StepResult]
    created_at: datetime


# Log Entry Schemas
class LogEntryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    execution_id: str
    step_id: Optional[str] = None
    level: Literal["debug", "info", "warning", "error"]
    message: str
    metadata: Optional[dict[str, Any]] = None
    timestamp: datetime


# Data Source Schemas
class DataSourceBase(BaseModel):
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    source_type: Literal["csv", "json", "parquet", "postgresql", "mysql", "snowflake", "bigquery", "api", "kafka"]


class DataSourceCreate(DataSourceBase):
    connection_config: dict[str, Any]
    sync_schedule_cron: Optional[str] = Field(default=None, max_length=100)
    schema_definition: Optional[dict[str, Any]] = None


class DataSourceUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    connection_config: Optional[dict[str, Any]] = None
    sync_schedule_cron: Optional[str] = Field(default=None, max_length=100)
    schema_definition: Optional[dict[str, Any]] = None


class DataSourceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    source_type: Literal["csv", "json", "parquet", "postgresql", "mysql", "snowflake", "bigquery", "api", "kafka"]
    status: Literal["connected", "disconnected", "error", "syncing"]
    connection_config: dict[str, Any]
    sync_schedule_cron: Optional[str] = None
    schema_definition: Optional[dict[str, Any]] = None
    last_sync_at: Optional[datetime] = None
    record_count: Optional[int] = None
    created_at: datetime
    updated_at: datetime


# Insight Schemas
class InsightUpdate(BaseModel):
    status: Optional[Literal["new", "acknowledged", "resolved", "dismissed"]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class InsightResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    execution_id: Optional[str] = None
    insight_type: Literal["trend", "anomaly", "correlation", "prediction", "recommendation", "summary"]
    title: str
    description: str
    severity: Literal["info", "low", "medium", "high", "critical"]
    confidence_score: float
    status: Literal["new", "acknowledged", "resolved", "dismissed"]
    data_points: Optional[dict[str, Any]] = None
    visualization_config: Optional[dict[str, Any]] = None
    recommendations: List[str]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Message Schemas
class MessageCreate(BaseModel):
    sender_agent_id: str
    receiver_agent_id: Optional[str] = None
    message_type: Literal["task_assignment", "status_update", "data_exchange", "query", "response", "error", "heartbeat"]
    correlation_id: Optional[str] = None
    payload: dict[str, Any]
    priority: Literal["low", "normal", "high"] = "normal"


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    sender_agent_id: str
    sender_agent_name: str
    receiver_agent_id: Optional[str] = None
    receiver_agent_name: Optional[str] = None
    message_type: Literal["task_assignment", "status_update", "data_exchange", "query", "response", "error", "heartbeat"]
    correlation_id: Optional[str] = None
    payload: dict[str, Any]
    priority: Literal["low", "normal", "high"]
    created_at: datetime


# Workflow Schemas
class WorkflowBase(BaseModel):
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    workflow_type: Literal["sequential", "parallel", "conditional", "iterative"]


class WorkflowCreate(WorkflowBase):
    definition: Optional[dict[str, Any]] = Field(default_factory=dict)
    trigger_config: Optional[dict[str, Any]] = None


class WorkflowUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    definition: Optional[dict[str, Any]] = None
    trigger_config: Optional[dict[str, Any]] = None


class WorkflowResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    workflow_type: Literal["sequential", "parallel", "conditional", "iterative"]
    status: Literal["draft", "active", "paused", "archived"]
    definition: dict[str, Any]
    trigger_config: Optional[dict[str, Any]] = None
    last_modified_at: datetime
    created_at: datetime
    updated_at: datetime


# Customer Segment Schemas
class CustomerSegmentBase(BaseModel):
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    segment_type: Literal["behavioral", "demographic", "value_based", "lifecycle", "custom"]


class CustomerSegmentCreate(CustomerSegmentBase):
    criteria: dict[str, Any]
    data_source_id: Optional[str] = None


class CustomerSegmentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    criteria: Optional[dict[str, Any]] = None


class CustomerSegmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    segment_type: Literal["behavioral", "demographic", "value_based", "lifecycle", "custom"]
    criteria: dict[str, Any]
    data_source_id: Optional[str] = None
    customer_count: int
    average_ltv: Optional[float] = None
    churn_risk_score: Optional[float] = None
    last_analyzed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# ML Model Schemas
class MLModelBase(BaseModel):
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    model_type: Literal["classification", "regression", "clustering", "time_series", "anomaly_detection", "recommendation"]
    algorithm: str = Field(max_length=100)


class MLModelCreate(MLModelBase):
    hyperparameters: Optional[dict[str, Any]] = Field(default_factory=dict)
    feature_columns: List[str]
    target_column: Optional[str] = Field(default=None, max_length=255)


class MLModelUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    hyperparameters: Optional[dict[str, Any]] = None


class MLModelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    model_type: Literal["classification", "regression", "clustering", "time_series", "anomaly_detection", "recommendation"]
    algorithm: str
    status: Literal["training", "ready", "deployed", "deprecated", "failed"]
    hyperparameters: dict[str, Any]
    feature_columns: List[str]
    target_column: Optional[str] = None
    accuracy: Optional[float] = None
    precision_score: Optional[float] = None
    recall_score: Optional[float] = None
    f1_score: Optional[float] = None
    training_duration_ms: Optional[int] = None
    last_trained_at: Optional[datetime] = None
    deployed_at: Optional[datetime] = None
    version: str
    created_at: datetime
    updated_at: datetime


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["agent", "pipeline", "execution", "data_source", "workflow", "model", "segment", "insight"]
    entity_id: str
    action: Literal["create", "update", "delete", "execute", "start", "stop", "deploy"]
    user_id: Optional[str] = None
    changes: Optional[dict[str, Any]] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: datetime


# Settings Schemas
class SettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    default_execution_timeout_seconds: int
    max_concurrent_executions: int
    retention_days: int
    enable_auto_scaling: bool
    notification_email: Optional[str] = None
    slack_webhook_url: Optional[str] = None
    enable_audit_logging: bool
    llm_provider: Literal["openai", "anthropic", "azure", "local"]
    llm_model: str
    llm_temperature: float
    updated_at: datetime


class SettingsUpdate(BaseModel):
    default_execution_timeout_seconds: Optional[int] = Field(default=None, ge=60, le=86400)
    max_concurrent_executions: Optional[int] = Field(default=None, ge=1, le=1000)
    retention_days: Optional[int] = Field(default=None, ge=1, le=365)
    enable_auto_scaling: Optional[bool] = None
    notification_email: Optional[str] = None
    slack_webhook_url: Optional[str] = None
    enable_audit_logging: Optional[bool] = None
    llm_provider: Optional[Literal["openai", "anthropic", "azure", "local"]] = None
    llm_model: Optional[str] = Field(default=None, max_length=100)
    llm_temperature: Optional[float] = Field(default=None, ge=0, le=2)


# Webhook Schemas
class WebhookBase(BaseModel):
    name: str = Field(max_length=255)
    url: str = Field(max_length=2000)
    event_types: List[Literal["execution.completed", "execution.failed", "insight.generated", "agent.error", "data_source.sync_completed"]]


class WebhookCreate(WebhookBase):
    secret: Optional[str] = Field(default=None, max_length=255)
    headers: Optional[dict[str, str]] = None
    is_active: bool = True


class WebhookUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    url: Optional[str] = Field(default=None, max_length=2000)
    event_types: Optional[List[Literal["execution.completed", "execution.failed", "insight.generated", "agent.error", "data_source.sync_completed"]]] = None
    secret: Optional[str] = Field(default=None, max_length=255)
    headers: Optional[dict[str, str]] = None
    is_active: Optional[bool] = None


class WebhookResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    url: str
    event_types: List[str]
    headers: Optional[dict[str, str]] = None
    is_active: bool
    last_triggered_at: Optional[datetime] = None
    failure_count: int
    created_at: datetime
    updated_at: datetime


# Analytics Schemas
class TimeSeriesDataPoint(BaseModel):
    timestamp: datetime
    value: float


class AgentUtilization(BaseModel):
    agent_id: str
    agent_name: str
    utilization_percent: float


class DashboardMetricsResponse(BaseModel):
    total_agents: int
    active_agents: int
    total_pipelines: int
    active_pipelines: int
    total_executions: int
    successful_executions: int
    failed_executions: int
    average_execution_time_ms: float
    total_insights: int
    critical_insights: int
    data_sources_connected: int
    total_records_processed: int
    execution_trend: List[TimeSeriesDataPoint]
    agent_utilization: List[AgentUtilization]


class AgentPerformanceResponse(BaseModel):
    agent_id: str
    agent_name: str
    tasks_completed: int
    tasks_failed: int
    average_task_duration_ms: float
    success_rate: float
    messages_sent: int
    messages_received: int
    uptime_percent: float


class PipelineMetricsResponse(BaseModel):
    pipeline_id: str
    pipeline_name: str
    total_executions: int
    successful_executions: int
    failed_executions: int
    average_duration_ms: float
    p50_duration_ms: float
    p95_duration_ms: float
    p99_duration_ms: float
    success_rate: float


class DataSourceQuality(BaseModel):
    data_source_id: str
    data_source_name: str
    quality_score: float
    issues_count: int


class DataQualityMetricsResponse(BaseModel):
    overall_quality_score: float
    completeness_score: float
    accuracy_score: float
    consistency_score: float
    timeliness_score: float
    total_records: int
    valid_records: int
    invalid_records: int
    data_source_scores: List[DataSourceQuality]


# Paginated Response Schemas
class PaginatedAgentResponse(BaseModel):
    items: List[AgentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedPipelineResponse(BaseModel):
    items: List[PipelineResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedExecutionResponse(BaseModel):
    items: List[ExecutionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedLogEntryResponse(BaseModel):
    items: List[LogEntryResponse]
    total: int
    page: int
    page_size: int


class PaginatedDataSourceResponse(BaseModel):
    items: List[DataSourceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedInsightResponse(BaseModel):
    items: List[InsightResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedMessageResponse(BaseModel):
    items: List[MessageResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedWorkflowResponse(BaseModel):
    items: List[WorkflowResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedCustomerSegmentResponse(BaseModel):
    items: List[CustomerSegmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedMLModelResponse(BaseModel):
    items: List[MLModelResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedAuditLogResponse(BaseModel):
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedWebhookResponse(BaseModel):
    items: List[WebhookResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class AgentPerformanceListResponse(BaseModel):
    items: List[AgentPerformanceResponse]


class PipelineMetricsListResponse(BaseModel):
    items: List[PipelineMetricsResponse]


# Connection Test Response
class ConnectionTestResponse(BaseModel):
    success: bool
    message: str
    latency_ms: int


# Webhook Test Response
class WebhookTestResponse(BaseModel):
    success: bool
    status_code: int
    response_time_ms: int
    message: str


# Segment Analysis Request
class SegmentAnalysisRequest(BaseModel):
    analysis_types: Optional[List[Literal["churn_prediction", "ltv_calculation", "behavioral_analysis", "cohort_analysis"]]] = None


# Model Training Request
class ModelTrainingRequest(BaseModel):
    data_source_id: Optional[str] = None
    hyperparameters: Optional[dict[str, Any]] = None