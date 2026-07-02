import type { PipelineResponse, PipelineCreate, PipelineUpdate, PipelineListParams, PipelineListResponse, SyncJobResponse, SyncJobCreate, SyncJobListParams, SyncJobListResponse, TransformationRuleResponse, TransformationRuleCreate, TransformationRuleUpdate, TransformationRuleListParams, TransformationRuleListResponse, ErrorLogResponse, ErrorLogListParams, ErrorLogListResponse, ResolveErrorInput, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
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
export async function create_pipeline(data: PipelineCreate): Promise<PipelineResponse> {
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
export async function update_pipeline(pipeline_id: string, data: PipelineUpdate): Promise<PipelineResponse> {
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
export async function start_pipeline(pipeline_id: string): Promise<PipelineResponse> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${pipeline_id}/start`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function pause_pipeline(pipeline_id: string): Promise<PipelineResponse> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${pipeline_id}/pause`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_sync_jobs(params: SyncJobListParams = {}): Promise<SyncJobListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/sync-jobs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_sync_job(data: SyncJobCreate): Promise<SyncJobResponse> {
  const res = await fetch(`${BASE}/api/v1/sync-jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_sync_job(job_id: string): Promise<SyncJobResponse> {
  const res = await fetch(`${BASE}/api/v1/sync-jobs/${job_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_sync_job(job_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/sync-jobs/${job_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function retry_sync_job(job_id: string): Promise<SyncJobResponse> {
  const res = await fetch(`${BASE}/api/v1/sync-jobs/${job_id}/retry`, { method: 'POST' });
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
export async function create_transformation_rule(data: TransformationRuleCreate): Promise<TransformationRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/transformation-rules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_transformation_rule(rule_id: string): Promise<TransformationRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/transformation-rules/${rule_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_transformation_rule(rule_id: string, data: TransformationRuleUpdate): Promise<TransformationRuleResponse> {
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
export async function list_error_logs(params: ErrorLogListParams = {}): Promise<ErrorLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/error-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_error_log(log_id: string): Promise<ErrorLogResponse> {
  const res = await fetch(`${BASE}/api/v1/error-logs/${log_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function resolve_error_log(log_id: string, data: ResolveErrorInput): Promise<ErrorLogResponse> {
  const res = await fetch(`${BASE}/api/v1/error-logs/${log_id}/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}