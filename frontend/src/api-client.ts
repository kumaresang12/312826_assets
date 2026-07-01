import type {
  ProjectResponse,
  ProjectCreate,
  ProjectUpdate,
  ProjectListParams,
  EntityResponse,
  EntityCreate,
  EntityUpdate,
  EntityListParams,
  TestComparisonResponse,
  TestComparisonCreate,
  TestComparisonUpdate,
  TestComparisonListParams,
  DashboardStats,
  PaginatedResponse,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_projects(params: ProjectListParams = {}): Promise<PaginatedResponse<ProjectResponse>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_project(project_id: string): Promise<ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_project(data: ProjectCreate): Promise<ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_project(project_id: string, data: ProjectUpdate): Promise<ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_entities(params: EntityListParams = {}): Promise<PaginatedResponse<EntityResponse>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/entities?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_entity(entity_id: string): Promise<EntityResponse> {
  const res = await fetch(`${BASE}/api/v1/entities/${entity_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_entity(data: EntityCreate): Promise<EntityResponse> {
  const res = await fetch(`${BASE}/api/v1/entities`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_entity(entity_id: string, data: EntityUpdate): Promise<EntityResponse> {
  const res = await fetch(`${BASE}/api/v1/entities/${entity_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_entity(entity_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/entities/${entity_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_test_comparisons(params: TestComparisonListParams = {}): Promise<PaginatedResponse<TestComparisonResponse>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/test-comparisons?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_test_comparison(comparison_id: string): Promise<TestComparisonResponse> {
  const res = await fetch(`${BASE}/api/v1/test-comparisons/${comparison_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_test_comparison(data: TestComparisonCreate): Promise<TestComparisonResponse> {
  const res = await fetch(`${BASE}/api/v1/test-comparisons`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_test_comparison(comparison_id: string, data: TestComparisonUpdate): Promise<TestComparisonResponse> {
  const res = await fetch(`${BASE}/api/v1/test-comparisons/${comparison_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_test_comparison(comparison_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-comparisons/${comparison_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function run_test_comparison(comparison_id: string): Promise<TestComparisonResponse> {
  const res = await fetch(`${BASE}/api/v1/test-comparisons/${comparison_id}/run`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}