import type { ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListParams, ApplicationListResponse, DefectCreate, DefectUpdate, DefectResponse, DefectListParams, DefectListResponse, TestCaseCreate, TestCaseUpdate, TestCaseResponse, TestCaseListParams, TestCaseListResponse, DashboardSummary } from './types';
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
export async function create_application(data: ApplicationCreate): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_application(id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_application(id: string, data: ApplicationUpdate): Promise<ApplicationResponse> {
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
export async function create_defect(data: DefectCreate): Promise<DefectResponse> {
  const res = await fetch(`${BASE}/api/v1/defects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_defect(id: string): Promise<DefectResponse> {
  const res = await fetch(`${BASE}/api/v1/defects/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_defect(id: string, data: DefectUpdate): Promise<DefectResponse> {
  const res = await fetch(`${BASE}/api/v1/defects/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_defect(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/defects/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_test_cases(params: TestCaseListParams = {}): Promise<TestCaseListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/test-cases?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_case(data: TestCaseCreate): Promise<TestCaseResponse> {
  const res = await fetch(`${BASE}/api/v1/test-cases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_case(id: string): Promise<TestCaseResponse> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_test_case(id: string, data: TestCaseUpdate): Promise<TestCaseResponse> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_case(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}