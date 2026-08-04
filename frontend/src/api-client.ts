import type { TodoResponse, TodoCreateRequest, TodoUpdateRequest, CategoryResponse, CategoryCreateRequest, CategoryUpdateRequest, StatsResponse, TodoListParams } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_todos(params: TodoListParams = {}): Promise<TodoResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/todos?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_todo(data: TodoCreateRequest): Promise<TodoResponse> {
  const res = await fetch(`${BASE}/api/v1/todos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_todo(id: string): Promise<TodoResponse> {
  const res = await fetch(`${BASE}/api/v1/todos/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_todo(id: string, data: TodoUpdateRequest): Promise<TodoResponse> {
  const res = await fetch(`${BASE}/api/v1/todos/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_todo(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/todos/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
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
  const res = await fetch(`${BASE}/api/v1/categories/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_stats(): Promise<StatsResponse> {
  const res = await fetch(`${BASE}/api/v1/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}