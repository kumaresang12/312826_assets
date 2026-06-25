import type { JobCreate, JobUpdate, JobResponse, JobListResponse, JobListParams, ExecutionResponse, ExecutionDetailResponse, ExecutionListResponse, ExecutionListParams, MetricListResponse, MetricListParams, MetricsSummaryResponse, TriggerJobRequest, Period } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_jobs(params: JobListParams = {}): Promise<JobListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/jobs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_job(data: JobCreate): Promise<JobResponse> {
  const res = await fetch(`${BASE}/api/v1/jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_job(job_id: string): Promise<JobResponse> {
  const res = await fetch(`${BASE}/api/v1/jobs/${job_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_job(job_id: string, data: JobUpdate): Promise<JobResponse> {
  const res = await fetch(`${BASE}/api/v1/jobs/${job_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_job(job_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/jobs/${job_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function trigger_job(job_id: string, data?: TriggerJobRequest): Promise<ExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/jobs/${job_id}/trigger`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data || {}),
  });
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
export async function get_execution(execution_id: string): Promise<ExecutionDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/executions/${execution_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function cancel_execution(execution_id: string): Promise<ExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/executions/${execution_id}/cancel`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_metrics(params: MetricListParams = {}): Promise<MetricListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/metrics?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_metrics_summary(period: Period = 'week'): Promise<MetricsSummaryResponse> {
  const res = await fetch(`${BASE}/api/v1/metrics/summary?period=${period}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}