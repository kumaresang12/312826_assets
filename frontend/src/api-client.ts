import type { Project, CreateProjectRequest, UpdateProjectRequest, Component, CreateComponentRequest, UpdateComponentRequest, Task, CreateTaskRequest, UpdateTaskRequest, ProjectListParams, ComponentListParams, TaskListParams } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_projects(params: ProjectListParams = {}): Promise<Project[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_project(data: CreateProjectRequest): Promise<Project> {
  const res = await fetch(`${BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_project(id: string): Promise<Project> {
  const res = await fetch(`${BASE}/api/v1/projects/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_project(id: string, data: UpdateProjectRequest): Promise<Project> {
  const res = await fetch(`${BASE}/api/v1/projects/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_project(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/projects/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_components(params: ComponentListParams = {}): Promise<Component[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/components?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_component(data: CreateComponentRequest): Promise<Component> {
  const res = await fetch(`${BASE}/api/v1/components`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_component(id: string): Promise<Component> {
  const res = await fetch(`${BASE}/api/v1/components/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_component(id: string, data: UpdateComponentRequest): Promise<Component> {
  const res = await fetch(`${BASE}/api/v1/components/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_component(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/components/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_tasks(params: TaskListParams = {}): Promise<Task[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_task(data: CreateTaskRequest): Promise<Task> {
  const res = await fetch(`${BASE}/api/v1/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_task(id: string): Promise<Task> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_task(id: string, data: UpdateTaskRequest): Promise<Task> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_task(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}