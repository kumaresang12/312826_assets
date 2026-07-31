import type {
  Component, ComponentCreate, ComponentUpdate, ComponentListParams, ComponentListResponse,
  TeamMember, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, TeamMemberListResponse,
  MigrationTask, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams, MigrationTaskListResponse,
  DashboardStats
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_components(params: ComponentListParams = {}): Promise<ComponentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/components?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_component(id: string): Promise<Component> {
  const res = await fetch(`${BASE}/api/v1/components/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_component(data: ComponentCreate): Promise<Component> {
  const res = await fetch(`${BASE}/api/v1/components`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_component(id: string, data: ComponentUpdate): Promise<Component> {
  const res = await fetch(`${BASE}/api/v1/components/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_component(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/components/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_team_members(params: TeamMemberListParams = {}): Promise<TeamMemberListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/team-members?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_team_member(id: string): Promise<TeamMember> {
  const res = await fetch(`${BASE}/api/v1/team-members/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_team_member(data: TeamMemberCreate): Promise<TeamMember> {
  const res = await fetch(`${BASE}/api/v1/team-members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_team_member(id: string, data: TeamMemberUpdate): Promise<TeamMember> {
  const res = await fetch(`${BASE}/api/v1/team-members/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_team_member(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/team-members/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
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

export async function get_migration_task(id: string): Promise<MigrationTask> {
  const res = await fetch(`${BASE}/api/v1/migration-tasks/${id}`);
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

export async function update_migration_task(id: string, data: MigrationTaskUpdate): Promise<MigrationTask> {
  const res = await fetch(`${BASE}/api/v1/migration-tasks/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_migration_task(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/migration-tasks/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}