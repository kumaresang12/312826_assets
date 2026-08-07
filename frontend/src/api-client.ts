import type {
  LoginRequest, LoginResponse, UserResponse, UserCreateRequest, UserUpdateRequest,
  UserListResponse, UserListParams, CategoryResponse, CategoryCreateRequest,
  CategoryUpdateRequest, CategoryListResponse, CategoryListParams, CategoryAnalyticsResponse,
  ExpenseResponse, ExpenseCreateRequest, ExpenseUpdateRequest, ExpenseListResponse,
  ExpenseListParams, ApprovalRequest, RejectionRequest, PresignedUrlRequest, PresignedUrlResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = BASE;
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(url, { ...options, headers: { ...headers, ...options?.headers } });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
export async function get_health(): Promise<{ status: string }> {
  return request(`${API_BASE}/api/v1/health`);
}
export async function login(data: LoginRequest): Promise<LoginResponse> {
  return request(`${API_BASE}/api/v1/auth/login`, { method: 'POST', body: JSON.stringify(data) });
}
export async function logout(): Promise<void> {
  return request(`${API_BASE}/api/v1/auth/logout`, { method: 'POST' });
}
export async function get_current_user(): Promise<UserResponse> {
  return request(`${API_BASE}/api/v1/auth/me`);
}
export async function get_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`${API_BASE}/api/v1/users?${q}`);
}
export async function create_user(data: UserCreateRequest): Promise<UserResponse> {
  return request(`${API_BASE}/api/v1/users`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_user(user_id: string): Promise<UserResponse> {
  return request(`${API_BASE}/api/v1/users/${user_id}`);
}
export async function update_user(user_id: string, data: UserUpdateRequest): Promise<UserResponse> {
  return request(`${API_BASE}/api/v1/users/${user_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function get_categories(params: CategoryListParams = {}): Promise<CategoryListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`${API_BASE}/api/v1/categories?${q}`);
}
export async function create_category(data: CategoryCreateRequest): Promise<CategoryResponse> {
  return request(`${API_BASE}/api/v1/categories`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_category(category_id: string): Promise<CategoryResponse> {
  return request(`${API_BASE}/api/v1/categories/${category_id}`);
}
export async function update_category(category_id: string, data: CategoryUpdateRequest): Promise<CategoryResponse> {
  return request(`${API_BASE}/api/v1/categories/${category_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function get_category_analytics(category_id: string): Promise<CategoryAnalyticsResponse> {
  return request(`${API_BASE}/api/v1/categories/${category_id}/analytics`);
}
export async function get_expenses(params: ExpenseListParams = {}): Promise<ExpenseListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`${API_BASE}/api/v1/expenses?${q}`);
}
export async function create_expense(data: ExpenseCreateRequest): Promise<ExpenseResponse> {
  return request(`${API_BASE}/api/v1/expenses`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_expense(expense_id: string): Promise<ExpenseResponse> {
  return request(`${API_BASE}/api/v1/expenses/${expense_id}`);
}
export async function update_expense(expense_id: string, data: ExpenseUpdateRequest): Promise<ExpenseResponse> {
  return request(`${API_BASE}/api/v1/expenses/${expense_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_expense(expense_id: string): Promise<void> {
  return request(`${API_BASE}/api/v1/expenses/${expense_id}`, { method: 'DELETE' });
}
export async function submit_expense(expense_id: string): Promise<ExpenseResponse> {
  return request(`${API_BASE}/api/v1/expenses/${expense_id}/submit`, { method: 'POST' });
}
export async function approve_expense(expense_id: string, data?: ApprovalRequest): Promise<ExpenseResponse> {
  return request(`${API_BASE}/api/v1/expenses/${expense_id}/approve`, { method: 'POST', body: JSON.stringify(data || {}) });
}
export async function reject_expense(expense_id: string, data: RejectionRequest): Promise<ExpenseResponse> {
  return request(`${API_BASE}/api/v1/expenses/${expense_id}/reject`, { method: 'POST', body: JSON.stringify(data) });
}
export async function mark_expense_paid(expense_id: string): Promise<ExpenseResponse> {
  return request(`${API_BASE}/api/v1/expenses/${expense_id}/mark-paid`, { method: 'POST' });
}
export async function export_expenses(params: { status?: string; date_from?: string; date_to?: string } = {}): Promise<Blob> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}/api/v1/expenses/export?${q}`, { headers });
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}
export async function get_presigned_upload_url(data: PresignedUrlRequest): Promise<PresignedUrlResponse> {
  return request(`${API_BASE}/api/v1/uploads/presigned-url`, { method: 'POST', body: JSON.stringify(data) });
}