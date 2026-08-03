import type { Component, ComponentCreate, ComponentUpdate, ComponentListParams, ComponentListResponse, TestRun, TestRunCreate, TestRunUpdate, TestRunListParams, TestRunListResponse, QualityMetric, QualityMetricCreate, QualityMetricListParams, QualityMetricListResponse, DashboardSummary } from './types';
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
export async function create_component(data: ComponentCreate): Promise<Component> {
  const res = await fetch(`${BASE}/api/v1/components`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_component(id: string): Promise<Component> {
  const res = await fetch(`${BASE}/api/v1/components/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_component(id: string, data: ComponentUpdate): Promise<Component> {
  const res = await fetch(`${BASE}/api/v1/components/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_component(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/components/${id}`, { method: 'DELETE' });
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
export async function create_test_run(data: TestRunCreate): Promise<TestRun> {
  const res = await fetch(`${BASE}/api/v1/test-runs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_run(id: string): Promise<TestRun> {
  const res = await fetch(`${BASE}/api/v1/test-runs/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_test_run(id: string, data: TestRunUpdate): Promise<TestRun> {
  const res = await fetch(`${BASE}/api/v1/test-runs/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_run(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-runs/${id}`, { method: 'DELETE' });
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
export async function create_quality_metric(data: QualityMetricCreate): Promise<QualityMetric> {
  const res = await fetch(`${BASE}/api/v1/quality-metrics`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_quality_metric(id: string): Promise<QualityMetric> {
  const res = await fetch(`${BASE}/api/v1/quality-metrics/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_quality_metric(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/quality-metrics/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}