import type {
  LoginRequest, LoginResponse, DashboardStats,
  RequestCreate, RequestUpdate, RequestResponse, RequestDetailResponse, RequestListResponse, RequestListParams,
  BulkUpdateRequest, CommentCreate, CommentUpdate, CommentResponse,
  CategoryCreate, CategoryUpdate, CategoryResponse,
  UserCreate, UserUpdate, UserResponse, UserListResponse, UserListParams,
  SlaRuleCreate, SlaRuleUpdate, SlaRuleResponse,
  SettingsResponse, SettingsUpdate
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API}/health`);
  return handleResponse(res);
}
export async function login(data: LoginRequest): Promise<LoginResponse> {
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API}/dashboard/stats`);
  return handleResponse(res);
}
export async function get_requests(params: RequestListParams = {}): Promise<RequestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  const res = await fetch(`${API}/requests?${q}`);
  return handleResponse(res);
}
export async function create_request(data: RequestCreate): Promise<RequestResponse> {
  const res = await fetch(`${API}/requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function bulk_update_requests(data: BulkUpdateRequest): Promise<{ updated_count: number }> {
  const res = await fetch(`${API}/requests/bulk`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_request(id: string): Promise<RequestDetailResponse> {
  const res = await fetch(`${API}/requests/${id}`);
  return handleResponse(res);
}
export async function update_request(id: string, data: RequestUpdate): Promise<RequestResponse> {
  const res = await fetch(`${API}/requests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_request(id: string): Promise<void> {
  const res = await fetch(`${API}/requests/${id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function get_request_comments(id: string): Promise<CommentResponse[]> {
  const res = await fetch(`${API}/requests/${id}/comments`);
  return handleResponse(res);
}
export async function create_comment(requestId: string, data: CommentCreate): Promise<CommentResponse> {
  const res = await fetch(`${API}/requests/${requestId}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function update_comment(id: string, data: CommentUpdate): Promise<CommentResponse> {
  const res = await fetch(`${API}/comments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_comment(id: string): Promise<void> {
  const res = await fetch(`${API}/comments/${id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function get_categories(): Promise<CategoryResponse[]> {
  const res = await fetch(`${API}/categories`);
  return handleResponse(res);
}
export async function create_category(data: CategoryCreate): Promise<CategoryResponse> {
  const res = await fetch(`${API}/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function update_category(id: string, data: CategoryUpdate): Promise<CategoryResponse> {
  const res = await fetch(`${API}/categories/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_category(id: string): Promise<void> {
  const res = await fetch(`${API}/categories/${id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function reorder_categories(category_ids: string[]): Promise<{ success: boolean }> {
  const res = await fetch(`${API}/categories/reorder`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ category_ids })
  });
  return handleResponse(res);
}
export async function get_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/users?${q}`);
  return handleResponse(res);
}
export async function create_user(data: UserCreate): Promise<UserResponse> {
  const res = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_user(id: string): Promise<UserResponse> {
  const res = await fetch(`${API}/users/${id}`);
  return handleResponse(res);
}
export async function update_user(id: string, data: UserUpdate): Promise<UserResponse> {
  const res = await fetch(`${API}/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_sla_rules(): Promise<SlaRuleResponse[]> {
  const res = await fetch(`${API}/sla-rules`);
  return handleResponse(res);
}
export async function create_sla_rule(data: SlaRuleCreate): Promise<SlaRuleResponse> {
  const res = await fetch(`${API}/sla-rules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function update_sla_rule(id: string, data: SlaRuleUpdate): Promise<SlaRuleResponse> {
  const res = await fetch(`${API}/sla-rules/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_sla_rule(id: string): Promise<void> {
  const res = await fetch(`${API}/sla-rules/${id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function get_settings(): Promise<SettingsResponse> {
  const res = await fetch(`${API}/settings`);
  return handleResponse(res);
}
export async function update_settings(data: SettingsUpdate): Promise<SettingsResponse> {
  const res = await fetch(`${API}/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}