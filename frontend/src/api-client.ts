import type { Component, ComponentCreate, ComponentUpdate, ComponentListParams, ComponentListResponse, TestSuite, TestSuiteCreate, TestSuiteUpdate, TestSuiteListParams, TestSuiteListResponse, Defect, DefectCreate, DefectUpdate, DefectListParams, DefectListResponse, DashboardStats } from './types';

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

export async function get_component(component_id: string): Promise<Component> {
  const res = await fetch(`${BASE}/api/v1/components/${component_id}`);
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

export async function update_component(component_id: string, data: ComponentUpdate): Promise<Component> {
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

export async function list_test_suites(params: TestSuiteListParams = {}): Promise<TestSuiteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/test-suites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_test_suite(test_suite_id: string): Promise<TestSuite> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${test_suite_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_test_suite(data: TestSuiteCreate): Promise<TestSuite> {
  const res = await fetch(`${BASE}/api/v1/test-suites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_test_suite(test_suite_id: string, data: TestSuiteUpdate): Promise<TestSuite> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${test_suite_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_test_suite(test_suite_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${test_suite_id}`, { method: 'DELETE' });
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

export async function get_defect(defect_id: string): Promise<Defect> {
  const res = await fetch(`${BASE}/api/v1/defects/${defect_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_defect(data: DefectCreate): Promise<Defect> {
  const res = await fetch(`${BASE}/api/v1/defects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_defect(defect_id: string, data: DefectUpdate): Promise<Defect> {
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

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}