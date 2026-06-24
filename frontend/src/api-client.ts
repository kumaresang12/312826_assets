import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, ModuleListResponse, TestRunResponse, TestRunCreate, TestRunUpdate, TestRunListParams, TestRunListResponse, IncidentResponse, IncidentCreate, IncidentUpdate, IncidentListParams, IncidentListResponse, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_modules(params: ModuleListParams = {}): Promise<ModuleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/modules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_module(module_id: string): Promise<ModuleResponse> {
  const res = await fetch(`${BASE}/api/v1/modules/${module_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_module(data: ModuleCreate): Promise<ModuleResponse> {
  const res = await fetch(`${BASE}/api/v1/modules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_module(module_id: string, data: ModuleUpdate): Promise<ModuleResponse> {
  const res = await fetch(`${BASE}/api/v1/modules/${module_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_module(module_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/modules/${module_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_test_runs(params: TestRunListParams = {}): Promise<TestRunListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/test-runs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_run(test_run_id: string): Promise<TestRunResponse> {
  const res = await fetch(`${BASE}/api/v1/test-runs/${test_run_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_run(data: TestRunCreate): Promise<TestRunResponse> {
  const res = await fetch(`${BASE}/api/v1/test-runs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_test_run(test_run_id: string, data: TestRunUpdate): Promise<TestRunResponse> {
  const res = await fetch(`${BASE}/api/v1/test-runs/${test_run_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_run(test_run_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-runs/${test_run_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_incidents(params: IncidentListParams = {}): Promise<IncidentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/incidents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_incident(incident_id: string): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents/${incident_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_incident(data: IncidentCreate): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_incident(incident_id: string, data: IncidentUpdate): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents/${incident_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_incident(incident_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/incidents/${incident_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}