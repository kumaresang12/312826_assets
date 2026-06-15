from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict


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


# Pipeline Stage
class PipelineStage(BaseModel):
    id: Optional[str] = None
    name: str = Field(max_length=255)
    stage_type: Literal["data_ingestion", "transformation", "analysis", "validation", "output"]
    configuration: Optional[dict[str, Any]] = None
    depends_on: Optional[List[str]] = None


# Stage Result
class StageResult(BaseModel):
    stage_id: Optional[str] = None
    stage_name: Optional[str] = None
    status: Optional[Literal["pending", "running", "completed", "failed", "skipped"]] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_ms: Optional[int] = None
    output: Optional[dict[str, Any]] = None
    error_message: Optional[str] = None


# Execution Log Entry
class ExecutionLogEntry(BaseModel):
    timestamp: datetime
    level: Literal["debug", "info", "warning", "error"]
    stage: Optional[str] = None
    message: str
    details: Optional[dict[str, Any]] = None


# Trigger Config
class TriggerConfig(BaseModel):
    trigger_type: Literal["manual", "scheduled", "event", "webhook"] = "manual"
    schedule: Optional[str] = None
    event_filters: Optional[dict[str, Any]] = None


# Notification Config
class NotificationConfig(BaseModel):
    on_success: bool = False
    on_failure: bool = True
    channels: List[Literal["email", "slack", "webhook"]] = []


# Workflow Step
class WorkflowStep(BaseModel):
    id: Optional[str] = None
    name: str = Field(max_length=255)
    step_type: Literal["analysis", "pipeline", "notification", "approval", "condition"]
    configuration: Optional[dict[str, Any]] = None
    depends_on: Optional[List[str]] = None
    timeout_seconds: int = Field(default=3600, ge=60)


# Visualization
class Visualization(BaseModel):
    type: Optional[Literal["line", "bar", "pie", "scatter", "heatmap", "table"]] = None
    title: Optional[str] = None
    data: Optional[dict[str, Any]] = None


# Analysis Results
class AnalysisResults(BaseModel):
    summary: Optional[str] = None
    statistics: Optional[dict[str, Any]] = None
    visualizations: Optional[List[Visualization]] = None
    methodology: Optional[str] = None
    confidence_score: Optional[float] = None


# Security Settings
class SecuritySettings(BaseModel):
    require_mfa: bool = False
    session_timeout_minutes: int = Field(default=60, ge=5, le=1440)
    ip_whitelist: List[str] = []
    audit_retention_days: int = Field(default=90, ge=30, le=730)


# Time Series Point
class TimeSeriesPoint(BaseModel):
    timestamp: datetime
    value: float


# Agent Schemas
class AgentCreate(BaseModel):
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    agent_type: Literal["orchestrator", "analyst", "specialist", "coordinator"]
    capabilities: List[str] = []
    configuration: dict[str, Any] = {}
    autonomy_level: Literal["low", "medium", "high", "full"] = "medium"
    max_concurrent_tasks: int = Field(default=5, ge=1, le=100)


class AgentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    capabilities: Optional[List[str]] = None
    configuration: Optional[dict[str, Any]] = None
    autonomy_level: Optional[Literal["low", "medium", "high", "full"]] = None
    max_concurrent_tasks: Optional[int] = Field(default=None, ge=1, le=100)
    status: Optional[Literal["active", "inactive"]] = None


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    agent_type: Literal["orchestrator", "analyst", "specialist", "coordinator"]
    status: Literal["active", "inactive", "busy", "error"]
    capabilities: List[str]
    autonomy_level: Literal["low", "medium", "high", "full"]
    max_concurrent_tasks: int
    current_tasks: int
    total_tasks_completed: int
    last_active_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class AgentMetricsResponse(BaseModel):
    agent_id: str
    time_range: str
    tasks_completed: int
    tasks_failed: int
    avg_task_duration_ms: float
    success_rate: float
    messages_sent: int
    messages_received: int
    cpu_usage_avg: float
    memory_usage_avg: float


