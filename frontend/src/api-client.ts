import type { WorklistResponse, WorklistParams, ClientsResponse, UserResponse, TaskResponse, WorklistFlatResponse, WorklistFlatParams, ProjectsResponse } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist(params: WorklistParams = {}): Promise<WorklistResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const queryString = q.toString();
  const url = queryString ? `${BASE}/api/v1/worklist?${queryString}` : `${BASE}/api/v1/worklist`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_flat(params: WorklistFlatParams = {}): Promise<WorklistFlatResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const queryString = q.toString();
  const url = queryString ? `${BASE}/api/v1/worklist/flat?${queryString}` : `${BASE}/api/v1/worklist/flat`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_clients(search?: string): Promise<ClientsResponse> {
  const q = new URLSearchParams();
  if (search) q.set('search', search);
  const queryString = q.toString();
  const url = queryString ? `${BASE}/api/v1/clients?${queryString}` : `${BASE}/api/v1/clients`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_projects(client_id?: string, search?: string): Promise<ProjectsResponse> {
  const q = new URLSearchParams();
  if (client_id) q.set('client_id', client_id);
  if (search) q.set('search', search);
  const queryString = q.toString();
  const url = queryString ? `${BASE}/api/v1/projects?${queryString}` : `${BASE}/api/v1/projects`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_current_user(): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_task_completed(task_id: string): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${task_id}/complete`, {
    method: 'PATCH',
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}