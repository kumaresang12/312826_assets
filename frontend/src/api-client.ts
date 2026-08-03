import type {
  DeploymentResponse,
  DeploymentCreate,
  DeploymentUpdate,
  DeploymentListParams,
  DeploymentListResponse,
  IncidentResponse,
  IncidentCreate,
  IncidentUpdate,
  IncidentListParams,
  IncidentListResponse,
  MetricResponse,
  MetricCreate,
  MetricListParams,
  MetricListResponse,
  DashboardSummary,
  RollbackRequest
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_deployments(params: DeploymentListParams = {}): Promise<DeploymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/deployments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_deployment(data: DeploymentCreate): Promise<DeploymentResponse> {
  const res = await fetch(`${API_BASE}/deployments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_deployment(id: string): Promise<DeploymentResponse> {
  const res = await fetch(`${API_BASE}/deployments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_deployment(id: string, data: DeploymentUpdate): Promise<DeploymentResponse> {
  const res = await fetch(`${API_BASE}/deployments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_deployment(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/deployments/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function rollback_deployment(id: string, data: RollbackRequest): Promise<DeploymentResponse> {
  const res = await fetch(`${API_BASE}/deployments/${id}/rollback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_incidents(params: IncidentListParams = {}): Promise<IncidentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/incidents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_incident(data: IncidentCreate): Promise<IncidentResponse> {
  const res = await fetch(`${API_BASE}/incidents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_incident(id: string): Promise<IncidentResponse> {
  const res = await fetch(`${API_BASE}/incidents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_incident(id: string, data: IncidentUpdate): Promise<IncidentResponse> {
  const res = await fetch(`${API_BASE}/incidents/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_incident(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/incidents/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_metrics(params: MetricListParams = {}): Promise<MetricListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/metrics?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_metric(data: MetricCreate): Promise<MetricResponse> {
  const res = await fetch(`${API_BASE}/metrics`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_metric(id: string): Promise<MetricResponse> {
  const res = await fetch(`${API_BASE}/metrics/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_metric(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/metrics/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${API_BASE}/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}