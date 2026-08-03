import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, ApplicationListResponse, DefectResponse, DefectCreate, DefectUpdate, DefectListParams, DefectListResponse, TestRunResponse, TestRunCreate, TestRunUpdate, TestRunListParams, TestRunListResponse, DashboardSummary } from './types';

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

export async function get_application(application_id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}`);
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

export async function update_application(application_id: string, data: ApplicationUpdate): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_application(application_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}`, { method: 'DELETE' });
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
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_test_run(test_run_id: string, data: TestRunUpdate): Promise<TestRunResponse> {
  const res = await fetch(`${BASE}/api/v1/test-runs/${test_run_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_test_run(test_run_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-runs/${test_run_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}