import type { WorkloadResponse, WorkloadCreate, WorkloadUpdate, WorkloadListParams, WorkloadListResponse, ValidationResponse, ValidationCreate, ValidationUpdate, ValidationListParams, ValidationListResponse, ConfigurationResponse, ConfigurationCreate, ConfigurationUpdate, ConfigurationListParams, ConfigurationListResponse, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_workloads(params: WorkloadListParams = {}): Promise<WorkloadListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/workloads?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_workload(workload_id: string): Promise<WorkloadResponse> {
  const res = await fetch(`${BASE}/api/v1/workloads/${workload_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_workload(data: WorkloadCreate): Promise<WorkloadResponse> {
  const res = await fetch(`${BASE}/api/v1/workloads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_workload(workload_id: string, data: WorkloadUpdate): Promise<WorkloadResponse> {
  const res = await fetch(`${BASE}/api/v1/workloads/${workload_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_workload(workload_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/workloads/${workload_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_validations(params: ValidationListParams = {}): Promise<ValidationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/validations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_validation(validation_id: string): Promise<ValidationResponse> {
  const res = await fetch(`${BASE}/api/v1/validations/${validation_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_validation(data: ValidationCreate): Promise<ValidationResponse> {
  const res = await fetch(`${BASE}/api/v1/validations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_validation(validation_id: string, data: ValidationUpdate): Promise<ValidationResponse> {
  const res = await fetch(`${BASE}/api/v1/validations/${validation_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_validation(validation_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/validations/${validation_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_configurations(params: ConfigurationListParams = {}): Promise<ConfigurationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/configurations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_configuration(configuration_id: string): Promise<ConfigurationResponse> {
  const res = await fetch(`${BASE}/api/v1/configurations/${configuration_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_configuration(data: ConfigurationCreate): Promise<ConfigurationResponse> {
  const res = await fetch(`${BASE}/api/v1/configurations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_configuration(configuration_id: string, data: ConfigurationUpdate): Promise<ConfigurationResponse> {
  const res = await fetch(`${BASE}/api/v1/configurations/${configuration_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_configuration(configuration_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/configurations/${configuration_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}