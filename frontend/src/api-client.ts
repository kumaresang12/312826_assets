import type { PipelineResponse, PipelineCreate, PipelineUpdate, PipelineListParams, PipelineListResponse, BuildResponse, BuildListParams, BuildListResponse, TriggerPipelineInput, EnvironmentResponse, EnvironmentCreate, EnvironmentUpdate, EnvironmentListParams, EnvironmentListResponse, DashboardStats } from './types';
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
export async function trigger_pipeline(pipeline_id: string, data?: TriggerPipelineInput): Promise<BuildResponse> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${pipeline_id}/trigger`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data || {}),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_builds(params: BuildListParams = {}): Promise<BuildListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/builds?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_build(build_id: string): Promise<BuildResponse> {
  const res = await fetch(`${BASE}/api/v1/builds/${build_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function cancel_build(build_id: string): Promise<BuildResponse> {
  const res = await fetch(`${BASE}/api/v1/builds/${build_id}/cancel`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_environments(params: EnvironmentListParams = {}): Promise<EnvironmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/environments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_environment(data: EnvironmentCreate): Promise<EnvironmentResponse> {
  const res = await fetch(`${BASE}/api/v1/environments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_environment(environment_id: string): Promise<EnvironmentResponse> {
  const res = await fetch(`${BASE}/api/v1/environments/${environment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_environment(environment_id: string, data: EnvironmentUpdate): Promise<EnvironmentResponse> {
  const res = await fetch(`${BASE}/api/v1/environments/${environment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_environment(environment_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/environments/${environment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}