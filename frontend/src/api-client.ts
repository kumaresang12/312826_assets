import type {
  TaskResponse, TaskListResponse, TaskCreateRequest, TaskUpdateRequest, TaskStatusUpdateRequest, TaskAssignRequest,
  BulkAssignRequest, BulkStatusUpdateRequest, BulkOperationResponse,
  UserResponse, UserListResponse, UserCreateRequest, UserUpdateRequest,
  CategoryResponse, CategoryListResponse, CategoryCreateRequest, CategoryUpdateRequest,
  CommentResponse, CommentListResponse, CommentCreateRequest,
  DashboardStatsResponse, ActivityListResponse, WorkloadReportResponse, CompletionReportResponse,
  TaskListParams, UserListParams, CategoryListParams, CommentListParams
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...options, headers: { 'Content-Type': 'application/json', ...options?.headers } });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
export async function health_check(): Promise<{ status: string }> {
  return request(`${API}/health`);
}
export async function get_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else if (typeof v === 'boolean') { q.set(k, v ? 'true' : 'false'); }
    else { q.set(k, String(v)); }
  });
  return request(`${API}/tasks?${q}`);
}
export async function create_task(data: TaskCreateRequest): Promise<TaskResponse> {
  return request(`${API}/tasks`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_task(task_id: string): Promise<TaskResponse> {
  return request(`${API}/tasks/${task_id}`);
}
export async function update_task(task_id: string, data: TaskUpdateRequest): Promise<TaskResponse> {
  return request(`${API}/tasks/${task_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_task(task_id: string): Promise<void> {
  return request(`${API}/tasks/${task_id}`, { method: 'DELETE' });
}
export async function update_task_status(task_id: string, data: TaskStatusUpdateRequest): Promise<TaskResponse> {
  return request(`${API}/tasks/${task_id}/status`, { method: 'PATCH', body: JSON.stringify(data) });
}
export async function assign_task(task_id: string, data: TaskAssignRequest): Promise<TaskResponse> {
  return request(`${API}/tasks/${task_id}/assign`, { method: 'PATCH', body: JSON.stringify(data) });
}
export async function bulk_assign_tasks(data: BulkAssignRequest): Promise<BulkOperationResponse> {
  return request(`${API}/tasks/bulk-assign`, { method: 'POST', body: JSON.stringify(data) });
}
export async function bulk_update_status(data: BulkStatusUpdateRequest): Promise<BulkOperationResponse> {
  return request(`${API}/tasks/bulk-status`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (typeof v === 'boolean') { q.set(k, v ? 'true' : 'false'); }
    else { q.set(k, String(v)); }
  });
  return request(`${API}/users?${q}`);
}
export async function create_user(data: UserCreateRequest): Promise<UserResponse> {
  return request(`${API}/users`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_user(user_id: string): Promise<UserResponse> {
  return request(`${API}/users/${user_id}`);
}
export async function update_user(user_id: string, data: UserUpdateRequest): Promise<UserResponse> {
  return request(`${API}/users/${user_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_user(user_id: string): Promise<void> {
  return request(`${API}/users/${user_id}`, { method: 'DELETE' });
}
export async function get_categories(params: CategoryListParams = {}): Promise<CategoryListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`${API}/categories?${q}`);
}
export async function create_category(data: CategoryCreateRequest): Promise<CategoryResponse> {
  return request(`${API}/categories`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_category(category_id: string): Promise<CategoryResponse> {
  return request(`${API}/categories/${category_id}`);
}
export async function update_category(category_id: string, data: CategoryUpdateRequest): Promise<CategoryResponse> {
  return request(`${API}/categories/${category_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_category(category_id: string): Promise<void> {
  return request(`${API}/categories/${category_id}`, { method: 'DELETE' });
}
export async function get_comments(params: CommentListParams): Promise<CommentListResponse> {
  const q = new URLSearchParams();
  q.set('task_id', params.task_id);
  if (params.page) q.set('page', String(params.page));
  if (params.page_size) q.set('page_size', String(params.page_size));
  return request(`${API}/comments?${q}`);
}
export async function create_comment(data: CommentCreateRequest): Promise<CommentResponse> {
  return request(`${API}/comments`, { method: 'POST', body: JSON.stringify(data) });
}
export async function delete_comment(comment_id: string): Promise<void> {
  return request(`${API}/comments/${comment_id}`, { method: 'DELETE' });
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  return request(`${API}/dashboard/stats`);
}
export async function get_recent_activity(limit?: number): Promise<ActivityListResponse> {
  const q = limit ? `?limit=${limit}` : '';
  return request(`${API}/dashboard/activity${q}`);
}
export async function get_workload_report(date_from?: string, date_to?: string): Promise<WorkloadReportResponse> {
  const q = new URLSearchParams();
  if (date_from) q.set('date_from', date_from);
  if (date_to) q.set('date_to', date_to);
  return request(`${API}/reports/workload?${q}`);
}
export async function get_completion_report(date_from?: string, date_to?: string, group_by?: string): Promise<CompletionReportResponse> {
  const q = new URLSearchParams();
  if (date_from) q.set('date_from', date_from);
  if (date_to) q.set('date_to', date_to);
  if (group_by) q.set('group_by', group_by);
  return request(`${API}/reports/completion?${q}`);
}