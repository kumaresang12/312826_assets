import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, ComponentListResponse, TestResultResponse, TestResultCreate, TestResultListParams, TestResultListResponse, DefectResponse, DefectCreate, DefectUpdate, DefectListParams, DefectListResponse, DashboardSummary } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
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
export async function get_component(component_id: string): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components/${component_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_component(data: ComponentCreate): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_component(component_id: string, data: ComponentUpdate): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components/${component_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_component(component_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/components/${component_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_test_results(params: TestResultListParams = {}): Promise<TestResultListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/test-results?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_result(test_result_id: string): Promise<TestResultResponse> {
  const res = await fetch(`${BASE}/api/v1/test-results/${test_result_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_result(data: TestResultCreate): Promise<TestResultResponse> {
  const res = await fetch(`${BASE}/api/v1/test-results`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_result(test_result_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-results/${test_result_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_defects(params: DefectListParams = {}): Promise<DefectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/defects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_defect(defect_id: string): Promise<DefectResponse> {
  const res = await fetch(`${BASE}/api/v1/defects/${defect_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_defect(data: DefectCreate): Promise<DefectResponse> {
  const res = await fetch(`${BASE}/api/v1/defects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_defect(defect_id: string, data: DefectUpdate): Promise<DefectResponse> {
  const res = await fetch(`${BASE}/api/v1/defects/${defect_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_defect(defect_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/defects/${defect_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}