# Pipeline Schemas
class PipelineCreate(BaseModel):
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    pipeline_type: Literal["analysis", "etl", "monitoring", "reporting"]
    stages: List[PipelineStage] = []
    schedule: Optional[str] = Field(default=None, max_length=100)
    timeout_seconds: int = Field(default=3600, ge=60, le=86400)
    retry_policy: Optional[RetryPolicy] = None
    assigned_agents: List[str] = []


class PipelineUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    stages: Optional[List[PipelineStage]] = None
    schedule: Optional[str] = Field(default=None, max_length=100)
    timeout_seconds: Optional[int] = Field(default=None, ge=60, le=86400)
    retry_policy: Optional[RetryPolicy] = None
    assigned_agents: Optional[List[str]] = None
    status: Optional[Literal["draft", "active", "paused", "archived"]] = None


class PipelineResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    pipeline_type: Literal["analysis", "etl", "monitoring", "reporting"]
    status: Literal["draft", "active", "paused", "archived"]
    stages: List[PipelineStage]
    schedule: Optional[str] = None
    timeout_seconds: int
    retry_policy: Optional[RetryPolicy] = None
    assigned_agents: List[str]
    total_executions: int
    successful_executions: int
    last_run_at: Optional[datetime] = None
    next_run_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Pipeline Execute Request
class PipelineExecuteRequest(BaseModel):
    parameters: Optional[dict[str, Any]] = None
    priority: Literal["low", "normal", "high"] = "normal"


# Execution Schemas
class ExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pipeline_id: str
    pipeline_name: str
    status: Literal["pending", "running", "completed", "failed", "cancelled"]
    priority: Literal["low", "normal", "high"]
    current_stage: Optional[str] = None
    progress_percent: int
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_ms: Optional[int] = None
    error_message: Optional[str] = None
    created_at: datetime


class ExecutionDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pipeline_id: str
    pipeline_name: str
    status: Literal["pending", "running", "completed", "failed", "cancelled"]
    priority: Literal["low", "normal", "high"]
    parameters: dict[str, Any]
    stage_results: List[StageResult]
    current_stage: Optional[str] = None
    progress_percent: int
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_ms: Optional[int] = None
    error_message: Optional[str] = None
    retry_count: int
    created_at: datetime


# Data Source Schemas
class DataSourceCreate(BaseModel):
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    source_type: Literal["csv", "json", "parquet", "postgresql", "mysql", "api", "kafka", "s3"]
    connection_config: dict[str, Any]
    sync_schedule: Optional[str] = Field(default=None, max_length=100)
    schema_config: Optional[dict[str, Any]] = None


class DataSourceUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    connection_config: Optional[dict[str, Any]] = None
    sync_schedule: Optional[str] = Field(default=None, max_length=100)
    schema_config: Optional[dict[str, Any]] = None


class DataSourceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    source_type: Literal["csv", "json", "parquet", "postgresql", "mysql", "api", "kafka", "s3"]
    status: Literal["connected", "disconnected", "error", "syncing"]
    sync_schedule: Optional[str] = None
    last_sync_at: Optional[datetime] = None
    next_sync_at: Optional[datetime] = None
    records_count: Optional[int] = None
    schema_fields: List[str]
    created_at: datetime
    updated_at: datetime


class ConnectionTestResponse(BaseModel):
    success: bool
    message: str
    latency_ms: Optional[int] = None
    details: Optional[dict[str, Any]] = None


# Analysis Schemas
class AnalysisCreate(BaseModel):
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    analysis_type: Literal["descriptive", "predictive", "diagnostic", "prescriptive"]
    data_source_id: str
    configuration: dict[str, Any] = {}
    target_fields: List[str] = []
    filters: Optional[dict[str, Any]] = None


class AnalysisUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    configuration: Optional[dict[str, Any]] = None
    target_fields: Optional[List[str]] = None
    filters: Optional[dict[str, Any]] = None


class AnalysisResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    analysis_type: Literal["descriptive", "predictive", "diagnostic", "prescriptive"]
    status: Literal["draft", "running", "completed", "failed"]
    data_source_id: str
    data_source_name: str
    target_fields: List[str]
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    insights_count: int
    created_at: datetime
    updated_at: datetime


class AnalysisDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    analysis_type: Literal["descriptive", "predictive", "diagnostic", "prescriptive"]
    status: Literal["draft", "running", "completed", "failed"]
    data_source_id: str
    data_source_name: str
    configuration: dict[str, Any]
    target_fields: List[str]
    filters: Optional[dict[str, Any]] = None
    results: Optional[AnalysisResults] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_ms: Optional[int] = None
    insights_count: int
    created_at: datetime
    updated_at: datetime


# Insight Schemas
class InsightResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    analysis_id: str
    analysis_name: str
    insight_type: Literal["trend", "anomaly", "correlation", "prediction", "recommendation"]
    title: str
    summary: str
    priority: Literal["low", "medium", "high", "critical"]
    confidence_score: float
    status: Literal["new", "reviewed", "actioned", "dismissed"]
    created_at: datetime


class InsightDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    analysis_id: str
    analysis_name: str
    insight_type: Literal["trend", "anomaly", "correlation", "prediction", "recommendation"]
    title: str
    summary: str
    detailed_explanation: Optional[str] = None
    priority: Literal["low", "medium", "high", "critical"]
    confidence_score: float
    supporting_data: Optional[dict[str, Any]] = None
    visualizations: List[Visualization]
    recommended_actions: List[str]
    status: Literal["new", "reviewed", "actioned", "dismissed"]
    reviewed_at: Optional[datetime] = None
    reviewed_by: Optional[str] = None
    created_at: datetime


class InsightStatusUpdate(BaseModel):
    status: Literal["new", "reviewed", "actioned", "dismissed"]
    notes: Optional[str] = Field(default=None, max_length=1000)


# Workflow Schemas
class WorkflowCreate(BaseModel):
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    workflow_type: Literal["customer_analytics", "financial_analysis", "operational_monitoring", "custom"]
    steps: List[WorkflowStep] = []
    trigger_config: Optional[TriggerConfig] = None
    notification_config: Optional[NotificationConfig] = None


class WorkflowUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    steps: Optional[List[WorkflowStep]] = None
    trigger_config: Optional[TriggerConfig] = None
    notification_config: Optional[NotificationConfig] = None
    status: Optional[Literal["draft", "active", "paused"]] = None


class WorkflowResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    workflow_type: Literal["customer_analytics", "financial_analysis", "operational_monitoring", "custom"]
    status: Literal["draft", "active", "paused", "completed", "failed"]
    steps_count: int
    trigger_config: Optional[TriggerConfig] = None
    total_runs: int
    successful_runs: int
    last_run_at: Optional[datetime] = None
    next_run_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class WorkflowDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    workflow_type: Literal["customer_analytics", "financial_analysis", "operational_monitoring", "custom"]
    status: Literal["draft", "active", "paused", "completed", "failed"]
    steps: List[WorkflowStep]
    trigger_config: Optional[TriggerConfig] = None
    notification_config: Optional[NotificationConfig] = None
    current_step: Optional[str] = None
    total_runs: int
    successful_runs: int
    last_run_at: Optional[datetime] = None
    next_run_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Message Schemas
class MessageCreate(BaseModel):
    target_agent_id: str
    source_agent_id: Optional[str] = None
    message_type: Literal["task_assignment", "status_update", "data_exchange", "query", "response", "error"]
    payload: dict[str, Any]
    correlation_id: Optional[str] = None
    priority: Literal["low", "normal", "high"] = "normal"
    ttl_seconds: int = Field(default=3600, ge=60, le=86400)


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    target_agent_id: str
    target_agent_name: str
    source_agent_id: Optional[str] = None
    source_agent_name: Optional[str] = None
    message_type: Literal["task_assignment", "status_update", "data_exchange", "query", "response", "error"]
    status: Literal["pending", "delivered", "processed", "failed"]
    correlation_id: Optional[str] = None
    priority: Literal["low", "normal", "high"]
    created_at: datetime
    delivered_at: Optional[datetime] = None
    processed_at: Optional[datetime] = None


class MessageDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    target_agent_id: str
    target_agent_name: str
    source_agent_id: Optional[str] = None
    source_agent_name: Optional[str] = None
    message_type: Literal["task_assignment", "status_update", "data_exchange", "query", "response", "error"]
    status: Literal["pending", "delivered", "processed", "failed"]
    payload: dict[str, Any]
    response_payload: Optional[dict[str, Any]] = None
    correlation_id: Optional[str] = None
    priority: Literal["low", "normal", "high"]
    ttl_seconds: int
    error_message: Optional[str] = None
    created_at: datetime
    delivered_at: Optional[datetime] = None
    processed_at: Optional[datetime] = None


# Event Schemas
class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["agent", "pipeline", "execution", "data_source", "analysis", "workflow", "message"]
    entity_id: str
    entity_name: str
    event_type: Literal["created", "updated", "deleted", "started", "completed", "failed", "cancelled"]
    actor: Optional[str] = None
    changes: Optional[dict[str, Any]] = None
    metadata: Optional[dict[str, Any]] = None
    created_at: datetime


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    total_agents: int
    active_agents: int
    busy_agents: int
    total_pipelines: int
    active_pipelines: int
    running_executions: int
    completed_today: int
    failed_today: int
    total_data_sources: int
    connected_data_sources: int
    total_analyses: int
    active_workflows: int
    new_insights: int
    system_health: Literal["healthy", "degraded", "unhealthy"]


class ActivityItem(BaseModel):
    id: str
    activity_type: str
    title: str
    description: str
    entity_type: str
    entity_id: str
    timestamp: datetime


class PerformanceMetricsResponse(BaseModel):
    time_range: str
    avg_execution_time_ms: float
    avg_agent_response_time_ms: float
    total_executions: int
    success_rate: float
    throughput_per_hour: float
    cpu_utilization: float
    memory_utilization: float
    message_queue_depth: int
    time_series: List[TimeSeriesPoint]


# Settings Schemas
class SettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    organization_name: str
    default_autonomy_level: Literal["low", "medium", "high", "full"]
    max_concurrent_executions: int
    default_timeout_seconds: int
    enable_auto_scaling: bool
    retention_days: int
    notification_settings: Optional[NotificationConfig] = None
    security_settings: Optional[SecuritySettings] = None
    updated_at: datetime


class SettingsUpdate(BaseModel):
    organization_name: Optional[str] = Field(default=None, max_length=255)
    default_autonomy_level: Optional[Literal["low", "medium", "high", "full"]] = None
    max_concurrent_executions: Optional[int] = Field(default=None, ge=1, le=1000)
    default_timeout_seconds: Optional[int] = Field(default=None, ge=60, le=86400)
    enable_auto_scaling: Optional[bool] = None
    retention_days: Optional[int] = Field(default=None, ge=7, le=365)
    notification_settings: Optional[NotificationConfig] = None
    security_settings: Optional[SecuritySettings] = None


# Paginated Response Schemas
class PaginatedAgentsResponse(BaseModel):
    items: List[AgentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedPipelinesResponse(BaseModel):
    items: List[PipelineResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedExecutionsResponse(BaseModel):
    items: List[ExecutionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedDataSourcesResponse(BaseModel):
    items: List[DataSourceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedAnalysesResponse(BaseModel):
    items: List[AnalysisResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedInsightsResponse(BaseModel):
    items: List[InsightResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedWorkflowsResponse(BaseModel):
    items: List[WorkflowResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedMessagesResponse(BaseModel):
    items: List[MessageResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedEventsResponse(BaseModel):
    items: List[EventResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedLogsResponse(BaseModel):
    items: List[ExecutionLogEntry]
    total: int
    page: int
    page_size: int


class ActivityResponse(BaseModel):
    items: List[ActivityItem]