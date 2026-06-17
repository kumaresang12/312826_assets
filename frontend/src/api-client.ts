import type { TaskResponse, TaskCreateRequest, TaskUpdateRequest, TaskListParams, TaskListResponse, ProjectResponse, ProjectCreateRequest, ProjectUpdateRequest, ProjectListParams, ProjectListResponse, TeamMemberListParams, TeamMemberListResponse, TagsResponse, TaskStatus } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  const res = await fetch(`${BASE}/api/v1/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_task(task_id: string): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_task(data: TaskCreateRequest): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_task(task_id: string, data: TaskUpdateRequest): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${task_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_task(task_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/tasks/${task_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function update_task_status(task_id: string, status: TaskStatus): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${task_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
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
export async function create_project(data: ProjectCreateRequest): Promise<ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_project(project_id: string, data: ProjectUpdateRequest): Promise<ProjectResponse> {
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
export async function list_tags(): Promise<TagsResponse> {
  const res = await fetch(`${BASE}/api/v1/tags`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}