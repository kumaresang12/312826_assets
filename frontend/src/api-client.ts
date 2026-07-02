import type { Pipeline, PipelineCreate, PipelineUpdate, PipelineListParams, PipelineListResponse, Execution, ExecutionListParams, ExecutionListResponse, TransformationRule, TransformationRuleCreate, TransformationRuleUpdate, TransformationRuleListParams, TransformationRuleListResponse, ValidationResult, ValidationResultListParams, ValidationResultListResponse, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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
export async function create_pipeline(data: PipelineCreate): Promise<Pipeline> {
  const res = await fetch(`${BASE}/api/v1/pipelines`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_pipeline(pipeline_id: string): Promise<Pipeline> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${pipeline_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_pipeline(pipeline_id: string, data: PipelineUpdate): Promise<Pipeline> {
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
export async function execute_pipeline(pipeline_id: string): Promise<Execution> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${pipeline_id}/execute`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_executions(params: ExecutionListParams = {}): Promise<ExecutionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/executions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_execution(execution_id: string): Promise<Execution> {
  const res = await fetch(`${BASE}/api/v1/executions/${execution_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function cancel_execution(execution_id: string): Promise<Execution> {
  const res = await fetch(`${BASE}/api/v1/executions/${execution_id}/cancel`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_transformation_rules(params: TransformationRuleListParams = {}): Promise<TransformationRuleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/transformation-rules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_transformation_rule(data: TransformationRuleCreate): Promise<TransformationRule> {
  const res = await fetch(`${BASE}/api/v1/transformation-rules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_transformation_rule(rule_id: string): Promise<TransformationRule> {
  const res = await fetch(`${BASE}/api/v1/transformation-rules/${rule_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_transformation_rule(rule_id: string, data: TransformationRuleUpdate): Promise<TransformationRule> {
  const res = await fetch(`${BASE}/api/v1/transformation-rules/${rule_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_transformation_rule(rule_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/transformation-rules/${rule_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_validation_results(params: ValidationResultListParams = {}): Promise<ValidationResultListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/validation-results?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_validation_result(result_id: string): Promise<ValidationResult> {
  const res = await fetch(`${BASE}/api/v1/validation-results/${result_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}