export const AGENT_TYPE_OPTIONS = ['orchestrator', 'ingestion', 'analysis', 'ml', 'insights', 'visualization'] as const;
export type AgentType = typeof AGENT_TYPE_OPTIONS[number];
export const AGENT_STATUS_OPTIONS = ['active', 'idle', 'busy', 'error', 'offline'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];
export const PIPELINE_TYPE_OPTIONS = ['data_ingestion', 'analysis', 'ml_training', 'insights_generation', 'visualization', 'composite'] as const;
export type PipelineType = typeof PIPELINE_TYPE_OPTIONS[number];
export const PIPELINE_STATUS_OPTIONS = ['draft', 'active', 'paused', 'completed', 'failed'] as const;
export type PipelineStatus = typeof PIPELINE_STATUS_OPTIONS[number];
export const EXECUTION_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed', 'cancelled'] as const;
export type ExecutionStatus = typeof EXECUTION_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'normal', 'high'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const SOURCE_TYPE_OPTIONS = ['csv', 'json', 'parquet', 'postgresql', 'mysql', 'snowflake', 'bigquery', 'api', 'kafka'] as const;
export type SourceType = typeof SOURCE_TYPE_OPTIONS[number];
export const DATA_SOURCE_STATUS_OPTIONS = ['connected', 'disconnected', 'error', 'syncing'] as const;
export type DataSourceStatus = typeof DATA_SOURCE_STATUS_OPTIONS[number];
export const INSIGHT_TYPE_OPTIONS = ['trend', 'anomaly', 'correlation', 'prediction', 'recommendation', 'summary'] as const;
export type InsightType = typeof INSIGHT_TYPE_OPTIONS[number];
export const SEVERITY_OPTIONS = ['info', 'low', 'medium', 'high', 'critical'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const INSIGHT_STATUS_OPTIONS = ['new', 'acknowledged', 'resolved', 'dismissed'] as const;
export type InsightStatus = typeof INSIGHT_STATUS_OPTIONS[number];
export const MESSAGE_TYPE_OPTIONS = ['task_assignment', 'status_update', 'data_exchange', 'query', 'response', 'error', 'heartbeat'] as const;
export type MessageType = typeof MESSAGE_TYPE_OPTIONS[number];
export const WORKFLOW_TYPE_OPTIONS = ['sequential', 'parallel', 'conditional', 'iterative'] as const;
export type WorkflowType = typeof WORKFLOW_TYPE_OPTIONS[number];
export const WORKFLOW_STATUS_OPTIONS = ['draft', 'active', 'paused', 'archived'] as const;
export type WorkflowStatus = typeof WORKFLOW_STATUS_OPTIONS[number];
export const SEGMENT_TYPE_OPTIONS = ['behavioral', 'demographic', 'value_based', 'lifecycle', 'custom'] as const;
export type SegmentType = typeof SEGMENT_TYPE_OPTIONS[number];
export const MODEL_TYPE_OPTIONS = ['classification', 'regression', 'clustering', 'time_series', 'anomaly_detection', 'recommendation'] as const;
export type ModelType = typeof MODEL_TYPE_OPTIONS[number];
export const MODEL_STATUS_OPTIONS = ['training', 'ready', 'deployed', 'deprecated', 'failed'] as const;
export type ModelStatus = typeof MODEL_STATUS_OPTIONS[number];
export const LOG_LEVEL_OPTIONS = ['debug', 'info', 'warning', 'error'] as const;
export type LogLevel = typeof LOG_LEVEL_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['agent', 'pipeline', 'execution', 'data_source', 'workflow', 'model', 'segment', 'insight'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const ACTION_OPTIONS = ['create', 'update', 'delete', 'execute', 'start', 'stop', 'deploy'] as const;
export type Action = typeof ACTION_OPTIONS[number];
export const LLM_PROVIDER_OPTIONS = ['openai', 'anthropic', 'azure', 'local'] as const;
export type LLMProvider = typeof LLM_PROVIDER_OPTIONS[number];
export const WEBHOOK_EVENT_OPTIONS = ['execution.completed', 'execution.failed', 'insight.generated', 'agent.error', 'data_source.sync_completed'] as const;
export type WebhookEvent = typeof WEBHOOK_EVENT_OPTIONS[number];
export const TIME_RANGE_OPTIONS = ['1h', '6h', '24h', '7d', '30d'] as const;
export type TimeRange = typeof TIME_RANGE_OPTIONS[number];
export const ANALYSIS_TYPE_OPTIONS = ['churn_prediction', 'ltv_calculation', 'behavioral_analysis', 'cohort_analysis'] as const;
export type AnalysisType = typeof ANALYSIS_TYPE_OPTIONS[number];
export interface AgentResponse {
  id: string;
  name: string;
  description: string | null;
  agent_type: AgentType;
  status: AgentStatus;
  configuration: Record<string, unknown>;
  capabilities: string[];
  max_concurrent_tasks: number;
  current_task_count: number;
  last_active_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface AgentCreate {
  name: string;
  description?: string;
  agent_type: AgentType;
  configuration?: Record<string, unknown>;
  capabilities?: string[];
  max_concurrent_tasks?: number;
}
export interface AgentUpdate {
  name?: string;
  description?: string;
  configuration?: Record<string, unknown>;
  capabilities?: string[];
  max_concurrent_tasks?: number;
}
export interface AgentListParams {
  search?: string;
  agent_type?: AgentType;
  status?: AgentStatus;
  sort_by?: 'name' | 'created_at' | 'last_active_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AgentListResponse {
  items: AgentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface RetryPolicy {
  max_retries?: number;
  retry_delay_seconds?: number;
  exponential_backoff?: boolean;
}
export interface PipelineStep {
  step_id: string;
  name?: string;
  agent_type: AgentType;
  action: string;
  parameters?: Record<string, unknown>;
  depends_on?: string[];
  timeout_seconds?: number;
}
export interface PipelineResponse {
  id: string;
  name: string;
  description: string | null;
  pipeline_type: PipelineType;
  status: PipelineStatus;
  steps: PipelineStep[];
  schedule_cron: string | null;
  timeout_seconds: number;
  retry_policy: RetryPolicy;
  last_run_at: string | null;
  next_run_at: string | null;
  total_executions: number;
  successful_executions: number;
  created_at: string;
  updated_at: string;
}
export interface PipelineCreate {
  name: string;
  description?: string;
  pipeline_type: PipelineType;
  steps?: PipelineStep[];
  schedule_cron?: string | null;
  timeout_seconds?: number;
  retry_policy?: RetryPolicy;
}
export interface PipelineUpdate {
  name?: string;
  description?: string;
  steps?: PipelineStep[];
  status?: 'draft' | 'active' | 'paused';
  schedule_cron?: string | null;
  timeout_seconds?: number;
  retry_policy?: RetryPolicy;
}
export interface PipelineListParams {
  search?: string;
  status?: PipelineStatus;
  pipeline_type?: PipelineType;
  sort_by?: 'name' | 'created_at' | 'last_run_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PipelineListResponse {
  items: PipelineResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface StepResult {
  step_id: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  started_at: string | null;
  completed_at: string | null;
  output: Record<string, unknown> | null;
  error_message: string | null;
}
export interface ExecutionResponse {
  id: string;
  pipeline_id: string;
  pipeline_name: string;
  status: ExecutionStatus;
  priority: Priority;
  parameters: Record<string, unknown>;
  current_step: string | null;
  progress_percent: number;
  started_at: string | null;
  completed_at: string | null;
  duration_ms: number | null;
  error_message: string | null;
  step_results: StepResult[];
  created_at: string;
}
export interface ExecutionListParams {
  pipeline_id?: string;
  status?: ExecutionStatus;
  started_after?: string;
  started_before?: string;
  sort_by?: 'started_at' | 'completed_at' | 'duration_ms';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ExecutionListResponse {
  items: ExecutionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface LogEntryResponse {
  id: string;
  execution_id: string;
  step_id: string | null;
  level: LogLevel;
  message: string;
  metadata: Record<string, unknown> | null;
  timestamp: string;
}
export interface LogListParams {
  level?: LogLevel;
  page?: number;
  page_size?: number;
}
export interface LogListResponse {
  items: LogEntryResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DataSourceResponse {
  id: string;
  name: string;
  description: string | null;
  source_type: SourceType;
  status: DataSourceStatus;
  connection_config: Record<string, unknown>;
  sync_schedule_cron: string | null;
  schema_definition: Record<string, unknown> | null;
  last_sync_at: string | null;
  record_count: number | null;
  created_at: string;
  updated_at: string;
}
export interface DataSourceCreate {
  name: string;
  description?: string;
  source_type: SourceType;
  connection_config: Record<string, unknown>;
  sync_schedule_cron?: string | null;
  schema_definition?: Record<string, unknown> | null;
}
export interface DataSourceUpdate {
  name?: string;
  description?: string;
  connection_config?: Record<string, unknown>;
  sync_schedule_cron?: string | null;
  schema_definition?: Record<string, unknown> | null;
}
export interface DataSourceListParams {
  search?: string;
  source_type?: SourceType;
  status?: DataSourceStatus;
  sort_by?: 'name' | 'created_at' | 'last_sync_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DataSourceListResponse {
  items: DataSourceResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface InsightResponse {
  id: string;
  execution_id: string | null;
  insight_type: InsightType;
  title: string;
  description: string;
  severity: Severity;
  confidence_score: number;
  status: InsightStatus;
  data_points: Record<string, unknown> | null;
  visualization_config: Record<string, unknown> | null;
  recommendations: string[];
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface InsightUpdate {
  status?: InsightStatus;
  notes?: string;
}
export interface InsightListParams {
  search?: string;
  insight_type?: InsightType;
  severity?: Severity;
  status?: InsightStatus;
  execution_id?: string;
  sort_by?: 'created_at' | 'severity' | 'confidence_score';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface InsightListResponse {
  items: InsightResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MessageResponse {
  id: string;
  sender_agent_id: string;
  sender_agent_name: string;
  receiver_agent_id: string | null;
  receiver_agent_name: string | null;
  message_type: MessageType;
  correlation_id: string | null;
  payload: Record<string, unknown>;
  priority: Priority;
  created_at: string;
}
export interface MessageCreate {
  sender_agent_id: string;
  receiver_agent_id?: string | null;
  message_type: MessageType;
  correlation_id?: string | null;
  payload: Record<string, unknown>;
  priority?: Priority;
}
export interface MessageListParams {
  sender_agent_id?: string;
  receiver_agent_id?: string;
  message_type?: MessageType;
  correlation_id?: string;
  created_after?: string;
  created_before?: string;
  sort_by?: 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MessageListResponse {
  items: MessageResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface WorkflowResponse {
  id: string;
  name: string;
  description: string | null;
  workflow_type: WorkflowType;
  status: WorkflowStatus;
  definition: Record<string, unknown>;
  trigger_config: Record<string, unknown> | null;
  last_modified_at: string;
  created_at: string;
  updated_at: string;
}
export interface WorkflowCreate {
  name: string;
  description?: string;
  workflow_type: WorkflowType;
  definition?: Record<string, unknown>;
  trigger_config?: Record<string, unknown> | null;
}
export interface WorkflowUpdate {
  name?: string;
  description?: string;
  definition?: Record<string, unknown>;
  trigger_config?: Record<string, unknown> | null;
}
export interface WorkflowListParams {
  search?: string;
  status?: WorkflowStatus;
  workflow_type?: WorkflowType;
  sort_by?: 'name' | 'created_at' | 'last_modified_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface WorkflowListResponse {
  items: WorkflowResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CustomerSegmentResponse {
  id: string;
  name: string;
  description: string | null;
  segment_type: SegmentType;
  criteria: Record<string, unknown>;
  data_source_id: string | null;
  customer_count: number;
  average_ltv: number | null;
  churn_risk_score: number | null;
  last_analyzed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface CustomerSegmentCreate {
  name: string;
  description?: string;
  segment_type: SegmentType;
  criteria: Record<string, unknown>;
  data_source_id?: string | null;
}
export interface CustomerSegmentUpdate {
  name?: string;
  description?: string;
  criteria?: Record<string, unknown>;
}
export interface CustomerSegmentListParams {
  search?: string;
  segment_type?: SegmentType;
  sort_by?: 'name' | 'created_at' | 'customer_count';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface CustomerSegmentListResponse {
  items: CustomerSegmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MLModelResponse {
  id: string;
  name: string;
  description: string | null;
  model_type: ModelType;
  algorithm: string;
  status: ModelStatus;
  hyperparameters: Record<string, unknown>;
  feature_columns: string[];
  target_column: string | null;
  accuracy: number | null;
  precision_score: number | null;
  recall_score: number | null;
  f1_score: number | null;
  training_duration_ms: number | null;
  last_trained_at: string | null;
  deployed_at: string | null;
  version: string;
  created_at: string;
  updated_at: string;
}
export interface MLModelCreate {
  name: string;
  description?: string;
  model_type: ModelType;
  algorithm: string;
  hyperparameters?: Record<string, unknown>;
  feature_columns?: string[];
  target_column?: string | null;
}
export interface MLModelUpdate {
  name?: string;
  description?: string;
  hyperparameters?: Record<string, unknown>;
}
export interface MLModelListParams {
  search?: string;
  model_type?: ModelType;
  status?: ModelStatus;
  sort_by?: 'name' | 'created_at' | 'accuracy';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MLModelListResponse {
  items: MLModelResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TimeSeriesDataPoint {
  timestamp: string;
  value: number;
}
export interface AgentUtilization {
  agent_id: string;
  agent_name: string;
  utilization_percent: number;
}
export interface DashboardMetricsResponse {
  total_agents: number;
  active_agents: number;
  total_pipelines: number;
  active_pipelines: number;
  total_executions: number;
  successful_executions: number;
  failed_executions: number;
  average_execution_time_ms: number;
  total_insights: number;
  critical_insights: number;
  data_sources_connected: number;
  total_records_processed: number;
  execution_trend: TimeSeriesDataPoint[];
  agent_utilization: AgentUtilization[];
}
export interface AgentPerformanceResponse {
  agent_id: string;
  agent_name: string;
  tasks_completed: number;
  tasks_failed: number;
  average_task_duration_ms: number;
  success_rate: number;
  messages_sent: number;
  messages_received: number;
  uptime_percent: number;
}
export interface PipelineMetricsResponse {
  pipeline_id: string;
  pipeline_name: string;
  total_executions: number;
  successful_executions: number;
  failed_executions: number;
  average_duration_ms: number;
  p50_duration_ms: number;
  p95_duration_ms: number;
  p99_duration_ms: number;
  success_rate: number;
}
export interface DataSourceQuality {
  data_source_id: string;
  data_source_name: string;
  quality_score: number;
  issues_count: number;
}
export interface DataQualityMetricsResponse {
  overall_quality_score: number;
  completeness_score: number;
  accuracy_score: number;
  consistency_score: number;
  timeliness_score: number;
  total_records: number;
  valid_records: number;
  invalid_records: number;
  data_source_scores: DataSourceQuality[];
}
export interface AuditLogResponse {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  action: Action;
  user_id: string | null;
  changes: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}
export interface AuditLogListParams {
  entity_type?: EntityType;
  entity_id?: string;
  action?: Action;
  user_id?: string;
  created_after?: string;
  created_before?: string;
  sort_by?: 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface SettingsResponse {
  default_execution_timeout_seconds: number;
  max_concurrent_executions: number;
  retention_days: number;
  enable_auto_scaling: boolean;
  notification_email: string | null;
  slack_webhook_url: string | null;
  enable_audit_logging: boolean;
  llm_provider: LLMProvider;
  llm_model: string;
  llm_temperature: number;
  updated_at: string;
}
export interface SettingsUpdate {
  default_execution_timeout_seconds?: number;
  max_concurrent_executions?: number;
  retention_days?: number;
  enable_auto_scaling?: boolean;
  notification_email?: string | null;
  slack_webhook_url?: string | null;
  enable_audit_logging?: boolean;
  llm_provider?: LLMProvider;
  llm_model?: string;
  llm_temperature?: number;
}
export interface WebhookResponse {
  id: string;
  name: string;
  url: string;
  event_types: string[];
  headers: Record<string, string> | null;
  is_active: boolean;
  last_triggered_at: string | null;
  failure_count: number;
  created_at: string;
  updated_at: string;
}
export interface WebhookCreate {
  name: string;
  url: string;
  event_types: WebhookEvent[];
  secret?: string | null;
  headers?: Record<string, string> | null;
  is_active?: boolean;
}
export interface WebhookUpdate {
  name?: string;
  url?: string;
  event_types?: WebhookEvent[];
  secret?: string | null;
  headers?: Record<string, string> | null;
  is_active?: boolean;
}
export interface WebhookListParams {
  event_type?: WebhookEvent;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface WebhookListResponse {
  items: WebhookResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ExecutePipelineRequest {
  parameters?: Record<string, unknown>;
  priority?: Priority;
}
export interface AnalyzeSegmentRequest {
  analysis_types?: AnalysisType[];
}
export interface TrainModelRequest {
  data_source_id?: string;
  hyperparameters?: Record<string, unknown>;
}
export interface ConnectionTestResponse {
  success: boolean;
  message: string;
  latency_ms: number;
}
export interface WebhookTestResponse {
  success: boolean;
  status_code: number;
  response_time_ms: number;
  message: string;
}