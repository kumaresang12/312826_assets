import type {
  ProjectResponse,
  ProjectCreate,
  ProjectUpdate,
  ProjectListParams,
  ProjectListResponse,
  MigrationTaskResponse,
  MigrationTaskCreate,
  MigrationTaskUpdate,
  MigrationTaskListParams,
  MigrationTaskListResponse,
  TestRunResponse,
  TestRunCreate,
  TestRunListParams,
  TestRunListResponse,
  ProjectStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_project(data: ProjectCreate): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_project(project_id: string): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_project(project_id: string, data: ProjectUpdate): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/projects/${project_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_project_stats(project_id: string): Promise<ProjectStats> {
  const res = await fetch(`${API_BASE}/projects/${project_id}/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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
export async function create_migration_task(data: MigrationTaskCreate): Promise<MigrationTaskResponse> {
  const res = await fetch(`${API_BASE}/migration-tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_migration_task(task_id: string): Promise<MigrationTaskResponse> {
  const res = await fetch(`${API_BASE}/migration-tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_migration_task(task_id: string, data: MigrationTaskUpdate): Promise<MigrationTaskResponse> {
  const res = await fetch(`${API_BASE}/migration-tasks/${task_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_migration_task(task_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/migration-tasks/${task_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_test_runs(params: TestRunListParams = {}): Promise<TestRunListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/test-runs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_run(data: TestRunCreate): Promise<TestRunResponse> {
  const res = await fetch(`${API_BASE}/test-runs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_run(test_run_id: string): Promise<TestRunResponse> {
  const res = await fetch(`${API_BASE}/test-runs/${test_run_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_run(test_run_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/test-runs/${test_run_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}