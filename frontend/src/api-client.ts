import type { MigrationResponse, MigrationCreate, MigrationUpdate, MigrationListParams, MigrationListResponse, TestExecutionResponse, TestExecutionCreate, TestExecutionUpdate, TestExecutionListParams, TestExecutionListResponse, ValidationResponse, ValidationCreate, ValidationUpdate, ValidationListParams, ValidationListResponse, DashboardSummary } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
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
  const res = await fetch(`${BASE}/api/v1/migrations/${migration_id}`, {
    method: 'DELETE',
  });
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
  const res = await fetch(`${BASE}/api/v1/test-executions/${execution_id}`, {
    method: 'DELETE',
  });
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
export async function create_validation(data: ValidationCreate): Promise<ValidationResponse> {
  const res = await fetch(`${BASE}/api/v1/validations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_validation(validation_id: string): Promise<ValidationResponse> {
  const res = await fetch(`${BASE}/api/v1/validations/${validation_id}`);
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
  const res = await fetch(`${BASE}/api/v1/validations/${validation_id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}
export async function run_validation(validation_id: string): Promise<ValidationResponse> {
  const res = await fetch(`${BASE}/api/v1/validations/${validation_id}/run`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}