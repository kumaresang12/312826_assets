import type { PipelineResponse, PipelineCreate, PipelineUpdate, PipelineListParams, PipelineListResponse, MigrationJobResponse, MigrationJobListParams, MigrationJobListResponse, RollbackRequest, CheckpointResponse, CheckpointListParams, CheckpointListResponse, CheckpointReview, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_pipelines(params: PipelineListParams = {}): Promise<PipelineListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/pipelines?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_pipeline(data: PipelineCreate): Promise<PipelineResponse> {
  const res = await fetch(`${API_BASE}/pipelines`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_pipeline(id: string): Promise<PipelineResponse> {
  const res = await fetch(`${API_BASE}/pipelines/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_pipeline(id: string, data: PipelineUpdate): Promise<PipelineResponse> {
  const res = await fetch(`${API_BASE}/pipelines/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_pipeline(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/pipelines/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function execute_pipeline(id: string): Promise<MigrationJobResponse> {
  const res = await fetch(`${API_BASE}/pipelines/${id}/execute`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_migration_jobs(params: MigrationJobListParams = {}): Promise<MigrationJobListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/migration-jobs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_migration_job(id: string): Promise<MigrationJobResponse> {
  const res = await fetch(`${API_BASE}/migration-jobs/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function pause_migration_job(id: string): Promise<MigrationJobResponse> {
  const res = await fetch(`${API_BASE}/migration-jobs/${id}/pause`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function resume_migration_job(id: string): Promise<MigrationJobResponse> {
  const res = await fetch(`${API_BASE}/migration-jobs/${id}/resume`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function rollback_migration_job(id: string, data: RollbackRequest): Promise<MigrationJobResponse> {
  const res = await fetch(`${API_BASE}/migration-jobs/${id}/rollback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_checkpoints(params: CheckpointListParams = {}): Promise<CheckpointListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/checkpoints?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_checkpoint(id: string): Promise<CheckpointResponse> {
  const res = await fetch(`${API_BASE}/checkpoints/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function review_checkpoint(id: string, data: CheckpointReview): Promise<CheckpointResponse> {
  const res = await fetch(`${API_BASE}/checkpoints/${id}/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}