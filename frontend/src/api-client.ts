import type {
  MigrationTaskResponse,
  MigrationTaskCreate,
  MigrationTaskUpdate,
  MigrationTaskListParams,
  MigrationTaskListResponse,
  InfrastructureComponentResponse,
  InfrastructureComponentCreate,
  InfrastructureComponentUpdate,
  InfrastructureComponentListParams,
  InfrastructureComponentListResponse,
  ValidationCheckResponse,
  ValidationCheckCreate,
  ValidationCheckUpdate,
  ValidationCheckListParams,
  ValidationCheckListResponse,
  DashboardSummary
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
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
export async function get_migration_task(task_id: string): Promise<MigrationTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/migration-tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_migration_task(data: MigrationTaskCreate): Promise<MigrationTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/migration-tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_migration_task(task_id: string, data: MigrationTaskUpdate): Promise<MigrationTaskResponse> {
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
export async function list_infrastructure_components(params: InfrastructureComponentListParams = {}): Promise<InfrastructureComponentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/infrastructure-components?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_infrastructure_component(component_id: string): Promise<InfrastructureComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/infrastructure-components/${component_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_infrastructure_component(data: InfrastructureComponentCreate): Promise<InfrastructureComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/infrastructure-components`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_infrastructure_component(component_id: string, data: InfrastructureComponentUpdate): Promise<InfrastructureComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/infrastructure-components/${component_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_infrastructure_component(component_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/infrastructure-components/${component_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_validation_checks(params: ValidationCheckListParams = {}): Promise<ValidationCheckListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/validation-checks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_validation_check(check_id: string): Promise<ValidationCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-checks/${check_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_validation_check(data: ValidationCheckCreate): Promise<ValidationCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-checks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_validation_check(check_id: string, data: ValidationCheckUpdate): Promise<ValidationCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-checks/${check_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_validation_check(check_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/validation-checks/${check_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function execute_validation_check(check_id: string): Promise<ValidationCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-checks/${check_id}/execute`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}