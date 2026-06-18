import type {
  Application, ApplicationCreate, ApplicationUpdate, ApplicationListParams, ApplicationListResponse,
  Wave, WaveDetail, WaveCreate, WaveUpdate, WaveListParams, WaveListResponse,
  Deployment, DeploymentCreate, DeploymentListParams, DeploymentListResponse,
  DashboardStats
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_applications(params: ApplicationListParams = {}): Promise<ApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_application(data: ApplicationCreate): Promise<Application> {
  const res = await fetch(`${BASE}/api/v1/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_application(id: string): Promise<Application> {
  const res = await fetch(`${BASE}/api/v1/applications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_application(id: string, data: ApplicationUpdate): Promise<Application> {
  const res = await fetch(`${BASE}/api/v1/applications/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_application(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/applications/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_waves(params: WaveListParams = {}): Promise<WaveListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/waves?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_wave(data: WaveCreate): Promise<Wave> {
  const res = await fetch(`${BASE}/api/v1/waves`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_wave(id: string): Promise<WaveDetail> {
  const res = await fetch(`${BASE}/api/v1/waves/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_wave(id: string, data: WaveUpdate): Promise<Wave> {
  const res = await fetch(`${BASE}/api/v1/waves/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_wave(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/waves/${id}`, { method: 'DELETE' });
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

export async function create_deployment(data: DeploymentCreate): Promise<Deployment> {
  const res = await fetch(`${BASE}/api/v1/deployments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_deployment(id: string): Promise<Deployment> {
  const res = await fetch(`${BASE}/api/v1/deployments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function rollback_deployment(id: string): Promise<Deployment> {
  const res = await fetch(`${BASE}/api/v1/deployments/${id}/rollback`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}