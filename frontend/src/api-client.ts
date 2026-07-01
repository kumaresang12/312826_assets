import type {
  ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, ComponentListResponse,
  MigrationTaskResponse, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams, MigrationTaskListResponse,
  TestResultResponse, TestResultCreate, TestResultListParams, TestResultListResponse,
  DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_components(params: ComponentListParams = {}): Promise<ComponentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/components?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_component(component_id: string): Promise<ComponentResponse> {
  const res = await fetch(`${API_BASE}/components/${component_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_component(data: ComponentCreate): Promise<ComponentResponse> {
  const res = await fetch(`${API_BASE}/components`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_component(component_id: string, data: ComponentUpdate): Promise<ComponentResponse> {
  const res = await fetch(`${API_BASE}/components/${component_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_component(component_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/components/${component_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_migration_tasks(params: MigrationTaskListParams = {}): Promise<MigrationTaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/migration-tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_migration_task(task_id: string): Promise<MigrationTaskResponse> {
  const res = await fetch(`${API_BASE}/migration-tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_migration_task(data: MigrationTaskCreate): Promise<MigrationTaskResponse> {
  const res = await fetch(`${API_BASE}/migration-tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_migration_task(task_id: string, data: MigrationTaskUpdate): Promise<MigrationTaskResponse> {
  const res = await fetch(`${API_BASE}/migration-tasks/${task_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_migration_task(task_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/migration-tasks/${task_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_test_results(params: TestResultListParams = {}): Promise<TestResultListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/test-results?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_result(result_id: string): Promise<TestResultResponse> {
  const res = await fetch(`${API_BASE}/test-results/${result_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_result(data: TestResultCreate): Promise<TestResultResponse> {
  const res = await fetch(`${API_BASE}/test-results`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_result(result_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/test-results/${result_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}