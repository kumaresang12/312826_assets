import type {
  FeatureFlag, FeatureFlagCreate, FeatureFlagUpdate, FeatureFlagListParams, FeatureFlagListResponse,
  MigrationTask, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams, MigrationTaskListResponse,
  SharedComponent, SharedComponentCreate, SharedComponentUpdate, SharedComponentListParams, SharedComponentListResponse,
  DashboardStats
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_feature_flags(params: FeatureFlagListParams = {}): Promise<FeatureFlagListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/feature-flags?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_feature_flag(data: FeatureFlagCreate): Promise<FeatureFlag> {
  const res = await fetch(`${BASE}/api/v1/feature-flags`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_feature_flag(flag_id: string): Promise<FeatureFlag> {
  const res = await fetch(`${BASE}/api/v1/feature-flags/${flag_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_feature_flag(flag_id: string, data: FeatureFlagUpdate): Promise<FeatureFlag> {
  const res = await fetch(`${BASE}/api/v1/feature-flags/${flag_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_feature_flag(flag_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/feature-flags/${flag_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function toggle_feature_flag(flag_id: string): Promise<FeatureFlag> {
  const res = await fetch(`${BASE}/api/v1/feature-flags/${flag_id}/toggle`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_migration_tasks(params: MigrationTaskListParams = {}): Promise<MigrationTaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/migration-tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_migration_task(data: MigrationTaskCreate): Promise<MigrationTask> {
  const res = await fetch(`${BASE}/api/v1/migration-tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_migration_task(task_id: string): Promise<MigrationTask> {
  const res = await fetch(`${BASE}/api/v1/migration-tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_migration_task(task_id: string, data: MigrationTaskUpdate): Promise<MigrationTask> {
  const res = await fetch(`${BASE}/api/v1/migration-tasks/${task_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_migration_task(task_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/migration-tasks/${task_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_shared_components(params: SharedComponentListParams = {}): Promise<SharedComponentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/shared-components?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_shared_component(data: SharedComponentCreate): Promise<SharedComponent> {
  const res = await fetch(`${BASE}/api/v1/shared-components`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_shared_component(component_id: string): Promise<SharedComponent> {
  const res = await fetch(`${BASE}/api/v1/shared-components/${component_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_shared_component(component_id: string, data: SharedComponentUpdate): Promise<SharedComponent> {
  const res = await fetch(`${BASE}/api/v1/shared-components/${component_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_shared_component(component_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/shared-components/${component_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}