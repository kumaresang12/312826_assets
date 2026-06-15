import type {
  DocumentResponse, DocumentCreateRequest, DocumentUpdateRequest, DocumentListResponse, DocumentListParams,
  ExtractionOptionsRequest, ExtractionJobResponse, ExtractionJobListResponse, ExtractionJobListParams,
  ExtractedDataResponse, ExtractedDataUpdateRequest, ExtractedDataListResponse, ExtractedDataListParams,
  ValidationRuleResponse, ValidationRuleCreateRequest, ValidationRuleUpdateRequest, ValidationRuleListResponse, ValidationRuleListParams,
  ValidationResultListResponse, ValidationResultListParams,
  WorkflowResponse, WorkflowCreateRequest, WorkflowUpdateRequest, WorkflowListResponse, WorkflowListParams,
  WorkflowExecuteRequest, WorkflowExecutionResponse, WorkflowExecutionListResponse, WorkflowExecutionListParams,
  AgentResponse, AgentCreateRequest, AgentUpdateRequest, AgentListResponse, AgentListParams,
  ConfigurationResponse, ConfigurationCreateRequest, ConfigurationUpdateRequest, ConfigurationListResponse, ConfigurationListParams,
  IntegrationResponse, IntegrationCreateRequest, IntegrationUpdateRequest, IntegrationListResponse, IntegrationListParams, IntegrationTestResponse,
  DashboardStatsResponse, ActivityListResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
function buildParams(params: object): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    q.set(k, String(v));
  });
  return q.toString();
}
export async function health_check(): Promise<{ status: string; timestamp: string }> {
  return request(`${API}/health`);
}
export async function list_documents(params: DocumentListParams = {}): Promise<DocumentListResponse> {
  const q = buildParams(params);
  return request(`${API}/documents${q ? `?${q}` : ''}`);
}
export async function upload_document(data: DocumentCreateRequest): Promise<DocumentResponse> {
  return request(`${API}/documents`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_document(document_id: string): Promise<DocumentResponse> {
  return request(`${API}/documents/${document_id}`);
}
export async function update_document(document_id: string, data: DocumentUpdateRequest): Promise<DocumentResponse> {
  return request(`${API}/documents/${document_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_document(document_id: string): Promise<void> {
  return request(`${API}/documents/${document_id}`, { method: 'DELETE' });
}
export async function extract_document(document_id: string, data?: ExtractionOptionsRequest): Promise<ExtractionJobResponse> {
  return request(`${API}/documents/${document_id}/extract`, { method: 'POST', body: JSON.stringify(data || {}) });
}
export async function list_extraction_jobs(params: ExtractionJobListParams = {}): Promise<ExtractionJobListResponse> {
  const q = buildParams(params);
  return request(`${API}/extraction-jobs${q ? `?${q}` : ''}`);
}
export async function get_extraction_job(job_id: string): Promise<ExtractionJobResponse> {
  return request(`${API}/extraction-jobs/${job_id}`);
}
export async function cancel_extraction_job(job_id: string): Promise<ExtractionJobResponse> {
  return request(`${API}/extraction-jobs/${job_id}/cancel`, { method: 'POST' });
}
export async function list_extracted_data(params: ExtractedDataListParams = {}): Promise<ExtractedDataListResponse> {
  const q = buildParams(params);
  return request(`${API}/extracted-data${q ? `?${q}` : ''}`);
}
export async function get_extracted_data(data_id: string): Promise<ExtractedDataResponse> {
  return request(`${API}/extracted-data/${data_id}`);
}
export async function update_extracted_data(data_id: string, data: ExtractedDataUpdateRequest): Promise<ExtractedDataResponse> {
  return request(`${API}/extracted-data/${data_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function list_validation_rules(params: ValidationRuleListParams = {}): Promise<ValidationRuleListResponse> {
  const q = buildParams(params);
  return request(`${API}/validation-rules${q ? `?${q}` : ''}`);
}
export async function create_validation_rule(data: ValidationRuleCreateRequest): Promise<ValidationRuleResponse> {
  return request(`${API}/validation-rules`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_validation_rule(rule_id: string): Promise<ValidationRuleResponse> {
  return request(`${API}/validation-rules/${rule_id}`);
}
export async function update_validation_rule(rule_id: string, data: ValidationRuleUpdateRequest): Promise<ValidationRuleResponse> {
  return request(`${API}/validation-rules/${rule_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_validation_rule(rule_id: string): Promise<void> {
  return request(`${API}/validation-rules/${rule_id}`, { method: 'DELETE' });
}
export async function list_validation_results(params: ValidationResultListParams = {}): Promise<ValidationResultListResponse> {
  const q = buildParams(params);
  return request(`${API}/validation-results${q ? `?${q}` : ''}`);
}
export async function list_workflows(params: WorkflowListParams = {}): Promise<WorkflowListResponse> {
  const q = buildParams(params);
  return request(`${API}/workflows${q ? `?${q}` : ''}`);
}
export async function create_workflow(data: WorkflowCreateRequest): Promise<WorkflowResponse> {
  return request(`${API}/workflows`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_workflow(workflow_id: string): Promise<WorkflowResponse> {
  return request(`${API}/workflows/${workflow_id}`);
}
export async function update_workflow(workflow_id: string, data: WorkflowUpdateRequest): Promise<WorkflowResponse> {
  return request(`${API}/workflows/${workflow_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_workflow(workflow_id: string): Promise<void> {
  return request(`${API}/workflows/${workflow_id}`, { method: 'DELETE' });
}
export async function execute_workflow(workflow_id: string, data?: WorkflowExecuteRequest): Promise<WorkflowExecutionResponse> {
  return request(`${API}/workflows/${workflow_id}/execute`, { method: 'POST', body: JSON.stringify(data || {}) });
}
export async function list_workflow_executions(params: WorkflowExecutionListParams = {}): Promise<WorkflowExecutionListResponse> {
  const q = buildParams(params);
  return request(`${API}/workflow-executions${q ? `?${q}` : ''}`);
}
export async function get_workflow_execution(execution_id: string): Promise<WorkflowExecutionResponse> {
  return request(`${API}/workflow-executions/${execution_id}`);
}
export async function list_agents(params: AgentListParams = {}): Promise<AgentListResponse> {
  const q = buildParams(params);
  return request(`${API}/agents${q ? `?${q}` : ''}`);
}
export async function create_agent(data: AgentCreateRequest): Promise<AgentResponse> {
  return request(`${API}/agents`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_agent(agent_id: string): Promise<AgentResponse> {
  return request(`${API}/agents/${agent_id}`);
}
export async function update_agent(agent_id: string, data: AgentUpdateRequest): Promise<AgentResponse> {
  return request(`${API}/agents/${agent_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_agent(agent_id: string): Promise<void> {
  return request(`${API}/agents/${agent_id}`, { method: 'DELETE' });
}
export async function list_configurations(params: ConfigurationListParams = {}): Promise<ConfigurationListResponse> {
  const q = buildParams(params);
  return request(`${API}/configurations${q ? `?${q}` : ''}`);
}
export async function create_configuration(data: ConfigurationCreateRequest): Promise<ConfigurationResponse> {
  return request(`${API}/configurations`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_configuration(config_id: string): Promise<ConfigurationResponse> {
  return request(`${API}/configurations/${config_id}`);
}
export async function update_configuration(config_id: string, data: ConfigurationUpdateRequest): Promise<ConfigurationResponse> {
  return request(`${API}/configurations/${config_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_configuration(config_id: string): Promise<void> {
  return request(`${API}/configurations/${config_id}`, { method: 'DELETE' });
}
export async function list_integrations(params: IntegrationListParams = {}): Promise<IntegrationListResponse> {
  const q = buildParams(params);
  return request(`${API}/integrations${q ? `?${q}` : ''}`);
}
export async function create_integration(data: IntegrationCreateRequest): Promise<IntegrationResponse> {
  return request(`${API}/integrations`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_integration(integration_id: string): Promise<IntegrationResponse> {
  return request(`${API}/integrations/${integration_id}`);
}
export async function update_integration(integration_id: string, data: IntegrationUpdateRequest): Promise<IntegrationResponse> {
  return request(`${API}/integrations/${integration_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_integration(integration_id: string): Promise<void> {
  return request(`${API}/integrations/${integration_id}`, { method: 'DELETE' });
}
export async function test_integration(integration_id: string): Promise<IntegrationTestResponse> {
  return request(`${API}/integrations/${integration_id}/test`, { method: 'POST' });
}
export async function get_dashboard_stats(period?: string): Promise<DashboardStatsResponse> {
  const q = period ? `?period=${period}` : '';
  return request(`${API}/dashboard/stats${q}`);
}
export async function get_recent_activity(limit?: number): Promise<ActivityListResponse> {
  const q = limit ? `?limit=${limit}` : '';
  return request(`${API}/dashboard/activity${q}`);
}