import type { Pipeline, PipelineCreate, PipelineUpdate, PipelineListParams, PipelineListResponse, Execution, ExecutionListParams, ExecutionListResponse, TransformationRule, TransformationRuleCreate, TransformationRuleUpdate, TransformationRuleListParams, TransformationRuleListResponse, ValidationResult, ValidationResultListParams, ValidationResultListResponse, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
export async function get_health(): Promise<{ status: string }> {
  return request(`${API}/health`);
}
export async function list_pipelines(params: PipelineListParams = {}): Promise<PipelineListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const qs = q.toString();
  return request(`${API}/pipelines${qs ? '?' + qs : ''}`);
}
export async function create_pipeline(data: PipelineCreate): Promise<Pipeline> {
  return request(`${API}/pipelines`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
}
export async function get_pipeline(id: string): Promise<Pipeline> {
  return request(`${API}/pipelines/${id}`);
}
export async function update_pipeline(id: string, data: PipelineUpdate): Promise<Pipeline> {
  return request(`${API}/pipelines/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
}
export async function delete_pipeline(id: string): Promise<void> {
  return request(`${API}/pipelines/${id}`, { method: 'DELETE' });
}
export async function run_pipeline(id: string): Promise<Execution> {
  return request(`${API}/pipelines/${id}/run`, { method: 'POST' });
}
export async function pause_pipeline(id: string): Promise<Pipeline> {
  return request(`${API}/pipelines/${id}/pause`, { method: 'POST' });
}
export async function resume_pipeline(id: string): Promise<Pipeline> {
  return request(`${API}/pipelines/${id}/resume`, { method: 'POST' });
}
export async function list_executions(params: ExecutionListParams = {}): Promise<ExecutionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const qs = q.toString();
  return request(`${API}/executions${qs ? '?' + qs : ''}`);
}
export async function get_execution(id: string): Promise<Execution> {
  return request(`${API}/executions/${id}`);
}
export async function cancel_execution(id: string): Promise<Execution> {
  return request(`${API}/executions/${id}/cancel`, { method: 'POST' });
}
export async function retry_execution(id: string): Promise<Execution> {
  return request(`${API}/executions/${id}/retry`, { method: 'POST' });
}
export async function list_transformation_rules(params: TransformationRuleListParams = {}): Promise<TransformationRuleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const qs = q.toString();
  return request(`${API}/transformation-rules${qs ? '?' + qs : ''}`);
}
export async function create_transformation_rule(data: TransformationRuleCreate): Promise<TransformationRule> {
  return request(`${API}/transformation-rules`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
}
export async function get_transformation_rule(id: string): Promise<TransformationRule> {
  return request(`${API}/transformation-rules/${id}`);
}
export async function update_transformation_rule(id: string, data: TransformationRuleUpdate): Promise<TransformationRule> {
  return request(`${API}/transformation-rules/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
}
export async function delete_transformation_rule(id: string): Promise<void> {
  return request(`${API}/transformation-rules/${id}`, { method: 'DELETE' });
}
export async function list_validation_results(params: ValidationResultListParams = {}): Promise<ValidationResultListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const qs = q.toString();
  return request(`${API}/validation-results${qs ? '?' + qs : ''}`);
}
export async function get_validation_result(id: string): Promise<ValidationResult> {
  return request(`${API}/validation-results/${id}`);
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  return request(`${API}/dashboard/stats`);
}