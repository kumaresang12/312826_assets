import type {
  DocumentResponse,
  DocumentCreateRequest,
  DocumentUpdateRequest,
  DocumentListResponse,
  DocumentListParams,
  ProcessDocumentRequest,
  ExtractionResponse,
  ExtractionUpdateRequest,
  ExtractionListResponse,
  ExtractionListParams,
  ValidateExtractionRequest,
  ValidationResultResponse,
  ValidationRuleResponse,
  ValidationRuleCreateRequest,
  ValidationRuleUpdateRequest,
  ValidationRuleListResponse,
  ValidationRuleListParams,
  PipelineResponse,
  PipelineCreateRequest,
  PipelineUpdateRequest,
  PipelineListResponse,
  PipelineListParams,
  PipelineExecutionResponse,
  PipelineExecutionListResponse,
  PipelineExecutionListParams,
  AgentResponse,
  AgentCreateRequest,
  AgentUpdateRequest,
  AgentListResponse,
  AgentListParams,
  AgentTestRequest,
  AgentTestResponse,
  IntegrationResponse,
  IntegrationCreateRequest,
  IntegrationUpdateRequest,
  IntegrationListResponse,
  IntegrationListParams,
  IntegrationTestResponse,
  WorkflowResponse,
  WorkflowCreateRequest,
  WorkflowUpdateRequest,
  WorkflowListResponse,
  WorkflowListParams,
  WorkflowExecuteRequest,
  WorkflowExecutionResponse,
  WorkflowExecutionListResponse,
  WorkflowExecutionListParams,
  DashboardStatsResponse,
  DashboardActivityResponse,
  ConfigurationTemplateResponse,
  ConfigurationTemplateCreateRequest,
  ConfigurationTemplateUpdateRequest,
  ConfigurationTemplateListResponse,
  ConfigurationTemplateListParams,
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_documents(params: DocumentListParams = {}): Promise<DocumentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_document(data: DocumentCreateRequest): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_document(document_id: string): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_document(document_id: string, data: DocumentUpdateRequest): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_document(document_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function process_document(document_id: string, data?: ProcessDocumentRequest): Promise<PipelineExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}/process`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : '{}',
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_extractions(params: ExtractionListParams = {}): Promise<ExtractionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/extractions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_extraction(extraction_id: string): Promise<ExtractionResponse> {
  const res = await fetch(`${BASE}/api/v1/extractions/${extraction_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_extraction(extraction_id: string, data: ExtractionUpdateRequest): Promise<ExtractionResponse> {
  const res = await fetch(`${BASE}/api/v1/extractions/${extraction_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function validate_extraction(extraction_id: string, data?: ValidateExtractionRequest): Promise<ValidationResultResponse> {
  const res = await fetch(`${BASE}/api/v1/extractions/${extraction_id}/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : '{}',
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_validation_rules(params: ValidationRuleListParams = {}): Promise<ValidationRuleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/validation-rules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_validation_rule(data: ValidationRuleCreateRequest): Promise<ValidationRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-rules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_validation_rule(rule_id: string): Promise<ValidationRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-rules/${rule_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_validation_rule(rule_id: string, data: ValidationRuleUpdateRequest): Promise<ValidationRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-rules/${rule_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_validation_rule(rule_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/validation-rules/${rule_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_pipelines(params: PipelineListParams = {}): Promise<PipelineListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/pipelines?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_pipeline(data: PipelineCreateRequest): Promise<PipelineResponse> {
  const res = await fetch(`${BASE}/api/v1/pipelines`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_pipeline(pipeline_id: string): Promise<PipelineResponse> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${pipeline_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_pipeline(pipeline_id: string, data: PipelineUpdateRequest): Promise<PipelineResponse> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${pipeline_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_pipeline(pipeline_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${pipeline_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_pipeline_executions(params: PipelineExecutionListParams = {}): Promise<PipelineExecutionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/pipeline-executions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_pipeline_execution(execution_id: string): Promise<PipelineExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/pipeline-executions/${execution_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function cancel_pipeline_execution(execution_id: string): Promise<PipelineExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/pipeline-executions/${execution_id}/cancel`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function retry_pipeline_execution(execution_id: string): Promise<PipelineExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/pipeline-executions/${execution_id}/retry`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_agents(params: AgentListParams = {}): Promise<AgentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/agents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_agent(data: AgentCreateRequest): Promise<AgentResponse> {
  const res = await fetch(`${BASE}/api/v1/agents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${BASE}/api/v1/agents/${agent_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_agent(agent_id: string, data: AgentUpdateRequest): Promise<AgentResponse> {
  const res = await fetch(`${BASE}/api/v1/agents/${agent_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_agent(agent_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/agents/${agent_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function test_agent(agent_id: string, data: AgentTestRequest): Promise<AgentTestResponse> {
  const res = await fetch(`${BASE}/api/v1/agents/${agent_id}/test`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_integrations(params: IntegrationListParams = {}): Promise<IntegrationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/integrations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_integration(data: IntegrationCreateRequest): Promise<IntegrationResponse> {
  const res = await fetch(`${BASE}/api/v1/integrations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_integration(integration_id: string): Promise<IntegrationResponse> {
  const res = await fetch(`${BASE}/api/v1/integrations/${integration_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_integration(integration_id: string, data: IntegrationUpdateRequest): Promise<IntegrationResponse> {
  const res = await fetch(`${BASE}/api/v1/integrations/${integration_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_integration(integration_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/integrations/${integration_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function test_integration(integration_id: string): Promise<IntegrationTestResponse> {
  const res = await fetch(`${BASE}/api/v1/integrations/${integration_id}/test`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_workflows(params: WorkflowListParams = {}): Promise<WorkflowListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/workflows?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_workflow(data: WorkflowCreateRequest): Promise<WorkflowResponse> {
  const res = await fetch(`${BASE}/api/v1/workflows`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_workflow(workflow_id: string): Promise<WorkflowResponse> {
  const res = await fetch(`${BASE}/api/v1/workflows/${workflow_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_workflow(workflow_id: string, data: WorkflowUpdateRequest): Promise<WorkflowResponse> {
  const res = await fetch(`${BASE}/api/v1/workflows/${workflow_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_workflow(workflow_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/workflows/${workflow_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function execute_workflow(workflow_id: string, data?: WorkflowExecuteRequest): Promise<WorkflowExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/workflows/${workflow_id}/execute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : '{}',
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_workflow_executions(params: WorkflowExecutionListParams = {}): Promise<WorkflowExecutionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/workflow-executions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_workflow_execution(execution_id: string): Promise<WorkflowExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/workflow-executions/${execution_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(period?: string): Promise<DashboardStatsResponse> {
  const q = new URLSearchParams();
  if (period) q.set('period', period);
  const res = await fetch(`${BASE}/api/v1/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_activity(limit?: number): Promise<DashboardActivityResponse> {
  const q = new URLSearchParams();
  if (limit) q.set('limit', String(limit));
  const res = await fetch(`${BASE}/api/v1/dashboard/activity?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_configuration_templates(params: ConfigurationTemplateListParams = {}): Promise<ConfigurationTemplateListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/configuration-templates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_configuration_template(data: ConfigurationTemplateCreateRequest): Promise<ConfigurationTemplateResponse> {
  const res = await fetch(`${BASE}/api/v1/configuration-templates`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_configuration_template(template_id: string): Promise<ConfigurationTemplateResponse> {
  const res = await fetch(`${BASE}/api/v1/configuration-templates/${template_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_configuration_template(template_id: string, data: ConfigurationTemplateUpdateRequest): Promise<ConfigurationTemplateResponse> {
  const res = await fetch(`${BASE}/api/v1/configuration-templates/${template_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_configuration_template(template_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/configuration-templates/${template_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}