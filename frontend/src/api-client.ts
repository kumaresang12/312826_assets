import type { AgentResponse, AgentCreate, AgentUpdate, AgentListParams, AgentListResponse, AgentMetricsResponse, PipelineResponse, PipelineCreate, PipelineUpdate, PipelineListParams, PipelineListResponse, ExecutionResponse, ExecutionDetailResponse, ExecutionListParams, ExecutionListResponse, ExecutionLogsResponse, DataSourceResponse, DataSourceCreate, DataSourceUpdate, DataSourceListParams, DataSourceListResponse, ConnectionTestResult, SyncResult, AnalysisResponse, AnalysisDetailResponse, AnalysisCreate, AnalysisUpdate, AnalysisListParams, AnalysisListResponse, InsightResponse, InsightDetailResponse, InsightListParams, InsightListResponse, InsightStatusUpdate, WorkflowResponse, WorkflowDetailResponse, WorkflowCreate, WorkflowUpdate, WorkflowListParams, WorkflowListResponse, WorkflowExecutionResponse, ModelResponse, ModelDetailResponse, ModelCreate, ModelUpdate, ModelListParams, ModelListResponse, TrainModelRequest, EventListParams, EventListResponse, SettingsResponse, SettingsUpdate, TimeRange, AgentType } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { headers: { 'Content-Type': 'application/json' }, ...options });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
function buildParams(params: object): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const str = q.toString();
  return str ? `?${str}` : '';
}
export async function health_check(): Promise<{ status: string; timestamp: string }> {
  return request('/api/v1/health');
}
export async function list_agents(params: AgentListParams = {}): Promise<AgentListResponse> {
  return request(`/api/v1/agents${buildParams(params)}`);
}
export async function create_agent(data: AgentCreate): Promise<AgentResponse> {
  return request('/api/v1/agents', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_agent(agent_id: string): Promise<AgentResponse> {
  return request(`/api/v1/agents/${agent_id}`);
}
export async function update_agent(agent_id: string, data: AgentUpdate): Promise<AgentResponse> {
  return request(`/api/v1/agents/${agent_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_agent(agent_id: string): Promise<void> {
  return request(`/api/v1/agents/${agent_id}`, { method: 'DELETE' });
}
export async function get_agent_metrics(agent_id: string, time_range?: TimeRange): Promise<AgentMetricsResponse> {
  return request(`/api/v1/agents/${agent_id}/metrics${buildParams({ time_range })}`);
}
export async function list_pipelines(params: PipelineListParams = {}): Promise<PipelineListResponse> {
  return request(`/api/v1/pipelines${buildParams(params)}`);
}
export async function create_pipeline(data: PipelineCreate): Promise<PipelineResponse> {
  return request('/api/v1/pipelines', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_pipeline(pipeline_id: string): Promise<PipelineResponse> {
  return request(`/api/v1/pipelines/${pipeline_id}`);
}
export async function update_pipeline(pipeline_id: string, data: PipelineUpdate): Promise<PipelineResponse> {
  return request(`/api/v1/pipelines/${pipeline_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_pipeline(pipeline_id: string): Promise<void> {
  return request(`/api/v1/pipelines/${pipeline_id}`, { method: 'DELETE' });
}
export async function execute_pipeline(pipeline_id: string, data?: { input_parameters?: Record<string, unknown>; priority?: string }): Promise<ExecutionResponse> {
  return request(`/api/v1/pipelines/${pipeline_id}/execute`, { method: 'POST', body: JSON.stringify(data || {}) });
}
export async function list_executions(params: ExecutionListParams = {}): Promise<ExecutionListResponse> {
  return request(`/api/v1/executions${buildParams(params)}`);
}
export async function get_execution(execution_id: string): Promise<ExecutionDetailResponse> {
  return request(`/api/v1/executions/${execution_id}`);
}
export async function cancel_execution(execution_id: string): Promise<ExecutionResponse> {
  return request(`/api/v1/executions/${execution_id}/cancel`, { method: 'POST' });
}
export async function get_execution_logs(execution_id: string, params: { level?: string; agent_id?: string; page?: number; page_size?: number } = {}): Promise<ExecutionLogsResponse> {
  return request(`/api/v1/executions/${execution_id}/logs${buildParams(params)}`);
}
export async function list_data_sources(params: DataSourceListParams = {}): Promise<DataSourceListResponse> {
  return request(`/api/v1/data-sources${buildParams(params)}`);
}
export async function create_data_source(data: DataSourceCreate): Promise<DataSourceResponse> {
  return request('/api/v1/data-sources', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_data_source(data_source_id: string): Promise<DataSourceResponse> {
  return request(`/api/v1/data-sources/${data_source_id}`);
}
export async function update_data_source(data_source_id: string, data: DataSourceUpdate): Promise<DataSourceResponse> {
  return request(`/api/v1/data-sources/${data_source_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_data_source(data_source_id: string): Promise<void> {
  return request(`/api/v1/data-sources/${data_source_id}`, { method: 'DELETE' });
}
export async function test_data_source_connection(data_source_id: string): Promise<ConnectionTestResult> {
  return request(`/api/v1/data-sources/${data_source_id}/test`, { method: 'POST' });
}
export async function sync_data_source(data_source_id: string): Promise<SyncResult> {
  return request(`/api/v1/data-sources/${data_source_id}/sync`, { method: 'POST' });
}
export async function list_analyses(params: AnalysisListParams = {}): Promise<AnalysisListResponse> {
  return request(`/api/v1/analyses${buildParams(params)}`);
}
export async function create_analysis(data: AnalysisCreate): Promise<AnalysisResponse> {
  return request('/api/v1/analyses', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_analysis(analysis_id: string): Promise<AnalysisDetailResponse> {
  return request(`/api/v1/analyses/${analysis_id}`);
}
export async function update_analysis(analysis_id: string, data: AnalysisUpdate): Promise<AnalysisResponse> {
  return request(`/api/v1/analyses/${analysis_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_analysis(analysis_id: string): Promise<void> {
  return request(`/api/v1/analyses/${analysis_id}`, { method: 'DELETE' });
}
export async function run_analysis(analysis_id: string): Promise<AnalysisResponse> {
  return request(`/api/v1/analyses/${analysis_id}/run`, { method: 'POST' });
}
export async function list_insights(params: InsightListParams = {}): Promise<InsightListResponse> {
  return request(`/api/v1/insights${buildParams(params)}`);
}
export async function get_insight(insight_id: string): Promise<InsightDetailResponse> {
  return request(`/api/v1/insights/${insight_id}`);
}
export async function update_insight_status(insight_id: string, data: InsightStatusUpdate): Promise<InsightResponse> {
  return request(`/api/v1/insights/${insight_id}`, { method: 'PATCH', body: JSON.stringify(data) });
}
export async function list_workflows(params: WorkflowListParams = {}): Promise<WorkflowListResponse> {
  return request(`/api/v1/workflows${buildParams(params)}`);
}
export async function create_workflow(data: WorkflowCreate): Promise<WorkflowResponse> {
  return request('/api/v1/workflows', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_workflow(workflow_id: string): Promise<WorkflowDetailResponse> {
  return request(`/api/v1/workflows/${workflow_id}`);
}
export async function update_workflow(workflow_id: string, data: WorkflowUpdate): Promise<WorkflowResponse> {
  return request(`/api/v1/workflows/${workflow_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_workflow(workflow_id: string): Promise<void> {
  return request(`/api/v1/workflows/${workflow_id}`, { method: 'DELETE' });
}
export async function execute_workflow(workflow_id: string, data?: { input_data?: Record<string, unknown> }): Promise<WorkflowExecutionResponse> {
  return request(`/api/v1/workflows/${workflow_id}/execute`, { method: 'POST', body: JSON.stringify(data || {}) });
}
export async function get_dashboard_summary(time_range?: TimeRange): Promise<{ agents: { total: number; active: number }; pipelines: { total: number; success_rate: number }; analyses: { total: number; completed_today: number }; insights: { total: number; critical: number }; performance: { system_uptime_percent: number; avg_agent_response_ms: number } }> {
  return request(`/api/v1/dashboard/summary${buildParams({ time_range })}`);
}
export async function get_agent_activity(params: { time_range?: string; agent_type?: AgentType } = {}): Promise<{ timeline: Array<{ timestamp: string; active_agents: number; tasks_processed: number; avg_latency_ms: number }> }> {
  return request(`/api/v1/dashboard/agent-activity${buildParams(params)}`);
}
export async function get_system_health(): Promise<{ status: string; metrics: { cpu_usage: number; memory_usage: number; disk_usage: number; active_connections: number }; components: Array<{ name: string; status: string; latency_ms?: number }> }> {
  return request('/api/v1/dashboard/system-health');
}
export async function list_events(params: EventListParams = {}): Promise<EventListResponse> {
  return request(`/api/v1/events${buildParams(params)}`);
}
export async function list_models(params: ModelListParams = {}): Promise<ModelListResponse> {
  return request(`/api/v1/models${buildParams(params)}`);
}
export async function create_model(data: ModelCreate): Promise<ModelResponse> {
  return request('/api/v1/models', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_model(model_id: string): Promise<ModelDetailResponse> {
  return request(`/api/v1/models/${model_id}`);
}
export async function update_model(model_id: string, data: ModelUpdate): Promise<ModelResponse> {
  return request(`/api/v1/models/${model_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_model(model_id: string): Promise<void> {
  return request(`/api/v1/models/${model_id}`, { method: 'DELETE' });
}
export async function train_model(model_id: string, data: TrainModelRequest): Promise<ModelResponse> {
  return request(`/api/v1/models/${model_id}/train`, { method: 'POST', body: JSON.stringify(data) });
}
export async function deploy_model(model_id: string): Promise<ModelResponse> {
  return request(`/api/v1/models/${model_id}/deploy`, { method: 'POST' });
}
export async function get_settings(): Promise<SettingsResponse> {
  return request('/api/v1/settings');
}
export async function update_settings(data: SettingsUpdate): Promise<SettingsResponse> {
  return request('/api/v1/settings', { method: 'PUT', body: JSON.stringify(data) });
}