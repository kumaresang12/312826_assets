import type { UserCreateRequest, UserUpdateRequest, UserResponse, TaskCreateRequest, TaskUpdateRequest, TaskResponse, TaskListResponse, TaskStatsResponse, TaskListParams, CategoryCreateRequest, CategoryUpdateRequest, CategoryResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_user(data: UserCreateRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_current_user(): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_current_user(data: UserUpdateRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/me`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_task(data: TaskCreateRequest): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_task_stats(): Promise<TaskStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_task(id: string): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_task(id: string, data: TaskUpdateRequest): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_task(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function toggle_task_completion(id: string, completed: boolean): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}/complete`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ completed })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_categories(): Promise<CategoryResponse[]> {
  const res = await fetch(`${BASE}/api/v1/categories`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_category(data: CategoryCreateRequest): Promise<CategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_category(id: string): Promise<CategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/categories/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_category(id: string, data: CategoryUpdateRequest): Promise<CategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/categories/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_category(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/categories/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}