export const AGENT_TYPE_OPTIONS = ['orchestrator', 'analyst', 'specialist', 'coordinator'] as const;
export type AgentType = typeof AGENT_TYPE_OPTIONS[number];
export const AGENT_STATUS_OPTIONS = ['active', 'inactive', 'busy', 'error'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];
export const AUTONOMY_LEVEL_OPTIONS = ['low', 'medium', 'high', 'full'] as const;
export type AutonomyLevel = typeof AUTONOMY_LEVEL_OPTIONS[number];
export const PIPELINE_TYPE_OPTIONS = ['analysis', 'etl', 'monitoring', 'reporting'] as const;
export type PipelineType = typeof PIPELINE_TYPE_OPTIONS[number];
export const PIPELINE_STATUS_OPTIONS = ['draft', 'active', 'paused', 'archived'] as const;
export type PipelineStatus = typeof PIPELINE_STATUS_OPTIONS[number];
export const EXECUTION_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed', 'cancelled'] as const;
export type ExecutionStatus = typeof EXECUTION_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'normal', 'high'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const DATA_SOURCE_TYPE_OPTIONS = ['csv', 'json', 'parquet', 'postgresql', 'mysql', 'api', 'kafka', 's3'] as const;
export type DataSourceType = typeof DATA_SOURCE_TYPE_OPTIONS[number];
export const DATA_SOURCE_STATUS_OPTIONS = ['connected', 'disconnected', 'error', 'syncing'] as const;
export type DataSourceStatus = typeof DATA_SOURCE_STATUS_OPTIONS[number];
export const ANALYSIS_TYPE_OPTIONS = ['descriptive', 'predictive', 'diagnostic', 'prescriptive'] as const;
export type AnalysisType = typeof ANALYSIS_TYPE_OPTIONS[number];
export const ANALYSIS_STATUS_OPTIONS = ['draft', 'running', 'completed', 'failed'] as const;
export type AnalysisStatus = typeof ANALYSIS_STATUS_OPTIONS[number];
export const INSIGHT_TYPE_OPTIONS = ['trend', 'anomaly', 'correlation', 'prediction', 'recommendation'] as const;
export type InsightType = typeof INSIGHT_TYPE_OPTIONS[number];
export const INSIGHT_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type InsightPriority = typeof INSIGHT_PRIORITY_OPTIONS[number];
export const INSIGHT_STATUS_OPTIONS = ['new', 'reviewed', 'actioned', 'dismissed'] as const;
export type InsightStatus = typeof INSIGHT_STATUS_OPTIONS[number];
export const WORKFLOW_TYPE_OPTIONS = ['customer_analytics', 'financial_analysis', 'operational_monitoring', 'custom'] as const;
export type WorkflowType = typeof WORKFLOW_TYPE_OPTIONS[number];
export const WORKFLOW_STATUS_OPTIONS = ['draft', 'active', 'paused', 'completed', 'failed'] as const;
export type WorkflowStatus = typeof WORKFLOW_STATUS_OPTIONS[number];
export const MESSAGE_TYPE_OPTIONS = ['task_assignment', 'status_update', 'data_exchange', 'query', 'response', 'error'] as const;
export type MessageType = typeof MESSAGE_TYPE_OPTIONS[number];
export const MESSAGE_STATUS_OPTIONS = ['pending', 'delivered', 'processed', 'failed'] as const;
export type MessageStatus = typeof MESSAGE_STATUS_OPTIONS[number];
export const EVENT_ENTITY_TYPE_OPTIONS = ['agent', 'pipeline', 'execution', 'data_source', 'analysis', 'workflow', 'message'] as const;
export type EventEntityType = typeof EVENT_ENTITY_TYPE_OPTIONS[number];
export const EVENT_TYPE_OPTIONS = ['created', 'updated', 'deleted', 'started', 'completed', 'failed', 'cancelled'] as const;
export type EventType = typeof EVENT_TYPE_OPTIONS[number];
export const LOG_LEVEL_OPTIONS = ['debug', 'info', 'warning', 'error'] as const;
export type LogLevel = typeof LOG_LEVEL_OPTIONS[number];
export const STAGE_TYPE_OPTIONS = ['data_ingestion', 'transformation', 'analysis', 'validation', 'output'] as const;
export type StageType = typeof STAGE_TYPE_OPTIONS[number];
export const STAGE_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed', 'skipped'] as const;
export type StageStatus = typeof STAGE_STATUS_OPTIONS[number];
export const STEP_TYPE_OPTIONS = ['analysis', 'pipeline', 'notification', 'approval', 'condition'] as const;
export type StepType = typeof STEP_TYPE_OPTIONS[number];
export const TRIGGER_TYPE_OPTIONS = ['manual', 'scheduled', 'event', 'webhook'] as const;
export type TriggerType = typeof TRIGGER_TYPE_OPTIONS[number];
export const NOTIFICATION_CHANNEL_OPTIONS = ['email', 'slack', 'webhook'] as const;
export type NotificationChannel = typeof NOTIFICATION_CHANNEL_OPTIONS[number];
export const VIZ_TYPE_OPTIONS = ['line', 'bar', 'pie', 'scatter', 'heatmap', 'table'] as const;
export type VizType = typeof VIZ_TYPE_OPTIONS[number];
export const SYSTEM_HEALTH_OPTIONS = ['healthy', 'degraded', 'unhealthy'] as const;
export type SystemHealth = typeof SYSTEM_HEALTH_OPTIONS[number];
export interface AgentResponse {
  id: string;
  name: string;
  description: string | null;
  agent_type: AgentType;
  status: AgentStatus;
  capabilities: string[];
  autonomy_level: AutonomyLevel;
  max_concurrent_tasks: number;
  current_tasks: number;
  total_tasks_completed: number;
  last_active_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface AgentCreate {
  name: string;
  description?: string;
  agent_type: AgentType;
  capabilities?: string[];
  configuration?: Record<string, unknown>;
  autonomy_level?: AutonomyLevel;
  max_concurrent_tasks?: number;
}
export interface AgentUpdate {
  name?: string;
  description?: string;
  capabilities?: string[];
  configuration?: Record<string, unknown>;
  autonomy_level?: AutonomyLevel;
  max_concurrent_tasks?: number;
  status?: 'active' | 'inactive';
}
export interface AgentListParams {
  search?: string;
  agent_type?: AgentType;
  status?: AgentStatus;
  capability?: string;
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
export interface AgentMetricsResponse {
  agent_id: string;
  time_range: string;
  tasks_completed: number;
  tasks_failed: number;
  avg_task_duration_ms: number;
  success_rate: number;
  messages_sent: number;
  messages_received: number;
  cpu_usage_avg: number;
  memory_usage_avg: number;
}
export interface RetryPolicy {
  max_retries?: number;
  retry_delay_seconds?: number;
  exponential_backoff?: boolean;
}
export interface PipelineStage {
  id?: string;
  name: string;
  stage_type: StageType;
  configuration?: Record<string, unknown>;
  depends_on?: string[];
}
export interface PipelineResponse {
  id: string;
  name: string;
  description: string | null;
  pipeline_type: PipelineType;
  status: PipelineStatus;
  stages: PipelineStage[];
  schedule: string | null;
  timeout_seconds: number;
  retry_policy: RetryPolicy;
  assigned_agents: string[];
  total_executions: number;
  successful_executions: number;
  last_run_at: string | null;
  next_run_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface PipelineCreate {
  name: string;
  description?: string;
  pipeline_type: PipelineType;
  stages?: PipelineStage[];
  schedule?: string | null;
  timeout_seconds?: number;
  retry_policy?: RetryPolicy;
  assigned_agents?: string[];
}
export interface PipelineUpdate {
  name?: string;
  description?: string;
  stages?: PipelineStage[];
  schedule?: string | null;
  timeout_seconds?: number;
  retry_policy?: RetryPolicy;
  assigned_agents?: string[];
  status?: PipelineStatus;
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
export interface PipelineExecuteRequest {
  parameters?: Record<string, unknown>;
  priority?: Priority;
}
export interface StageResult {
  stage_id: string;
  stage_name: string;
  status: StageStatus;
  started_at: string | null;
  completed_at: string | null;
  duration_ms: number | null;
  output: Record<string, unknown> | null;
  error_message: string | null;
}
export interface ExecutionResponse {
  id: string;
  pipeline_id: string;
  pipeline_name: string;
  status: ExecutionStatus;
  priority: Priority;
  current_stage: string | null;
  progress_percent: number;
  started_at: string | null;
  completed_at: string | null;
  duration_ms: number | null;
  error_message: string | null;
  created_at: string;
}
export interface ExecutionDetailResponse {
  id: string;
  pipeline_id: string;
  pipeline_name: string;
  status: ExecutionStatus;
  priority: Priority;
  parameters: Record<string, unknown>;
  stage_results: StageResult[];
  current_stage: string | null;
  progress_percent: number;
  started_at: string | null;
  completed_at: string | null;
  duration_ms: number | null;
  error_message: string | null;
  retry_count: number;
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
export interface ExecutionLogEntry {
  timestamp: string;
  level: LogLevel;
  stage: string | null;
  message: string;
  details: Record<string, unknown> | null;
}
export interface ExecutionLogsParams {
  level?: LogLevel;
  page?: number;
  page_size?: number;
}
export interface ExecutionLogsResponse {
  items: ExecutionLogEntry[];
  total: number;
  page: number;
  page_size: number;
}
export interface DataSourceResponse {
  id: string;
  name: string;
  description: string | null;
  source_type: DataSourceType;
  status: DataSourceStatus;
  sync_schedule: string | null;
  last_sync_at: string | null;
  next_sync_at: string | null;
  records_count: number | null;
  schema_fields: string[];
  created_at: string;
  updated_at: string;
}
export interface DataSourceCreate {
  name: string;
  description?: string;
  source_type: DataSourceType;
  connection_config: Record<string, unknown>;
  sync_schedule?: string | null;
  schema_config?: Record<string, unknown> | null;
}
export interface DataSourceUpdate {
  name?: string;
  description?: string;
  connection_config?: Record<string, unknown>;
  sync_schedule?: string | null;
  schema_config?: Record<string, unknown> | null;
}
export interface DataSourceListParams {
  search?: string;
  source_type?: DataSourceType;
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
export interface ConnectionTestResponse {
  success: boolean;
  message: string;
  latency_ms: number | null;
  details: Record<string, unknown> | null;
}
export interface Visualization {
  type: VizType;
  title: string;
  data: Record<string, unknown>;
}
export interface AnalysisResults {
  summary: string | null;
  statistics: Record<string, unknown> | null;
  visualizations: Visualization[];
  methodology: string | null;
  confidence_score: number | null;
}
export interface AnalysisResponse {
  id: string;
  name: string;
  description: string | null;
  analysis_type: AnalysisType;
  status: AnalysisStatus;
  data_source_id: string;
  data_source_name: string;
  target_fields: string[];
  started_at: string | null;
  completed_at: string | null;
  insights_count: number;
  created_at: string;
  updated_at: string;
}
export interface AnalysisDetailResponse {
  id: string;
  name: string;
  description: string | null;
  analysis_type: AnalysisType;
  status: AnalysisStatus;
  data_source_id: string;
  data_source_name: string;
  configuration: Record<string, unknown>;
  target_fields: string[];
  filters: Record<string, unknown> | null;
  results: AnalysisResults;
  started_at: string | null;
  completed_at: string | null;
  duration_ms: number | null;
  insights_count: number;
  created_at: string;
  updated_at: string;
}
export interface AnalysisCreate {
  name: string;
  description?: string;
  analysis_type: AnalysisType;
  data_source_id: string;
  configuration?: Record<string, unknown>;
  target_fields?: string[];
  filters?: Record<string, unknown> | null;
}
export interface AnalysisUpdate {
  name?: string;
  description?: string;
  configuration?: Record<string, unknown>;
  target_fields?: string[];
  filters?: Record<string, unknown> | null;
}
export interface AnalysisListParams {
  search?: string;
  analysis_type?: AnalysisType;
  status?: AnalysisStatus;
  data_source_id?: string;
  sort_by?: 'name' | 'created_at' | 'completed_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AnalysisListResponse {
  items: AnalysisResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface InsightResponse {
  id: string;
  analysis_id: string;
  analysis_name: string;
  insight_type: InsightType;
  title: string;
  summary: string;
  priority: InsightPriority;
  confidence_score: number;
  status: InsightStatus;
  created_at: string;
}
export interface InsightDetailResponse {
  id: string;
  analysis_id: string;
  analysis_name: string;
  insight_type: InsightType;
  title: string;
  summary: string;
  detailed_explanation: string;
  priority: InsightPriority;
  confidence_score: number;
  supporting_data: Record<string, unknown>;
  visualizations: Visualization[];
  recommended_actions: string[];
  status: InsightStatus;
  reviewed_at: string | null;
  reviewed_by: string | null;
  created_at: string;
}
export interface InsightStatusUpdate {
  status: InsightStatus;
  notes?: string | null;
}
export interface InsightListParams {
  search?: string;
  analysis_id?: string;
  insight_type?: InsightType;
  priority?: InsightPriority;
  status?: InsightStatus;
  sort_by?: 'created_at' | 'confidence_score' | 'priority';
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
export interface TriggerConfig {
  trigger_type?: TriggerType;
  schedule?: string | null;
  event_filters?: Record<string, unknown> | null;
}
export interface NotificationConfig {
  on_success?: boolean;
  on_failure?: boolean;
  channels?: NotificationChannel[];
}
export interface WorkflowStep {
  id?: string;
  name: string;
  step_type: StepType;
  configuration?: Record<string, unknown>;
  depends_on?: string[];
  timeout_seconds?: number;
}
export interface WorkflowResponse {
  id: string;
  name: string;
  description: string | null;
  workflow_type: WorkflowType;
  status: WorkflowStatus;
  steps_count: number;
  trigger_config: TriggerConfig;
  total_runs: number;
  successful_runs: number;
  last_run_at: string | null;
  next_run_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface WorkflowDetailResponse {
  id: string;
  name: string;
  description: string | null;
  workflow_type: WorkflowType;
  status: WorkflowStatus;
  steps: WorkflowStep[];
  trigger_config: TriggerConfig;
  notification_config: NotificationConfig;
  current_step: string | null;
  total_runs: number;
  successful_runs: number;
  last_run_at: string | null;
  next_run_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface WorkflowCreate {
  name: string;
  description?: string;
  workflow_type: WorkflowType;
  steps?: WorkflowStep[];
  trigger_config?: TriggerConfig;
  notification_config?: NotificationConfig;
}
export interface WorkflowUpdate {
  name?: string;
  description?: string;
  steps?: WorkflowStep[];
  trigger_config?: TriggerConfig;
  notification_config?: NotificationConfig;
  status?: 'draft' | 'active' | 'paused';
}
export interface WorkflowListParams {
  search?: string;
  status?: WorkflowStatus;
  workflow_type?: WorkflowType;
  sort_by?: 'name' | 'created_at' | 'last_run_at';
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
export interface MessageResponse {
  id: string;
  target_agent_id: string;
  target_agent_name: string;
  source_agent_id: string | null;
  source_agent_name: string | null;
  message_type: MessageType;
  status: MessageStatus;
  correlation_id: string | null;
  priority: Priority;
  created_at: string;
  delivered_at: string | null;
  processed_at: string | null;
}
export interface MessageDetailResponse {
  id: string;
  target_agent_id: string;
  target_agent_name: string;
  source_agent_id: string | null;
  source_agent_name: string | null;
  message_type: MessageType;
  status: MessageStatus;
  payload: Record<string, unknown>;
  response_payload: Record<string, unknown> | null;
  correlation_id: string | null;
  priority: Priority;
  ttl_seconds: number;
  error_message: string | null;
  created_at: string;
  delivered_at: string | null;
  processed_at: string | null;
}
export interface MessageCreate {
  target_agent_id: string;
  source_agent_id?: string | null;
  message_type: MessageType;
  payload: Record<string, unknown>;
  correlation_id?: string | null;
  priority?: Priority;
  ttl_seconds?: number;
}
export interface MessageListParams {
  agent_id?: string;
  correlation_id?: string;
  message_type?: MessageType;
  status?: MessageStatus;
  created_after?: string;
  created_before?: string;
  sort_by?: 'created_at' | 'processed_at';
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
export interface EventResponse {
  id: string;
  entity_type: EventEntityType;
  entity_id: string;
  entity_name: string;
  event_type: EventType;
  actor: string | null;
  changes: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}
export interface EventListParams {
  entity_type?: EventEntityType;
  entity_id?: string;
  event_type?: EventType;
  created_after?: string;
  created_before?: string;
  sort_by?: 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface EventListResponse {
  items: EventResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStatsResponse {
  total_agents: number;
  active_agents: number;
  busy_agents: number;
  total_pipelines: number;
  active_pipelines: number;
  running_executions: number;
  completed_today: number;
  failed_today: number;
  total_data_sources: number;
  connected_data_sources: number;
  total_analyses: number;
  active_workflows: number;
  new_insights: number;
  system_health: SystemHealth;
}
export interface ActivityItem {
  id: string;
  activity_type: string;
  title: string;
  description: string;
  entity_type: string;
  entity_id: string;
  timestamp: string;
}
export interface ActivityResponse {
  items: ActivityItem[];
}
export interface TimeSeriesPoint {
  timestamp: string;
  value: number;
}
export interface PerformanceMetricsResponse {
  time_range: string;
  avg_execution_time_ms: number;
  avg_agent_response_time_ms: number;
  total_executions: number;
  success_rate: number;
  throughput_per_hour: number;
  cpu_utilization: number;
  memory_utilization: number;
  message_queue_depth: number;
  time_series: TimeSeriesPoint[];
}
export interface SecuritySettings {
  require_mfa?: boolean;
  session_timeout_minutes?: number;
  ip_whitelist?: string[];
  audit_retention_days?: number;
}
export interface SettingsResponse {
  id: string;
  organization_name: string;
  default_autonomy_level: AutonomyLevel;
  max_concurrent_executions: number;
  default_timeout_seconds: number;
  enable_auto_scaling: boolean;
  retention_days: number;
  notification_settings: NotificationConfig;
  security_settings: SecuritySettings;
  updated_at: string;
}
export interface SettingsUpdate {
  organization_name?: string;
  default_autonomy_level?: AutonomyLevel;
  max_concurrent_executions?: number;
  default_timeout_seconds?: number;
  enable_auto_scaling?: boolean;
  retention_days?: number;
  notification_settings?: NotificationConfig;
  security_settings?: SecuritySettings;
}