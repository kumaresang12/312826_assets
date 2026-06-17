import type {
  ComponentResponse,
  ComponentCreateRequest,
  ComponentUpdateRequest,
  ComponentListParams,
  ComponentListResponse,
  MetricResponse,
  MetricCreateRequest,
  MetricListParams,
  MetricListResponse,
  QualityGateResponse,
  QualityGateCreateRequest,
  QualityGateListParams,
  QualityGateListResponse,
  DashboardSummaryResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_components(params: ComponentListParams = {}): Promise<ComponentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/components?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_component(data: ComponentCreateRequest): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_component(id: string): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_component(id: string, data: ComponentUpdateRequest): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_component(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/components/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_metrics(params: MetricListParams = {}): Promise<MetricListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/metrics?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_metric(data: MetricCreateRequest): Promise<MetricResponse> {
  const res = await fetch(`${BASE}/api/v1/metrics`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_metric(id: string): Promise<MetricResponse> {
  const res = await fetch(`${BASE}/api/v1/metrics/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_metric(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/metrics/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_quality_gates(params: QualityGateListParams = {}): Promise<QualityGateListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/quality-gates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_quality_gate(data: QualityGateCreateRequest): Promise<QualityGateResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-gates`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_quality_gate(id: string): Promise<QualityGateResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-gates/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_quality_gate(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/quality-gates/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_summary(): Promise<DashboardSummaryResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}