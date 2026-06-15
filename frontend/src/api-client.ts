import type {
  AgentResponse, AgentCreate, AgentUpdate, AgentListParams, AgentListResponse, AgentMetricsResponse,
  PipelineResponse, PipelineCreate, PipelineUpdate, PipelineListParams, PipelineListResponse, PipelineExecuteRequest,
  ExecutionResponse, ExecutionDetailResponse, ExecutionListParams, ExecutionListResponse, ExecutionLogsParams, ExecutionLogsResponse,
  DataSourceResponse, DataSourceCreate, DataSourceUpdate, DataSourceListParams, DataSourceListResponse, ConnectionTestResponse,
  AnalysisResponse, AnalysisDetailResponse, AnalysisCreate, AnalysisUpdate, AnalysisListParams, AnalysisListResponse,
  InsightResponse, InsightDetailResponse, InsightStatusUpdate, InsightListParams, InsightListResponse,
  WorkflowResponse, WorkflowDetailResponse, WorkflowCreate, WorkflowUpdate, WorkflowListParams, WorkflowListResponse,
  MessageResponse, MessageDetailResponse, MessageCreate, MessageListParams, MessageListResponse,
  EventResponse, EventListParams, EventListResponse,
  DashboardStatsResponse, ActivityResponse, PerformanceMetricsResponse,
  SettingsResponse, SettingsUpdate
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...options, headers: { 'Content-Type': 'application/json', ...options?.headers } });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
function buildParams<T extends object>(params: T): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) v.forEach(item => q.append(k, String(item)));
    else q.set(k, String(v));
  });
  return q.toString();
}
export async function health_check(): Promise<{ status: string; timestamp: string }> {
  return request(`${API_BASE}/health`);
}
export async function list_agents(params: AgentListParams = {}): Promise<AgentListResponse> {
  const q = buildParams(params);
  return request(`${API_BASE}/agents${q ? `?${q}` : ''}`);
}
export async function create_agent(data: AgentCreate): Promise<AgentResponse> {
  return request(`${API_BASE}/agents`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_agent(agent_id: string): Promise<AgentResponse> {
  return request(`${API_BASE}/agents/${agent_id}`);
}
export async function update_agent(agent_id: string, data: AgentUpdate): Promise<AgentResponse> {
  return request(`${API_BASE}/agents/${agent_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_agent(agent_id: string): Promise<void> {
  return request(`${API_BASE}/agents/${agent_id}`, { method: 'DELETE' });
}
export async function get_agent_metrics(agent_id: string, time_range?: string): Promise<AgentMetricsResponse> {
  const q = time_range ? `?time_range=${time_range}` : '';
  return request(`${API_BASE}/agents/${agent_id}/metrics${q}`);
}
export async function list_pipelines(params: PipelineListParams = {}): Promise<PipelineListResponse> {
  const q = buildParams(params);
  return request(`${API_BASE}/pipelines${q ? `?${q}` : ''}`);
}
export async function create_pipeline(data: PipelineCreate): Promise<PipelineResponse> {
  return request(`${API_BASE}/pipelines`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_pipeline(pipeline_id: string): Promise<PipelineResponse> {
  return request(`${API_BASE}/pipelines/${pipeline_id}`);
}
export async function update_pipeline(pipeline_id: string, data: PipelineUpdate): Promise<PipelineResponse> {
  return request(`${API_BASE}/pipelines/${pipeline_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_pipeline(pipeline_id: string): Promise<void> {
  return request(`${API_BASE}/pipelines/${pipeline_id}`, { method: 'DELETE' });
}
export async function execute_pipeline(pipeline_id: string, data?: PipelineExecuteRequest): Promise<ExecutionResponse> {
  return request(`${API_BASE}/pipelines/${pipeline_id}/execute`, { method: 'POST', body: JSON.stringify(data || {}) });
}
export async function list_executions(params: ExecutionListParams = {}): Promise<ExecutionListResponse> {
  const q = buildParams(params);
  return request(`${API_BASE}/executions${q ? `?${q}` : ''}`);
}
export async function get_execution(execution_id: string): Promise<ExecutionDetailResponse> {
  return request(`${API_BASE}/executions/${execution_id}`);
}
export async function cancel_execution(execution_id: string): Promise<ExecutionResponse> {
  return request(`${API_BASE}/executions/${execution_id}/cancel`, { method: 'POST' });
}
export async function get_execution_logs(execution_id: string, params: ExecutionLogsParams = {}): Promise<ExecutionLogsResponse> {
  const q = buildParams(params);
  return request(`${API_BASE}/executions/${execution_id}/logs${q ? `?${q}` : ''}`);
}
export async function list_data_sources(params: DataSourceListParams = {}): Promise<DataSourceListResponse> {
  const q = buildParams(params);
  return request(`${API_BASE}/data-sources${q ? `?${q}` : ''}`);
}
export async function create_data_source(data: DataSourceCreate): Promise<DataSourceResponse> {
  return request(`${API_BASE}/data-sources`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_data_source(data_source_id: string): Promise<DataSourceResponse> {
  return request(`${API_BASE}/data-sources/${data_source_id}`);
}
export async function update_data_source(data_source_id: string, data: DataSourceUpdate): Promise<DataSourceResponse> {
  return request(`${API_BASE}/data-sources/${data_source_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_data_source(data_source_id: string): Promise<void> {
  return request(`${API_BASE}/data-sources/${data_source_id}`, { method: 'DELETE' });
}
export async function test_data_source_connection(data_source_id: string): Promise<ConnectionTestResponse> {
  return request(`${API_BASE}/data-sources/${data_source_id}/test`, { method: 'POST' });
}
export async function sync_data_source(data_source_id: string): Promise<DataSourceResponse> {
  return request(`${API_BASE}/data-sources/${data_source_id}/sync`, { method: 'POST' });
}
export async function list_analyses(params: AnalysisListParams = {}): Promise<AnalysisListResponse> {
  const q = buildParams(params);
  return request(`${API_BASE}/analyses${q ? `?${q}` : ''}`);
}
export async function create_analysis(data: AnalysisCreate): Promise<AnalysisResponse> {
  return request(`${API_BASE}/analyses`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_analysis(analysis_id: string): Promise<AnalysisDetailResponse> {
  return request(`${API_BASE}/analyses/${analysis_id}`);
}
export async function update_analysis(analysis_id: string, data: AnalysisUpdate): Promise<AnalysisResponse> {
  return request(`${API_BASE}/analyses/${analysis_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_analysis(analysis_id: string): Promise<void> {
  return request(`${API_BASE}/analyses/${analysis_id}`, { method: 'DELETE' });
}
export async function run_analysis(analysis_id: string): Promise<AnalysisResponse> {
  return request(`${API_BASE}/analyses/${analysis_id}/run`, { method: 'POST' });
}
export async function list_insights(params: InsightListParams = {}): Promise<InsightListResponse> {
  const q = buildParams(params);
  return request(`${API_BASE}/insights${q ? `?${q}` : ''}`);
}
export async function get_insight(insight_id: string): Promise<InsightDetailResponse> {
  return request(`${API_BASE}/insights/${insight_id}`);
}
export async function update_insight_status(insight_id: string, data: InsightStatusUpdate): Promise<InsightResponse> {
  return request(`${API_BASE}/insights/${insight_id}`, { method: 'PATCH', body: JSON.stringify(data) });
}
export async function list_workflows(params: WorkflowListParams = {}): Promise<WorkflowListResponse> {
  const q = buildParams(params);
  return request(`${API_BASE}/workflows${q ? `?${q}` : ''}`);
}
export async function create_workflow(data: WorkflowCreate): Promise<WorkflowResponse> {
  return request(`${API_BASE}/workflows`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_workflow(workflow_id: string): Promise<WorkflowDetailResponse> {
  return request(`${API_BASE}/workflows/${workflow_id}`);
}
export async function update_workflow(workflow_id: string, data: WorkflowUpdate): Promise<WorkflowResponse> {
  return request(`${API_BASE}/workflows/${workflow_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_workflow(workflow_id: string): Promise<void> {
  return request(`${API_BASE}/workflows/${workflow_id}`, { method: 'DELETE' });
}
export async function start_workflow(workflow_id: string): Promise<WorkflowResponse> {
  return request(`${API_BASE}/workflows/${workflow_id}/start`, { method: 'POST' });
}
export async function pause_workflow(workflow_id: string): Promise<WorkflowResponse> {
  return request(`${API_BASE}/workflows/${workflow_id}/pause`, { method: 'POST' });
}
export async function list_messages(params: MessageListParams = {}): Promise<MessageListResponse> {
  const q = buildParams(params);
  return request(`${API_BASE}/messages${q ? `?${q}` : ''}`);
}
export async function send_message(data: MessageCreate): Promise<MessageResponse> {
  return request(`${API_BASE}/messages`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_message(message_id: string): Promise<MessageDetailResponse> {
  return request(`${API_BASE}/messages/${message_id}`);
}
export async function list_events(params: EventListParams = {}): Promise<EventListResponse> {
  const q = buildParams(params);
  return request(`${API_BASE}/events${q ? `?${q}` : ''}`);
}
export async function get_event(event_id: string): Promise<EventResponse> {
  return request(`${API_BASE}/events/${event_id}`);
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  return request(`${API_BASE}/dashboard/stats`);
}
export async function get_dashboard_activity(limit?: number): Promise<ActivityResponse> {
  const q = limit ? `?limit=${limit}` : '';
  return request(`${API_BASE}/dashboard/activity${q}`);
}
export async function get_dashboard_performance(time_range?: string): Promise<PerformanceMetricsResponse> {
  const q = time_range ? `?time_range=${time_range}` : '';
  return request(`${API_BASE}/dashboard/performance${q}`);
}
export async function get_settings(): Promise<SettingsResponse> {
  return request(`${API_BASE}/settings`);
}
export async function update_settings(data: SettingsUpdate): Promise<SettingsResponse> {
  return request(`${API_BASE}/settings`, { method: 'PUT', body: JSON.stringify(data) });
}