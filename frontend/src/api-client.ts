import type { MigrationResponse, MigrationCreate, MigrationUpdate, MigrationListParams, MigrationListResponse, TestExecutionResponse, TestExecutionCreate, TestExecutionUpdate, TestExecutionListParams, TestExecutionListResponse, DefectResponse, DefectCreate, DefectUpdate, DefectListParams, DefectListResponse, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_migrations(params: MigrationListParams = {}): Promise<MigrationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/migrations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_migration(data: MigrationCreate): Promise<MigrationResponse> {
  const res = await fetch(`${BASE}/api/v1/migrations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_migration(migration_id: string): Promise<MigrationResponse> {
  const res = await fetch(`${BASE}/api/v1/migrations/${migration_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_migration(migration_id: string, data: MigrationUpdate): Promise<MigrationResponse> {
  const res = await fetch(`${BASE}/api/v1/migrations/${migration_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_migration(migration_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/migrations/${migration_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_test_executions(params: TestExecutionListParams = {}): Promise<TestExecutionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/test-executions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_execution(data: TestExecutionCreate): Promise<TestExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/test-executions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_execution(execution_id: string): Promise<TestExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/test-executions/${execution_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_test_execution(execution_id: string, data: TestExecutionUpdate): Promise<TestExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/test-executions/${execution_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_execution(execution_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-executions/${execution_id}`, { method: 'DELETE' });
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
export async function get_defect(defect_id: string): Promise<DefectResponse> {
  const res = await fetch(`${BASE}/api/v1/defects/${defect_id}`);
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
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}