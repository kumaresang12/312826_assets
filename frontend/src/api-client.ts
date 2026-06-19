import type {
  ResourceResponse, ResourceCreate, ResourceUpdate, ResourceListParams, ResourceListResponse,
  MigrationResponse, MigrationCreate, MigrationUpdate, MigrationListParams, MigrationListResponse,
  PipelineResponse, PipelineCreate, PipelineUpdate, PipelineListParams, PipelineListResponse,
  DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_resources(params: ResourceListParams = {}): Promise<ResourceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/resources?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_resource(resource_id: string): Promise<ResourceResponse> {
  const res = await fetch(`${BASE}/api/v1/resources/${resource_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_resource(data: ResourceCreate): Promise<ResourceResponse> {
  const res = await fetch(`${BASE}/api/v1/resources`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_resource(resource_id: string, data: ResourceUpdate): Promise<ResourceResponse> {
  const res = await fetch(`${BASE}/api/v1/resources/${resource_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_resource(resource_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/resources/${resource_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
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
export async function get_migration(migration_id: string): Promise<MigrationResponse> {
  const res = await fetch(`${BASE}/api/v1/migrations/${migration_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_migration(data: MigrationCreate): Promise<MigrationResponse> {
  const res = await fetch(`${BASE}/api/v1/migrations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_migration(migration_id: string, data: MigrationUpdate): Promise<MigrationResponse> {
  const res = await fetch(`${BASE}/api/v1/migrations/${migration_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_migration(migration_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/migrations/${migration_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function execute_migration(migration_id: string): Promise<MigrationResponse> {
  const res = await fetch(`${BASE}/api/v1/migrations/${migration_id}/execute`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function rollback_migration(migration_id: string): Promise<MigrationResponse> {
  const res = await fetch(`${BASE}/api/v1/migrations/${migration_id}/rollback`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_pipelines(params: PipelineListParams = {}): Promise<PipelineListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/pipelines?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_pipeline(pipeline_id: string): Promise<PipelineResponse> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${pipeline_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_pipeline(data: PipelineCreate): Promise<PipelineResponse> {
  const res = await fetch(`${BASE}/api/v1/pipelines`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_pipeline(pipeline_id: string, data: PipelineUpdate): Promise<PipelineResponse> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${pipeline_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_pipeline(pipeline_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${pipeline_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function trigger_pipeline(pipeline_id: string): Promise<PipelineResponse> {
  const res = await fetch(`${BASE}/api/v1/pipelines/${pipeline_id}/trigger`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}