import type {
  LoginRequest, LoginResponse, User, UserCreate, UserUpdate, UserListResponse, UserListParams,
  DashboardMetrics, RequestSummary, Request, RequestCreate, RequestUpdate, RequestListResponse, RequestListParams,
  BulkUpdateRequest, RequestDetail, Comment, CommentCreate, ActivityLog, CategoryItem, CategoryCreate, CategoryUpdate,
  ReportsSummary, AgentPerformance, Settings, SettingsUpdate
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function login(data: LoginRequest): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function logout(): Promise<{ message: string }> {
  const res = await fetch(`${BASE}/api/v1/auth/logout`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user(user_id: string): Promise<User> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_user(data: UserCreate): Promise<User> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_user(user_id: string, data: UserUpdate): Promise<User> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_user(user_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_metrics(params: { user_id?: string; role?: string } = {}): Promise<DashboardMetrics> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/dashboard/metrics?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_requests(params: { user_id?: string; limit?: number } = {}): Promise<{ items: RequestSummary[] }> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/dashboard/recent-requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_requests(params: RequestListParams = {}): Promise<RequestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  const res = await fetch(`${BASE}/api/v1/requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_request(request_id: string): Promise<RequestDetail> {
  const res = await fetch(`${BASE}/api/v1/requests/${request_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_request(data: RequestCreate): Promise<Request> {
  const res = await fetch(`${BASE}/api/v1/requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_request(request_id: string, data: RequestUpdate): Promise<Request> {
  const res = await fetch(`${BASE}/api/v1/requests/${request_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_request(request_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/requests/${request_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function bulk_update_requests(data: BulkUpdateRequest): Promise<{ updated_count: number; message: string }> {
  const res = await fetch(`${BASE}/api/v1/requests/bulk`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function export_requests(params: { status?: string; priority?: string; category?: string; date_from?: string; date_to?: string } = {}): Promise<Blob> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/requests/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}
export async function get_request_comments(request_id: string, type?: string): Promise<{ items: Comment[] }> {
  const q = new URLSearchParams();
  if (type) q.set('type', type);
  const res = await fetch(`${BASE}/api/v1/requests/${request_id}/comments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_comment(request_id: string, data: CommentCreate): Promise<Comment> {
  const res = await fetch(`${BASE}/api/v1/requests/${request_id}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_request_activity(request_id: string): Promise<{ items: ActivityLog[] }> {
  const res = await fetch(`${BASE}/api/v1/requests/${request_id}/activity`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_categories(): Promise<{ items: CategoryItem[] }> {
  const res = await fetch(`${BASE}/api/v1/categories`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_category(data: CategoryCreate): Promise<CategoryItem> {
  const res = await fetch(`${BASE}/api/v1/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_category(category_id: string, data: CategoryUpdate): Promise<CategoryItem> {
  const res = await fetch(`${BASE}/api/v1/categories/${category_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_category(category_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/categories/${category_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_reports_summary(params: { date_range?: string; date_from?: string; date_to?: string; agent_id?: string } = {}): Promise<ReportsSummary> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_agent_performance(params: { date_range?: string; date_from?: string; date_to?: string } = {}): Promise<{ items: AgentPerformance[] }> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/agent-performance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function export_reports(params: { date_range?: string; date_from?: string; date_to?: string } = {}): Promise<Blob> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}
export async function get_settings(): Promise<Settings> {
  const res = await fetch(`${BASE}/api/v1/settings`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_settings(data: SettingsUpdate): Promise<Settings> {
  const res = await fetch(`${BASE}/api/v1/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}