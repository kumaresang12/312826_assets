import type { MigrationTaskResponse, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams, MigrationTaskListResponse, DeploymentResponse, DeploymentCreate, DeploymentUpdate, DeploymentListParams, DeploymentListResponse, QualityMetricResponse, QualityMetricCreate, QualityMetricUpdate, QualityMetricListParams, QualityMetricListResponse, DashboardSummary } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_migration_tasks(params: MigrationTaskListParams = {}): Promise<MigrationTaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/migration-tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_migration_task(task_id: string): Promise<MigrationTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/migration-tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_migration_task(data: MigrationTaskCreate): Promise<MigrationTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/migration-tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_migration_task(task_id: string, data: MigrationTaskUpdate): Promise<MigrationTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/migration-tasks/${task_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_migration_task(task_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/migration-tasks/${task_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_deployments(params: DeploymentListParams = {}): Promise<DeploymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/deployments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_deployment(deployment_id: string): Promise<DeploymentResponse> {
  const res = await fetch(`${BASE}/api/v1/deployments/${deployment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_deployment(data: DeploymentCreate): Promise<DeploymentResponse> {
  const res = await fetch(`${BASE}/api/v1/deployments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_deployment(deployment_id: string, data: DeploymentUpdate): Promise<DeploymentResponse> {
  const res = await fetch(`${BASE}/api/v1/deployments/${deployment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_deployment(deployment_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/deployments/${deployment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_quality_metrics(params: QualityMetricListParams = {}): Promise<QualityMetricListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/quality-metrics?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_quality_metric(metric_id: string): Promise<QualityMetricResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-metrics/${metric_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_quality_metric(data: QualityMetricCreate): Promise<QualityMetricResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-metrics`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_quality_metric(metric_id: string, data: QualityMetricUpdate): Promise<QualityMetricResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-metrics/${metric_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_quality_metric(metric_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/quality-metrics/${metric_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}