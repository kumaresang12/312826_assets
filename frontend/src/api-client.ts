import type {
  TaskResponse,
  TaskListResponse,
  TaskListParams,
  TaskStatusUpdateRequest,
  ClientResponse,
  ClientListResponse,
  ClientCreateRequest,
  ClientUpdateRequest,
  ProjectResponse,
  ProjectDetailResponse,
  ProjectListResponse,
  ProjectListParams,
  ProjectCreateRequest,
  ProjectUpdateRequest,
  StepResponse,
  StepListResponse,
  StepCreateRequest,
  StepUpdateRequest,
  FilterOptionsResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = BASE;
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_task(task_id: string): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/api/v1/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_task_status(task_id: string, body: TaskStatusUpdateRequest): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/api/v1/tasks/${task_id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_clients(search?: string): Promise<ClientListResponse> {
  const q = new URLSearchParams();
  if (search) q.set('search', search);
  const res = await fetch(`${API_BASE}/api/v1/clients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_client(client_id: string): Promise<ClientResponse> {
  const res = await fetch(`${API_BASE}/api/v1/clients/${client_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_client(body: ClientCreateRequest): Promise<ClientResponse> {
  const res = await fetch(`${API_BASE}/api/v1/clients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_client(client_id: string, body: ClientUpdateRequest): Promise<ClientResponse> {
  const res = await fetch(`${API_BASE}/api/v1/clients/${client_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_client(client_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/clients/${client_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_project(project_id: string): Promise<ProjectDetailResponse> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_project(body: ProjectCreateRequest): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_project(project_id: string, body: ProjectUpdateRequest): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_project_steps(project_id: string): Promise<StepListResponse> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}/steps`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_step(project_id: string, body: StepCreateRequest): Promise<StepResponse> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}/steps`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_step(step_id: string, body: StepUpdateRequest): Promise<StepResponse> {
  const res = await fetch(`${API_BASE}/api/v1/steps/${step_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_step(step_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/steps/${step_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_filter_options(): Promise<FilterOptionsResponse> {
  const res = await fetch(`${API_BASE}/api/v1/filter-options`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}