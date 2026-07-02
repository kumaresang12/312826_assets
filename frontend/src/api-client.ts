import type { Component, ComponentRequest, ComponentListParams, ComponentListResponse, Test, TestRequest, TestListParams, TestListResponse, Execution, ExecutionListParams, ExecutionListResponse } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_components(params: ComponentListParams = {}): Promise<ComponentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/components?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_component(data: ComponentRequest): Promise<Component> {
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

export async function update_component(id: string, data: ComponentRequest): Promise<Component> {
  const res = await fetch(`${BASE}/api/v1/components/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_component(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/components/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_tests(params: TestListParams = {}): Promise<TestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/tests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_test(data: TestRequest): Promise<Test> {
  const res = await fetch(`${BASE}/api/v1/tests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_test(id: string): Promise<Test> {
  const res = await fetch(`${BASE}/api/v1/tests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_test(id: string, data: TestRequest): Promise<Test> {
  const res = await fetch(`${BASE}/api/v1/tests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_test(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/tests/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function run_test(id: string): Promise<Test> {
  const res = await fetch(`${BASE}/api/v1/tests/${id}/run`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_executions(params: ExecutionListParams = {}): Promise<ExecutionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/executions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_execution(id: string): Promise<Execution> {
  const res = await fetch(`${BASE}/api/v1/executions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}