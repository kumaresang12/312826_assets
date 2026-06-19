import type { Application, ApplicationCreate, ApplicationUpdate, ApplicationListParams, ApplicationListResponse, Wave, WaveCreate, WaveUpdate, WaveListParams, WaveListResponse, Execution, ExecutionCreate, ExecutionUpdate, ExecutionListParams, ExecutionListResponse, DashboardSummary } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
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
export async function get_wave(id: string): Promise<Wave> {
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
export async function create_execution(data: ExecutionCreate): Promise<Execution> {
  const res = await fetch(`${BASE}/api/v1/executions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_execution(id: string): Promise<Execution> {
  const res = await fetch(`${BASE}/api/v1/executions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_execution(id: string, data: ExecutionUpdate): Promise<Execution> {
  const res = await fetch(`${BASE}/api/v1/executions/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_execution(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/executions/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}