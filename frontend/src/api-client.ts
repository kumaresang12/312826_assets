import type { DocumentResponse, DocumentUpdateRequest, DocumentListParams, PaginatedResponse, ExtractionJobResponse, ValidationJobResponse, ExtractionConfigResponse, ExtractionConfigCreateRequest, ExtractionConfigUpdateRequest, ExtractionConfigListParams, ValidationRuleResponse, ValidationRuleCreateRequest, ValidationRuleUpdateRequest, ValidationRuleListParams, PipelineResponse, PipelineCreateRequest, PipelineUpdateRequest, PipelineListParams, PipelineExecutionResponse, ExecutionListParams, AgentResponse, AgentCreateRequest, AgentUpdateRequest, AgentListParams, IntegrationResponse, IntegrationCreateRequest, IntegrationUpdateRequest, IntegrationListParams, IntegrationTestResult, WorkflowResponse, WorkflowCreateRequest, WorkflowUpdateRequest, WorkflowListParams, WorkflowRunResponse, WorkflowRunListParams, DashboardStatsResponse, ActivityItemResponse, Period } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
function buildParams(params: Record<string, unknown>): URLSearchParams {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return q;
}
export async function health_check(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_documents(params: DocumentListParams = {}): Promise<PaginatedResponse<DocumentResponse>> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function upload_document(file: File, document_type?: string, pipeline_config_id?: string, metadata?: string): Promise<DocumentResponse> {
  const formData = new FormData();
  formData.append('file', file);
  if (document_type) formData.append('document_type', document_type);
  if (pipeline_config_id) formData.append('pipeline_config_id', pipeline_config_id);
  if (metadata) formData.append('metadata', metadata);
  const res = await fetch(`${BASE}/api/v1/documents`, { method: 'POST', body: formData });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_document(document_id: string): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_document(document_id: string, data: DocumentUpdateRequest): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_document(document_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function trigger_extraction(document_id: string, extraction_config_id?: string, force_reprocess?: boolean): Promise<ExtractionJobResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}/extract`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ extraction_config_id, force_reprocess }) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function trigger_validation(document_id: string, validation_rule_ids?: string[]): Promise<ValidationJobResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}/validate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ validation_rule_ids }) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_extraction_configs(params: ExtractionConfigListParams = {}): Promise<PaginatedResponse<ExtractionConfigResponse>> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/extraction-configs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_extraction_config(data: ExtractionConfigCreateRequest): Promise<ExtractionConfigResponse> {
  const res = await fetch(`${BASE}/api/v1/extraction-configs`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_extraction_config(config_id: string): Promise<ExtractionConfigResponse> {
  const res = await fetch(`${BASE}/api/v1/extraction-configs/${config_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_extraction_config(config_id: string, data: ExtractionConfigUpdateRequest): Promise<ExtractionConfigResponse> {
  const res = await fetch(`${BASE}/api/v1/extraction-configs/${config_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_extraction_config(config_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/extraction-configs/${config_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_validation_rules(params: ValidationRuleListParams = {}): Promise<PaginatedResponse<ValidationRuleResponse>> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/validation-rules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_validation_rule(data: ValidationRuleCreateRequest): Promise<ValidationRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-rules`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_validation_rule(rule_id: string): Promise<ValidationRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-rules/${rule_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_validation_rule(rule_id: string, data: ValidationRuleUpdateRequest): Promise<ValidationRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-rules/${rule_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_validation_rule(rule_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/validation-rules/${rule_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_pipelines(params: PipelineListParams = {}): Promise<PaginatedResponse<PipelineResponse>> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/pipelines?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_pipeline(data: PipelineCreateRequest): Promise<PipelineResponse> {
  const res = await fetch(`${BASE}/api/v1/pipelines`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_pipeline(pipeline_id: string): Promise<PipelineResponse> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${pipeline_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_pipeline(pipeline_id: string, data: PipelineUpdateRequest): Promise<PipelineResponse> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${pipeline_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_pipeline(pipeline_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${pipeline_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function execute_pipeline(pipeline_id: string, document_id: string, parameters?: Record<string, unknown>): Promise<PipelineExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${pipeline_id}/execute`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ document_id, parameters }) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_executions(params: ExecutionListParams = {}): Promise<PaginatedResponse<PipelineExecutionResponse>> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/executions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_execution(execution_id: string): Promise<PipelineExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/executions/${execution_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function cancel_execution(execution_id: string): Promise<PipelineExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/executions/${execution_id}/cancel`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function retry_execution(execution_id: string): Promise<PipelineExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/executions/${execution_id}/retry`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_agents(params: AgentListParams = {}): Promise<PaginatedResponse<AgentResponse>> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/agents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_agent(data: AgentCreateRequest): Promise<AgentResponse> {
  const res = await fetch(`${BASE}/api/v1/agents`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${BASE}/api/v1/agents/${agent_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_agent(agent_id: string, data: AgentUpdateRequest): Promise<AgentResponse> {
  const res = await fetch(`${BASE}/api/v1/agents/${agent_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_agent(agent_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/agents/${agent_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_integrations(params: IntegrationListParams = {}): Promise<PaginatedResponse<IntegrationResponse>> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/integrations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_integration(data: IntegrationCreateRequest): Promise<IntegrationResponse> {
  const res = await fetch(`${BASE}/api/v1/integrations`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_integration(integration_id: string): Promise<IntegrationResponse> {
  const res = await fetch(`${BASE}/api/v1/integrations/${integration_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_integration(integration_id: string, data: IntegrationUpdateRequest): Promise<IntegrationResponse> {
  const res = await fetch(`${BASE}/api/v1/integrations/${integration_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_integration(integration_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/integrations/${integration_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function test_integration(integration_id: string): Promise<IntegrationTestResult> {
  const res = await fetch(`${BASE}/api/v1/integrations/${integration_id}/test`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_workflows(params: WorkflowListParams = {}): Promise<PaginatedResponse<WorkflowResponse>> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/workflows?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_workflow(data: WorkflowCreateRequest): Promise<WorkflowResponse> {
  const res = await fetch(`${BASE}/api/v1/workflows`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_workflow(workflow_id: string): Promise<WorkflowResponse> {
  const res = await fetch(`${BASE}/api/v1/workflows/${workflow_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_workflow(workflow_id: string, data: WorkflowUpdateRequest): Promise<WorkflowResponse> {
  const res = await fetch(`${BASE}/api/v1/workflows/${workflow_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_workflow(workflow_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/workflows/${workflow_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function trigger_workflow(workflow_id: string, input_data?: Record<string, unknown>): Promise<WorkflowRunResponse> {
  const res = await fetch(`${BASE}/api/v1/workflows/${workflow_id}/trigger`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ input_data }) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_workflow_runs(params: WorkflowRunListParams = {}): Promise<PaginatedResponse<WorkflowRunResponse>> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/workflow-runs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_workflow_run(run_id: string): Promise<WorkflowRunResponse> {
  const res = await fetch(`${BASE}/api/v1/workflow-runs/${run_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(period: Period = 'week'): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats?period=${period}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_activity(limit: number = 10): Promise<{ items: ActivityItemResponse[] }> {
  const res = await fetch(`${BASE}/api/v1/dashboard/activity?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}