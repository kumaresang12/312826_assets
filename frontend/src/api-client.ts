import type {
  HealthResponse,
  TaskResponse,
  TaskCreateRequest,
  TaskUpdateRequest,
  TaskListParams,
  TaskListResponse,
  BulkStatusUpdateRequest,
  BulkStatusUpdateResponse,
  AuditLogListResponse,
  UserResponse,
  UserCreateRequest,
  UserUpdateRequest,
  UserListParams,
  UserListResponse,
  DashboardStatsResponse,
  RecentActivityResponse,
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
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
    body: JSON.stringify(data),
  });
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
    method: 'PATCH',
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
export async function bulk_update_task_status(data: BulkStatusUpdateRequest): Promise<BulkStatusUpdateResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/bulk/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_task_audit_log(id: string, page = 1, page_size = 20): Promise<AuditLogListResponse> {
  const q = new URLSearchParams({ page: String(page), page_size: String(page_size) });
  const res = await fetch(`${BASE}/api/v1/tasks/${id}/audit-log?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_user(data: UserCreateRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user(id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_user(id: string, data: UserUpdateRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_user(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_activity(limit = 10): Promise<RecentActivityResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/activity?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}