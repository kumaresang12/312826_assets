export const AGENT_TYPE_OPTIONS = ['data_processor', 'analyzer', 'reporter', 'scheduler', 'custom'] as const
export type AgentType = typeof AGENT_TYPE_OPTIONS[number]
export const AGENT_STATUS_OPTIONS = ['active', 'inactive', 'error', 'maintenance'] as const
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number]
export const PIPELINE_STATUS_OPTIONS = ['active', 'inactive', 'error', 'paused'] as const
export type PipelineStatus = typeof PIPELINE_STATUS_OPTIONS[number]
export const EXECUTION_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed', 'cancelled'] as const
export type ExecutionStatus = typeof EXECUTION_STATUS_OPTIONS[number]
export const DATA_SOURCE_TYPE_OPTIONS = ['api', 'csv', 'json', 'parquet', 'postgresql', 'mysql', 'kafka', 's3'] as const
export type DataSourceType = typeof DATA_SOURCE_TYPE_OPTIONS[number]
export const DATA_SOURCE_STATUS_OPTIONS = ['connected', 'disconnected', 'error', 'syncing'] as const
export type DataSourceStatus = typeof DATA_SOURCE_STATUS_OPTIONS[number]
export const MODEL_TYPE_OPTIONS = ['classification', 'regression', 'clustering', 'time_series', 'anomaly_detection'] as const
export type ModelType = typeof MODEL_TYPE_OPTIONS[number]
export const MODEL_STATUS_OPTIONS = ['training', 'ready', 'deployed', 'deprecated'] as const
export type ModelStatus = typeof MODEL_STATUS_OPTIONS[number]
export const ANALYSIS_TYPE_OPTIONS = ['trend', 'anomaly', 'correlation', 'forecast', 'segmentation'] as const
export type AnalysisType = typeof ANALYSIS_TYPE_OPTIONS[number]
export const ANALYSIS_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed'] as const
export type AnalysisStatus = typeof ANALYSIS_STATUS_OPTIONS[number]
export const INSIGHT_TYPE_OPTIONS = ['trend', 'anomaly', 'correlation', 'prediction', 'recommendation'] as const
export type InsightType = typeof INSIGHT_TYPE_OPTIONS[number]
export const INSIGHT_SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const
export type InsightSeverity = typeof INSIGHT_SEVERITY_OPTIONS[number]
export const INSIGHT_STATUS_OPTIONS = ['new', 'acknowledged', 'resolved', 'dismissed'] as const
export type InsightStatus = typeof INSIGHT_STATUS_OPTIONS[number]
export const EVENT_TYPE_OPTIONS = ['agent_started', 'agent_stopped', 'task_completed', 'task_failed', 'pipeline_executed', 'insight_generated', 'error', 'warning'] as const
export type EventType = typeof EVENT_TYPE_OPTIONS[number]
export const EVENT_SEVERITY_OPTIONS = ['info', 'warning', 'error', 'critical'] as const
export type EventSeverity = typeof EVENT_SEVERITY_OPTIONS[number]
export const WORKFLOW_STATUS_OPTIONS = ['draft', 'active', 'paused', 'completed', 'failed'] as const
export type WorkflowStatus = typeof WORKFLOW_STATUS_OPTIONS[number]
export type TimeRange = '1h' | '24h' | '7d' | '30d'
export interface AgentResponse {
  id: string
  name: string
  agent_type: AgentType
  status: AgentStatus
  description: string | null
  configuration: Record<string, unknown> | null
  created_at: string
  updated_at: string
}
export interface AgentCreate {
  name: string
  agent_type: AgentType
  description?: string
  configuration?: Record<string, unknown>
}
export interface AgentUpdate {
  name?: string
  description?: string
  configuration?: Record<string, unknown>
}
export interface AgentListParams {
  search?: string
  agent_type?: AgentType
  status?: AgentStatus
  page?: number
  page_size?: number
}
export interface AgentListResponse {
  items: AgentResponse[]
  total: number
  page: number
  page_size: number
}
export interface AgentMetricsResponse {
  agent_id: string
  time_range: string
  execution_count: number
  success_count: number
  failure_count: number
  avg_duration_ms: number | null
  success_rate_percent: number | null
}
export interface PipelineStep {
  order: number
  agent_id: string
  config: Record<string, unknown> | null
}
export interface PipelineResponse {
  id: string
  name: string
  description: string | null
  status: PipelineStatus
  steps: PipelineStep[] | null
  schedule: string | null
  created_at: string
  updated_at: string
}
export interface PipelineCreate {
  name: string
  description?: string
  steps?: PipelineStep[]
  schedule?: string
}
export interface PipelineUpdate {
  name?: string
  description?: string
  status?: PipelineStatus
  steps?: PipelineStep[]
  schedule?: string
}
export interface PipelineListParams {
  search?: string
  status?: PipelineStatus
  page?: number
  page_size?: number
}
export interface PipelineListResponse {
  items: PipelineResponse[]
  total: number
  page: number
  page_size: number
}
export interface ExecutionResponse {
  id: string
  pipeline_id: string
  status: ExecutionStatus
  priority: number
  started_at: string | null
  completed_at: string | null
  error_message: string | null
  created_at: string
}
export interface ExecutionDetailResponse extends ExecutionResponse {
  step_results: {
    step_name: string
    agent_id: string
    status: string
    started_at: string
    completed_at: string | null
    duration_ms: number | null
    output: Record<string, unknown> | null
    error: string | null
  }[] | null
}
export interface ExecutionLogsResponse {
  execution_id: string
  entries: {
    timestamp: string
    level: string
    message: string
  }[]
  total: number
}
export interface ExecutionListParams {
  pipeline_id?: string
  status?: ExecutionStatus
  page?: number
  page_size?: number
}
export interface ExecutionListResponse {
  items: ExecutionResponse[]
  total: number
  page: number
  page_size: number
}
export interface DataSourceResponse {
  id: string
  name: string
  source_type: DataSourceType
  status: DataSourceStatus
  description: string | null
  connection_config: Record<string, unknown> | null
  last_sync_at: string | null
  created_at: string
  updated_at: string
}
export interface DataSourceCreate {
  name: string
  source_type: DataSourceType
  description?: string
  connection_config?: Record<string, unknown>
}
export interface DataSourceUpdate {
  name?: string
  description?: string
  connection_config?: Record<string, unknown>
}
export interface DataSourceListParams {
  search?: string
  source_type?: DataSourceType
  status?: DataSourceStatus
  page?: number
  page_size?: number
}
export interface DataSourceListResponse {
  items: DataSourceResponse[]
  total: number
  page: number
  page_size: number
}
export interface ConnectionTestResult {
  success: boolean
  message: string | null
}
export interface SyncResult {
  success: boolean
  message: string | null
  synced_at: string
}
export interface ModelResponse {
  id: string
  name: string
  model_type: ModelType
  status: ModelStatus
  version: number
  description: string | null
  metrics: Record<string, unknown> | null
  created_at: string
  updated_at: string
}
export interface ModelDetailResponse extends ModelResponse {
  training_history: {
    version: string
    trained_at: string
    accuracy: number
    data_source_id: string
  }[] | null
}
export interface ModelCreate {
  name: string
  model_type: ModelType
  description?: string
}
export interface ModelUpdate {
  name?: string
  description?: string
}
export interface ModelListParams {
  search?: string
  model_type?: ModelType
  status?: ModelStatus
  page?: number
  page_size?: number
}
export interface ModelListResponse {
  items: ModelResponse[]
  total: number
  page: number
  page_size: number
}
export interface TrainModelRequest {
  data_source_id: string
}
export interface AnalysisResponse {
  id: string
  name: string
  analysis_type: AnalysisType
  status: AnalysisStatus
  description: string | null
  created_at: string
  updated_at: string
}
export interface AnalysisDetailResponse extends AnalysisResponse {
  results: Record<string, unknown> | null
  insights: {
    id: string
    title: string
    insight_type: InsightType
    severity: InsightSeverity
  }[] | null
}
export interface AnalysisCreate {
  name: string
  analysis_type: AnalysisType
  description?: string
  parameters?: Record<string, unknown>
}
export interface AnalysisUpdate {
  name?: string
  description?: string
  parameters?: Record<string, unknown>
}
export interface AnalysisListParams {
  search?: string
  analysis_type?: AnalysisType
  status?: AnalysisStatus
  page?: number
  page_size?: number
}
export interface AnalysisListResponse {
  items: AnalysisResponse[]
  total: number
  page: number
  page_size: number
}
export interface InsightResponse {
  id: string
  title: string
  insight_type: InsightType
  severity: InsightSeverity
  status: InsightStatus
  description: string
  analysis_id: string | null
  created_at: string
}
export interface InsightDetailResponse extends InsightResponse {
  recommendations: string[] | null
  related_insights: string[] | null
}
export interface InsightListParams {
  search?: string
  insight_type?: InsightType
  severity?: InsightSeverity
  status?: InsightStatus
  page?: number
  page_size?: number
}
export interface InsightListResponse {
  items: InsightResponse[]
  total: number
  page: number
  page_size: number
}
export interface InsightStatusUpdate {
  status: InsightStatus
}
export interface EventResponse {
  id: string
  event_type: EventType
  severity: EventSeverity
  message: string
  metadata: Record<string, unknown> | null
  timestamp: string
}
export interface EventListParams {
  event_type?: EventType
  severity?: EventSeverity
  page?: number
  page_size?: number
}
export interface EventListResponse {
  items: EventResponse[]
  total: number
  page: number
  page_size: number
}
export interface WorkflowResponse {
  id: string
  name: string
  status: WorkflowStatus
  description: string | null
  version: number
  created_at: string
  updated_at: string
}
export interface WorkflowDetailResponse extends WorkflowResponse {
  definition: Record<string, unknown> | null
}
export interface WorkflowCreate {
  name: string
  description?: string
  definition?: Record<string, unknown>
}
export interface WorkflowUpdate {
  name?: string
  description?: string
  status?: WorkflowStatus
  definition?: Record<string, unknown>
}
export interface WorkflowListParams {
  search?: string
  status?: WorkflowStatus
  page?: number
  page_size?: number
}
export interface WorkflowListResponse {
  items: WorkflowResponse[]
  total: number
  page: number
  page_size: number
}
export interface WorkflowExecutionResponse {
  id: string
  workflow_id: string
  status: ExecutionStatus
  started_at: string
  completed_at: string | null
}
export interface DashboardStats {
  total_agents: number
  active_agents: number
  total_pipelines: number
  active_pipelines: number
  total_executions: number
  successful_executions: number
  failed_executions: number
  total_insights: number
  new_insights: number
  total_data_sources: number
  connected_data_sources: number
}
export interface SettingsResponse {
  id: string
  settings: Record<string, unknown>
  updated_at: string
}
export interface SettingsUpdate {
  settings?: Record<string, unknown>
}