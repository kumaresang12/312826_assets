import type { DatasetResponse, DatasetCreateRequest, DatasetUpdateRequest, DatasetListParams, DatasetListResponse, ValidationResponse, ValidationCreateRequest, ValidationListParams, ValidationListResponse, ReconciliationResponse, ReconciliationCreateRequest, ReconciliationListParams, ReconciliationListResponse, DashboardStatsResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_datasets(params: DatasetListParams = {}): Promise<DatasetListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/datasets?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_dataset(data: DatasetCreateRequest): Promise<DatasetResponse> {
  const res = await fetch(`${BASE}/api/v1/datasets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dataset(id: string): Promise<DatasetResponse> {
  const res = await fetch(`${BASE}/api/v1/datasets/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_dataset(id: string, data: DatasetUpdateRequest): Promise<DatasetResponse> {
  const res = await fetch(`${BASE}/api/v1/datasets/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_dataset(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/datasets/${id}`, { method: 'DELETE' });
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
export async function create_validation(data: ValidationCreateRequest): Promise<ValidationResponse> {
  const res = await fetch(`${BASE}/api/v1/validations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_validation(id: string): Promise<ValidationResponse> {
  const res = await fetch(`${BASE}/api/v1/validations/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_validation(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/validations/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_reconciliations(params: ReconciliationListParams = {}): Promise<ReconciliationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reconciliations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_reconciliation(data: ReconciliationCreateRequest): Promise<ReconciliationResponse> {
  const res = await fetch(`${BASE}/api/v1/reconciliations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_reconciliation(id: string): Promise<ReconciliationResponse> {
  const res = await fetch(`${BASE}/api/v1/reconciliations/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_reconciliation(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/reconciliations/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}