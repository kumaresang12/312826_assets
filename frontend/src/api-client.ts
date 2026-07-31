import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, ModuleListResponse, ModuleStats, TaskResponse, TaskCreate, TaskUpdate, TaskListParams, TaskListResponse, TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, TeamMemberListResponse, DashboardSummary } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_modules(params: ModuleListParams = {}): Promise<ModuleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/modules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_module(module_id: string): Promise<ModuleResponse> {
  const res = await fetch(`${API_BASE}/modules/${module_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_module(data: ModuleCreate): Promise<ModuleResponse> {
  const res = await fetch(`${API_BASE}/modules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_module(module_id: string, data: ModuleUpdate): Promise<ModuleResponse> {
  const res = await fetch(`${API_BASE}/modules/${module_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_module(module_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/modules/${module_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_module_stats(): Promise<ModuleStats> {
  const res = await fetch(`${API_BASE}/modules/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_task(task_id: string): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_task(data: TaskCreate): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_task(task_id: string, data: TaskUpdate): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_task(task_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_team_members(params: TeamMemberListParams = {}): Promise<TeamMemberListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/team-members?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_team_member(member_id: string): Promise<TeamMemberResponse> {
  const res = await fetch(`${API_BASE}/team-members/${member_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_team_member(data: TeamMemberCreate): Promise<TeamMemberResponse> {
  const res = await fetch(`${API_BASE}/team-members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_team_member(member_id: string, data: TeamMemberUpdate): Promise<TeamMemberResponse> {
  const res = await fetch(`${API_BASE}/team-members/${member_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_team_member(member_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/team-members/${member_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${API_BASE}/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}