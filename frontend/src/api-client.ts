import type { TaskListParams, TaskListResponse, TaskResponse, TaskStatusUpdateRequest, UserResponse, ProjectResponse, ChatResponse, ChatCreateRequest, ProjectCreateRequest, ExportParams } from './types';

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

export async function update_task_status(task_id: string, data: TaskStatusUpdateRequest): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/api/v1/tasks/${task_id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function export_tasks(params: ExportParams = {}): Promise<Blob> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/tasks/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

export async function get_current_user(): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/api/v1/users/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_recent_projects(limit: number = 5): Promise<ProjectResponse[]> {
  const res = await fetch(`${API_BASE}/api/v1/projects/recent?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_recent_chats(limit: number = 5): Promise<ChatResponse[]> {
  const res = await fetch(`${API_BASE}/api/v1/chats/recent?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_chat(data: ChatCreateRequest): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/api/v1/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_project(data: ProjectCreateRequest): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}