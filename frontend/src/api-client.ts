import type {
  OnboardingResponse, OnboardingCreate, OnboardingUpdate, OnboardingListParams, OnboardingListResponse,
  TaskResponse, TaskCreate, TaskUpdate, TaskListParams, TaskListResponse,
  ExceptionResponse, ExceptionCreate, ExceptionUpdate, ExceptionListParams, ExceptionListResponse,
  DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_onboardings(params: OnboardingListParams = {}): Promise<OnboardingListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/onboardings?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_onboarding(id: string): Promise<OnboardingResponse> {
  const res = await fetch(`${API_BASE}/onboardings/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_onboarding(data: OnboardingCreate): Promise<OnboardingResponse> {
  const res = await fetch(`${API_BASE}/onboardings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_onboarding(id: string, data: OnboardingUpdate): Promise<OnboardingResponse> {
  const res = await fetch(`${API_BASE}/onboardings/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_onboarding(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/onboardings/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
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
export async function get_task(id: string): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_task(data: TaskCreate): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_task(id: string, data: TaskUpdate): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_task(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tasks/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function complete_task(id: string, data?: { completion_notes?: string }): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${id}/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data || {})
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_exceptions(params: ExceptionListParams = {}): Promise<ExceptionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/exceptions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_exception(id: string): Promise<ExceptionResponse> {
  const res = await fetch(`${API_BASE}/exceptions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_exception(data: ExceptionCreate): Promise<ExceptionResponse> {
  const res = await fetch(`${API_BASE}/exceptions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_exception(id: string, data: ExceptionUpdate): Promise<ExceptionResponse> {
  const res = await fetch(`${API_BASE}/exceptions/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_exception(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/exceptions/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function resolve_exception(id: string, data: { resolution_notes: string }): Promise<ExceptionResponse> {
  const res = await fetch(`${API_BASE}/exceptions/${id}/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function escalate_exception(id: string, data: { escalation_reason: string; escalate_to?: string }): Promise<ExceptionResponse> {
  const res = await fetch(`${API_BASE}/exceptions/${id}/escalate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}