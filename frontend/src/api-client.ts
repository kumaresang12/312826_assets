import type { AgentResponse, AgentCreate, AgentUpdate, AgentListParams, AgentListResponse, PipelineResponse, PipelineCreate, PipelineUpdate, PipelineListParams, PipelineListResponse, ExecutionResponse, ExecutionListParams, ExecutionListResponse, LogListParams, LogListResponse, DataSourceResponse, DataSourceCreate, DataSourceUpdate, DataSourceListParams, DataSourceListResponse, InsightResponse, InsightUpdate, InsightListParams, InsightListResponse, MessageResponse, MessageCreate, MessageListParams, MessageListResponse, WorkflowResponse, WorkflowCreate, WorkflowUpdate, WorkflowListParams, WorkflowListResponse, CustomerSegmentResponse, CustomerSegmentCreate, CustomerSegmentUpdate, CustomerSegmentListParams, CustomerSegmentListResponse, MLModelResponse, MLModelCreate, MLModelUpdate, MLModelListParams, MLModelListResponse, DashboardMetricsResponse, AgentPerformanceResponse, PipelineMetricsResponse, DataQualityMetricsResponse, AuditLogListParams, AuditLogListResponse, SettingsResponse, SettingsUpdate, WebhookResponse, WebhookCreate, WebhookUpdate, WebhookListParams, WebhookListResponse, ExecutePipelineRequest, AnalyzeSegmentRequest, TrainModelRequest, ConnectionTestResponse, WebhookTestResponse, TimeRange } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
function buildParams(params: Record<string, unknown>): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  return q.toString();
}
async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...options?.headers } });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
export async function health_check(): Promise<{ status: string; timestamp: string; version: string }> {
  return request('/api/v1/health');
}
export async function list_agents(params: AgentListParams = {}): Promise<AgentListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  return request(`/api/v1/agents${q ? '?' + q : ''}`);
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
export async function start_agent(agent_id: string): Promise<AgentResponse> {
  return request(`/api/v1/agents/${agent_id}/start`, { method: 'POST' });
}
export async function stop_agent(agent_id: string): Promise<AgentResponse> {
  return request(`/api/v1/agents/${agent_id}/stop`, { method: 'POST' });
}
export async function list_pipelines(params: PipelineListParams = {}): Promise<PipelineListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  return request(`/api/v1/pipelines${q ? '?' + q : ''}`);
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
export async function execute_pipeline(pipeline_id: string, data?: ExecutePipelineRequest): Promise<ExecutionResponse> {
  return request(`/api/v1/pipelines/${pipeline_id}/execute`, { method: 'POST', body: JSON.stringify(data || {}) });
}
export async function list_executions(params: ExecutionListParams = {}): Promise<ExecutionListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  return request(`/api/v1/executions${q ? '?' + q : ''}`);
}
export async function get_execution(execution_id: string): Promise<ExecutionResponse> {
  return request(`/api/v1/executions/${execution_id}`);
}
export async function cancel_execution(execution_id: string): Promise<ExecutionResponse> {
  return request(`/api/v1/executions/${execution_id}/cancel`, { method: 'POST' });
}
export async function get_execution_logs(execution_id: string, params: LogListParams = {}): Promise<LogListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  return request(`/api/v1/executions/${execution_id}/logs${q ? '?' + q : ''}`);
}
export async function list_data_sources(params: DataSourceListParams = {}): Promise<DataSourceListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  return request(`/api/v1/data-sources${q ? '?' + q : ''}`);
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
export async function test_data_source_connection(data_source_id: string): Promise<ConnectionTestResponse> {
  return request(`/api/v1/data-sources/${data_source_id}/test`, { method: 'POST' });
}
export async function sync_data_source(data_source_id: string): Promise<DataSourceResponse> {
  return request(`/api/v1/data-sources/${data_source_id}/sync`, { method: 'POST' });
}
export async function list_insights(params: InsightListParams = {}): Promise<InsightListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  return request(`/api/v1/insights${q ? '?' + q : ''}`);
}
export async function get_insight(insight_id: string): Promise<InsightResponse> {
  return request(`/api/v1/insights/${insight_id}`);
}
export async function update_insight(insight_id: string, data: InsightUpdate): Promise<InsightResponse> {
  return request(`/api/v1/insights/${insight_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function list_messages(params: MessageListParams = {}): Promise<MessageListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  return request(`/api/v1/messages${q ? '?' + q : ''}`);
}
export async function send_message(data: MessageCreate): Promise<MessageResponse> {
  return request('/api/v1/messages', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_message(message_id: string): Promise<MessageResponse> {
  return request(`/api/v1/messages/${message_id}`);
}
export async function list_workflows(params: WorkflowListParams = {}): Promise<WorkflowListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  return request(`/api/v1/workflows${q ? '?' + q : ''}`);
}
export async function create_workflow(data: WorkflowCreate): Promise<WorkflowResponse> {
  return request('/api/v1/workflows', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_workflow(workflow_id: string): Promise<WorkflowResponse> {
  return request(`/api/v1/workflows/${workflow_id}`);
}
export async function update_workflow(workflow_id: string, data: WorkflowUpdate): Promise<WorkflowResponse> {
  return request(`/api/v1/workflows/${workflow_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_workflow(workflow_id: string): Promise<void> {
  return request(`/api/v1/workflows/${workflow_id}`, { method: 'DELETE' });
}
export async function activate_workflow(workflow_id: string): Promise<WorkflowResponse> {
  return request(`/api/v1/workflows/${workflow_id}/activate`, { method: 'POST' });
}
export async function pause_workflow(workflow_id: string): Promise<WorkflowResponse> {
  return request(`/api/v1/workflows/${workflow_id}/pause`, { method: 'POST' });
}
export async function get_dashboard_metrics(time_range: TimeRange = '24h'): Promise<DashboardMetricsResponse> {
  return request(`/api/v1/analytics/dashboard?time_range=${time_range}`);
}
export async function get_agent_performance(params: { agent_id?: string; time_range?: TimeRange } = {}): Promise<{ items: AgentPerformanceResponse[] }> {
  const q = buildParams(params as Record<string, unknown>);
  return request(`/api/v1/analytics/agent-performance${q ? '?' + q : ''}`);
}
export async function get_pipeline_metrics(params: { pipeline_id?: string; time_range?: TimeRange } = {}): Promise<{ items: PipelineMetricsResponse[] }> {
  const q = buildParams(params as Record<string, unknown>);
  return request(`/api/v1/analytics/pipeline-metrics${q ? '?' + q : ''}`);
}
export async function get_data_quality_metrics(params: { data_source_id?: string; time_range?: TimeRange } = {}): Promise<DataQualityMetricsResponse> {
  const q = buildParams(params as Record<string, unknown>);
  return request(`/api/v1/analytics/data-quality${q ? '?' + q : ''}`);
}
export async function list_customer_segments(params: CustomerSegmentListParams = {}): Promise<CustomerSegmentListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  return request(`/api/v1/customer-analytics/segments${q ? '?' + q : ''}`);
}
export async function create_customer_segment(data: CustomerSegmentCreate): Promise<CustomerSegmentResponse> {
  return request('/api/v1/customer-analytics/segments', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_customer_segment(segment_id: string): Promise<CustomerSegmentResponse> {
  return request(`/api/v1/customer-analytics/segments/${segment_id}`);
}
export async function update_customer_segment(segment_id: string, data: CustomerSegmentUpdate): Promise<CustomerSegmentResponse> {
  return request(`/api/v1/customer-analytics/segments/${segment_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_customer_segment(segment_id: string): Promise<void> {
  return request(`/api/v1/customer-analytics/segments/${segment_id}`, { method: 'DELETE' });
}
export async function analyze_customer_segment(segment_id: string, data?: AnalyzeSegmentRequest): Promise<ExecutionResponse> {
  return request(`/api/v1/customer-analytics/segments/${segment_id}/analyze`, { method: 'POST', body: JSON.stringify(data || {}) });
}
export async function list_ml_models(params: MLModelListParams = {}): Promise<MLModelListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  return request(`/api/v1/models${q ? '?' + q : ''}`);
}
export async function create_ml_model(data: MLModelCreate): Promise<MLModelResponse> {
  return request('/api/v1/models', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_ml_model(model_id: string): Promise<MLModelResponse> {
  return request(`/api/v1/models/${model_id}`);
}
export async function update_ml_model(model_id: string, data: MLModelUpdate): Promise<MLModelResponse> {
  return request(`/api/v1/models/${model_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_ml_model(model_id: string): Promise<void> {
  return request(`/api/v1/models/${model_id}`, { method: 'DELETE' });
}
export async function train_ml_model(model_id: string, data?: TrainModelRequest): Promise<ExecutionResponse> {
  return request(`/api/v1/models/${model_id}/train`, { method: 'POST', body: JSON.stringify(data || {}) });
}
export async function deploy_ml_model(model_id: string): Promise<MLModelResponse> {
  return request(`/api/v1/models/${model_id}/deploy`, { method: 'POST' });
}
export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  return request(`/api/v1/audit-logs${q ? '?' + q : ''}`);
}
export async function get_settings(): Promise<SettingsResponse> {
  return request('/api/v1/settings');
}
export async function update_settings(data: SettingsUpdate): Promise<SettingsResponse> {
  return request('/api/v1/settings', { method: 'PUT', body: JSON.stringify(data) });
}
export async function list_webhooks(params: WebhookListParams = {}): Promise<WebhookListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  return request(`/api/v1/webhooks${q ? '?' + q : ''}`);
}
export async function create_webhook(data: WebhookCreate): Promise<WebhookResponse> {
  return request('/api/v1/webhooks', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_webhook(webhook_id: string): Promise<WebhookResponse> {
  return request(`/api/v1/webhooks/${webhook_id}`);
}
export async function update_webhook(webhook_id: string, data: WebhookUpdate): Promise<WebhookResponse> {
  return request(`/api/v1/webhooks/${webhook_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_webhook(webhook_id: string): Promise<void> {
  return request(`/api/v1/webhooks/${webhook_id}`, { method: 'DELETE' });
}
export async function test_webhook(webhook_id: string): Promise<WebhookTestResponse> {
  return request(`/api/v1/webhooks/${webhook_id}/test`, { method: 'POST' });
}