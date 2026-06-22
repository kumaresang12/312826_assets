import type {
  ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, ApplicationListResponse,
  WaveResponse, WaveCreate, WaveUpdate, WaveListParams, WaveListResponse,
  DeploymentResponse, DeploymentCreate, DeploymentUpdate, DeploymentListParams, DeploymentListResponse,
  ValidationResponse, ValidationCreate, ValidationUpdate, ValidationListParams, ValidationListResponse,
  DashboardSummary
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${API_BASE}/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_applications(params: ApplicationListParams = {}): Promise<ApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_application(id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${API_BASE}/applications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_application(data: ApplicationCreate): Promise<ApplicationResponse> {
  const res = await fetch(`${API_BASE}/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_application(id: string, data: ApplicationUpdate): Promise<ApplicationResponse> {
  const res = await fetch(`${API_BASE}/applications/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_application(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/applications/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_waves(params: WaveListParams = {}): Promise<WaveListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/waves?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_wave(id: string): Promise<WaveResponse> {
  const res = await fetch(`${API_BASE}/waves/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_wave(data: WaveCreate): Promise<WaveResponse> {
  const res = await fetch(`${API_BASE}/waves`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_wave(id: string, data: WaveUpdate): Promise<WaveResponse> {
  const res = await fetch(`${API_BASE}/waves/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_wave(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/waves/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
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
export async function get_deployment(id: string): Promise<DeploymentResponse> {
  const res = await fetch(`${API_BASE}/deployments/${id}`);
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
export async function rollback_deployment(id: string, reason: string): Promise<DeploymentResponse> {
  const res = await fetch(`${API_BASE}/deployments/${id}/rollback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_validations(params: ValidationListParams = {}): Promise<ValidationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/validations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_validation(id: string): Promise<ValidationResponse> {
  const res = await fetch(`${API_BASE}/validations/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_validation(data: ValidationCreate): Promise<ValidationResponse> {
  const res = await fetch(`${API_BASE}/validations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_validation(id: string, data: ValidationUpdate): Promise<ValidationResponse> {
  const res = await fetch(`${API_BASE}/validations/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_validation(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/validations/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}