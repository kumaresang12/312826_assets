"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Any, Optional, List
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Agent Schemas
class AgentBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    agent_type: Literal["orchestrator", "data_ingestion", "statistical_analysis", "ml_predictive", "insights_generation", "visualization"]
    autonomy_level: Literal["supervised", "semi_autonomous", "autonomous"] = "supervised"
    capabilities: Optional[List[str]] = []
    configuration: Optional[dict[str, Any]] = {}
    max_concurrent_tasks: int = Field(5, ge=1, le=100)


class AgentCreate(AgentBase):
    pass


class AgentUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    autonomy_level: Optional[Literal["supervised", "semi_autonomous", "autonomous"]] = None
    capabilities: Optional[List[str]] = None
    configuration: Optional[dict[str, Any]] = None
    max_concurrent_tasks: Optional[int] = Field(None, ge=1, le=100)
    status: Optional[Literal["active", "idle", "processing", "error", "offline"]] = None


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    agent_type: Literal["orchestrator", "data_ingestion", "statistical_analysis", "ml_predictive", "insights_generation", "visualization"]
    status: Literal["active", "idle", "processing", "error", "offline"]
    autonomy_level: Literal["supervised", "semi_autonomous", "autonomous"]
    capabilities: List[str] = []
    configuration: dict[str, Any] = {}
    max_concurrent_tasks: int
    current_tasks: int = 0
    tasks_completed: int = 0
    tasks_failed: int = 0
    avg_response_time_ms: Optional[float] = None
    last_active_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class AgentMetricsTimelineEntry(BaseModel):
    timestamp: datetime
    tasks: int
    latency_ms: float
    errors: int


class AgentMetricsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    agent_id: str
    time_range: str
    tasks_completed: int
    tasks_failed: int
    avg_latency_ms: float
    p95_latency_ms: float
    p99_latency_ms: float
    error_rate: float
    cpu_usage_avg: float
    memory_usage_avg: float
    timeline: List[AgentMetricsTimelineEntry] = []


# Pipeline Schemas
class PipelineStepRetryPolicy(BaseModel):
    max_retries: int = Field(0, ge=0, le=10)
    retry_delay_seconds: int = Field(1, ge=1)


class PipelineStep(BaseModel):
    name: str = Field(..., max_length=100)
    agent_type: Literal["orchestrator", "data_ingestion", "statistical_analysis", "ml_predictive", "insights_generation", "visualization"]
    configuration: Optional[dict[str, Any]] = {}
    depends_on: Optional[List[str]] = []
    retry_policy: Optional[PipelineStepRetryPolicy] = None


class PipelineBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    trigger_type: Literal["manual", "scheduled", "event_driven", "api"] = "manual"
    schedule: Optional[str] = Field(None, max_length=50)
    steps: List[PipelineStep]
    input_schema: Optional[dict[str, Any]] = {}
    output_schema: Optional[dict[str, Any]] = {}
    timeout_seconds: int = Field(3600, ge=60, le=86400)


class PipelineCreate(PipelineBase):
    pass


class PipelineUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    status: Optional[Literal["draft", "active", "paused", "archived"]] = None
    trigger_type: Optional[Literal["manual", "scheduled", "event_driven", "api"]] = None
    schedule: Optional[str] = Field(None, max_length=50)
    steps: Optional[List[dict[str, Any]]] = None
    input_schema: Optional[dict[str, Any]] = None
    output_schema: Optional[dict[str, Any]] = None
    timeout_seconds: Optional[int] = Field(None, ge=60, le=86400)


class PipelineResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: Literal["draft", "active", "paused", "archived"]
    trigger_type: Literal["manual", "scheduled", "event_driven", "api"]
    schedule: Optional[str] = None
    steps: List[dict[str, Any]] = []
    input_schema: dict[str, Any] = {}
    output_schema: dict[str, Any] = {}
    timeout_seconds: int
    run_count: int = 0
    success_count: int = 0
    failure_count: int = 0
    last_run_at: Optional[datetime] = None
    next_run_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Execution Schemas
class ExecutePipelineRequest(BaseModel):
    input_parameters: Optional[dict[str, Any]] = {}
    priority: Literal["low", "normal", "high", "critical"] = "normal"


class StepResult(BaseModel):
    step_name: str
    agent_id: Optional[str] = None
    status: str
    started_at: datetime
    completed_at: Optional[datetime] = None
    duration_ms: Optional[int] = None
    output: Optional[dict[str, Any]] = None
    error: Optional[str] = None


class ExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pipeline_id: str
    pipeline_name: Optional[str] = None
    status: Literal["pending", "running", "completed", "failed", "cancelled"]
    priority: Literal["low", "normal", "high", "critical"]
    input_parameters: dict[str, Any] = {}
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_ms: Optional[int] = None
    error_message: Optional[str] = None
    created_at: datetime


class ExecutionDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pipeline_id: str
    pipeline_name: Optional[str] = None
    status: Literal["pending", "running", "completed", "failed", "cancelled"]
    priority: Literal["low", "normal", "high", "critical"]
    input_parameters: dict[str, Any] = {}
    output_data: Optional[dict[str, Any]] = None
    step_results: List[StepResult] = []
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_ms: Optional[int] = None
    error_message: Optional[str] = None
    created_at: datetime


class ExecutionLogEntry(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    execution_id: str
    timestamp: datetime
    level: Literal["debug", "info", "warning", "error"]
    agent_id: Optional[str] = None
    step_name: Optional[str] = None
    message: str
    details: Optional[dict[str, Any]] = None


# Data Source Schemas
class DataSourceBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    source_type: Literal["csv", "json", "parquet", "postgresql", "mysql", "api", "kafka", "s3"]
    connection_config: dict[str, Any]
    schema_config: Optional[dict[str, Any]] = {}
    sync_frequency: Literal["manual", "hourly", "daily", "weekly"] = "manual"
    tags: Optional[List[str]] = []


class DataSourceCreate(DataSourceBase):
    pass


class DataSourceUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    connection_config: Optional[dict[str, Any]] = None
    schema_config: Optional[dict[str, Any]] = None
    sync_frequency: Optional[Literal["manual", "hourly", "daily", "weekly"]] = None
    tags: Optional[List[str]] = None


class DataSourceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    source_type: Literal["csv", "json", "parquet", "postgresql", "mysql", "api", "kafka", "s3"]
    status: Literal["connected", "disconnected", "error", "syncing"]
    connection_config: dict[str, Any] = {}
    schema_config: dict[str, Any] = {}
    sync_frequency: str
    record_count: Optional[int] = None
    last_sync_at: Optional[datetime] = None
    tags: List[str] = []
    created_at: datetime
    updated_at: datetime


class ConnectionTestResponse(BaseModel):
    success: bool
    latency_ms: int
    message: str
    tested_at: datetime


class SyncResponse(BaseModel):
    sync_id: str
    status: str
    started_at: datetime


# Analysis Schemas
class AnalysisBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    analysis_type: Literal["descriptive", "inferential", "predictive", "prescriptive", "exploratory"]
    data_source_id: str
    configuration: Optional[dict[str, Any]] = {}
    auto_generate_insights: bool = True


class AnalysisCreate(AnalysisBase):
    pass


class AnalysisUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    configuration: Optional[dict[str, Any]] = None
    auto_generate_insights: Optional[bool] = None


class AnalysisResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    analysis_type: Literal["descriptive", "inferential", "predictive", "prescriptive", "exploratory"]
    status: Literal["draft", "running", "completed", "failed"]
    data_source_id: str
    data_source_name: Optional[str] = None
    configuration: dict[str, Any] = {}
    auto_generate_insights: bool = True
    insights_count: int = 0
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_ms: Optional[int] = None
    created_at: datetime
    updated_at: datetime


# Insight Schemas
class InsightResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    analysis_id: str
    insight_type: Literal["trend", "anomaly", "correlation", "prediction", "recommendation"]
    title: str
    description: str
    severity: Literal["low", "medium", "high", "critical"]
    confidence_score: float = Field(..., ge=0, le=1)
    status: Literal["new", "acknowledged", "resolved", "dismissed"]
    data_points: Optional[dict[str, Any]] = None
    recommendations: Optional[List[str]] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class InsightDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    analysis_id: str
    analysis_name: Optional[str] = None
    insight_type: Literal["trend", "anomaly", "correlation", "prediction", "recommendation"]
    title: str
    description: str
    severity: Literal["low", "medium", "high", "critical"]
    confidence_score: float
    status: Literal["new", "acknowledged", "resolved", "dismissed"]
    data_points: Optional[dict[str, Any]] = None
    visualization: Optional[dict[str, Any]] = None
    recommendations: Optional[List[str]] = None
    related_insights: List[str] = []
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class InsightStatusUpdate(BaseModel):
    status: Literal["new", "acknowledged", "resolved", "dismissed"]
    notes: Optional[str] = Field(None, max_length=1000)


class AnalysisDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    analysis_type: str
    status: str
    data_source_id: str
    data_source_name: Optional[str] = None
    configuration: dict[str, Any] = {}
    results: Optional[dict[str, Any]] = None
    summary: Optional[str] = None
    insights: List[InsightResponse] = []
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_ms: Optional[int] = None
    created_at: datetime
    updated_at: datetime


# Workflow Schemas
class WorkflowNodePosition(BaseModel):
    x: float
    y: float


class WorkflowNode(BaseModel):
    id: str = Field(..., max_length=50)
    type: Literal["agent", "pipeline", "condition", "transform", "output"]
    config: Optional[dict[str, Any]] = {}
    position: Optional[WorkflowNodePosition] = None


class WorkflowEdge(BaseModel):
    source: str
    target: str
    condition: Optional[str] = None


class WorkflowBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    workflow_type: Literal["sequential", "parallel", "conditional", "iterative"]
    nodes: List[WorkflowNode]
    edges: Optional[List[WorkflowEdge]] = []
    input_schema: Optional[dict[str, Any]] = {}
    output_schema: Optional[dict[str, Any]] = {}


class WorkflowCreate(WorkflowBase):
    pass


class WorkflowUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    status: Optional[Literal["draft", "active", "paused", "completed", "failed"]] = None
    workflow_type: Optional[Literal["sequential", "parallel", "conditional", "iterative"]] = None
    nodes: Optional[List[dict[str, Any]]] = None
    edges: Optional[List[dict[str, Any]]] = None
    input_schema: Optional[dict[str, Any]] = None
    output_schema: Optional[dict[str, Any]] = None


class WorkflowResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: Literal["draft", "active", "paused", "completed", "failed"]
    workflow_type: Literal["sequential", "parallel", "conditional", "iterative"]
    node_count: int = 0
    run_count: int = 0
    last_run_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class WorkflowDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: str
    workflow_type: str
    nodes: List[dict[str, Any]] = []
    edges: List[dict[str, Any]] = []
    input_schema: dict[str, Any] = {}
    output_schema: dict[str, Any] = {}
    run_count: int = 0
    last_run_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ExecuteWorkflowRequest(BaseModel):
    input_data: Optional[dict[str, Any]] = {}


class WorkflowExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    workflow_id: str
    status: Literal["pending", "running", "completed", "failed", "cancelled"]
    input_data: dict[str, Any] = {}
    started_at: datetime
    completed_at: Optional[datetime] = None


# Model Schemas
class ModelBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    model_type: Literal["classification", "regression", "clustering", "time_series", "anomaly_detection"]
    algorithm: Optional[str] = Field(None, max_length=50)
    hyperparameters: Optional[dict[str, Any]] = {}
    feature_columns: Optional[List[str]] = []
    target_column: Optional[str] = Field(None, max_length=100)


class ModelCreate(ModelBase):
    pass


class ModelUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    hyperparameters: Optional[dict[str, Any]] = None
    feature_columns: Optional[List[str]] = None
    target_column: Optional[str] = Field(None, max_length=100)


class ModelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    model_type: Literal["classification", "regression", "clustering", "time_series", "anomaly_detection"]
    algorithm: Optional[str] = None
    status: Literal["training", "ready", "deployed", "deprecated"]
    version: str
    accuracy: Optional[float] = None
    training_duration_ms: Optional[int] = None
    last_trained_at: Optional[datetime] = None
    last_used_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ModelMetrics(BaseModel):
    accuracy: Optional[float] = None
    precision: Optional[float] = None
    recall: Optional[float] = None
    f1_score: Optional[float] = None
    mse: Optional[float] = None
    mae: Optional[float] = None


class TrainingHistoryEntry(BaseModel):
    version: str
    trained_at: datetime
    accuracy: float
    data_source_id: str


class ModelDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    model_type: str
    algorithm: Optional[str] = None
    status: str
    version: str
    hyperparameters: dict[str, Any] = {}
    feature_columns: List[str] = []
    target_column: Optional[str] = None
    metrics: Optional[ModelMetrics] = None
    training_history: List[TrainingHistoryEntry] = []
    created_at: datetime
    updated_at: datetime


class TrainModelRequest(BaseModel):
    data_source_id: str
    training_params: Optional[dict[str, Any]] = {}


# Dashboard Schemas
class DashboardAgents(BaseModel):
    total: int
    active: int
    idle: int
    error: int


class DashboardPipelines(BaseModel):
    total: int
    active: int
    executions_today: int
    success_rate: float


class DashboardAnalyses(BaseModel):
    total: int
    completed_today: int
    running: int


class DashboardInsights(BaseModel):
    total: int
    new_today: int
    critical: int
    acknowledged: int


class DashboardPerformance(BaseModel):
    avg_analysis_time_ms: float
    avg_agent_response_ms: float
    system_uptime_percent: float


class DashboardSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    time_range: str
    agents: DashboardAgents
    pipelines: DashboardPipelines
    analyses: DashboardAnalyses
    insights: DashboardInsights
    performance: DashboardPerformance


class AgentActivityEntry(BaseModel):
    timestamp: datetime
    active_agents: int
    tasks_processed: int
    avg_latency_ms: float


class AgentActivityResponse(BaseModel):
    timeline: List[AgentActivityEntry] = []


class SystemHealthComponent(BaseModel):
    name: str
    status: Literal["healthy", "degraded", "unhealthy"]
    latency_ms: Optional[float] = None
    message: Optional[str] = None


class SystemHealthMetrics(BaseModel):
    cpu_usage: float
    memory_usage: float
    disk_usage: float
    active_connections: int


class SystemHealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["healthy", "degraded", "unhealthy"]
    components: List[SystemHealthComponent] = []
    metrics: SystemHealthMetrics
    checked_at: datetime


# Event Schemas
class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    event_type: Literal["agent_started", "agent_stopped", "task_completed", "task_failed", "pipeline_executed", "insight_generated", "error", "warning"]
    source_type: Literal["agent", "pipeline", "workflow", "system"]
    source_id: Optional[str] = None
    source_name: Optional[str] = None
    severity: Literal["info", "warning", "error", "critical"]
    message: str
    details: Optional[dict[str, Any]] = None
    timestamp: datetime


# Settings Schemas
class SettingsRetryPolicy(BaseModel):
    max_retries: int
    retry_delay_seconds: int


class SettingsGeneral(BaseModel):
    system_name: str
    timezone: str
    date_format: str
    default_page_size: int


class SettingsAgents(BaseModel):
    default_autonomy_level: str
    max_concurrent_tasks_per_agent: int
    task_timeout_seconds: int
    retry_policy: SettingsRetryPolicy


class SettingsAlertThresholds(BaseModel):
    error_rate_percent: float
    latency_ms: int


class SettingsNotifications(BaseModel):
    email_enabled: bool
    slack_enabled: bool
    webhook_url: Optional[str] = None
    alert_thresholds: SettingsAlertThresholds


class SettingsDataRetention(BaseModel):
    execution_logs_days: int
    events_days: int
    insights_days: int


class SettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    general: SettingsGeneral
    agents: SettingsAgents
    notifications: SettingsNotifications
    data_retention: SettingsDataRetention


class SettingsUpdate(BaseModel):
    general: Optional[dict[str, Any]] = None
    agents: Optional[dict[str, Any]] = None
    notifications: Optional[dict[str, Any]] = None
    data_retention: Optional[dict[str, Any]] = None


# Paginated Responses
class PaginatedAgents(BaseModel):
    items: List[AgentResponse] = []
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedPipelines(BaseModel):
    items: List[PipelineResponse] = []
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedExecutions(BaseModel):
    items: List[ExecutionResponse] = []
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedExecutionLogs(BaseModel):
    items: List[ExecutionLogEntry] = []
    total: int
    page: int
    page_size: int


class PaginatedDataSources(BaseModel):
    items: List[DataSourceResponse] = []
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedAnalyses(BaseModel):
    items: List[AnalysisResponse] = []
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedInsights(BaseModel):
    items: List[InsightResponse] = []
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedWorkflows(BaseModel):
    items: List[WorkflowResponse] = []
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedEvents(BaseModel):
    items: List[EventResponse] = []
    total: int
    page: int
    page_size: int


class PaginatedModels(BaseModel):
    items: List[ModelResponse] = []
    total: int
    page: int
    page_size: int
    total_pages: int