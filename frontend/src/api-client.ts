import type { 
  AuthResponse, 
  DashboardStats, 
  RequestList, 
  RequestResponse, 
  CreateRequestRequest, 
  UpdateRequestRequest,
  CommentResponse,
  CreateCommentRequest,
  AttachmentResponse,
  CategoryResponse,
  CreateCategoryRequest,
  UpdateCategoryRequest,
  UserResponse,
  CreateUserRequest,
  UpdateUserRequest,
  SLAPolicyResponse,
  CreateSLAPolicyRequest,
  UpdateSLAPolicyRequest,
  ReportData,
  RequestListParams,
  UserListParams,
  ReportParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login_user(data: { email: string; password: string }): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_requests(params: RequestListParams = {}): Promise<RequestList> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_request(data: CreateRequestRequest): Promise<RequestResponse> {
  const res = await fetch(`${BASE}/api/v1/requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_request(id: string): Promise<RequestResponse> {
  const res = await fetch(`${BASE}/api/v1/requests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_request(id: string, data: UpdateRequestRequest): Promise<RequestResponse> {
  const res = await fetch(`${BASE}/api/v1/requests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_request(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/requests/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function bulk_update_requests(data: { request_ids: string[]; status: string; assigned_to?: string | null }): Promise<{ updated_count: number }> {
  const res = await fetch(`${BASE}/api/v1/requests/bulk-update`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_request_comments(id: string): Promise<CommentResponse[]> {
  const res = await fetch(`${BASE}/api/v1/requests/${id}/comments`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_comment(id: string, data: CreateCommentRequest): Promise<CommentResponse> {
  const res = await fetch(`${BASE}/api/v1/requests/${id}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_attachment(id: string, file: File): Promise<AttachmentResponse> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${BASE}/api/v1/requests/${id}/attachments`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_categories(): Promise<CategoryResponse[]> {
  const res = await fetch(`${BASE}/api/v1/categories`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_category(data: CreateCategoryRequest): Promise<CategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_category(id: string, data: UpdateCategoryRequest): Promise<CategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/categories/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_category(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/categories/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_users(params: UserListParams = {}): Promise<UserResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_user(data: CreateUserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(id: string, data: UpdateUserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_user(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_request_reports(params: ReportParams = {}): Promise<ReportData> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function export_reports(params: { format?: string; start_date?: string; end_date?: string } = {}): Promise<Blob> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

export async function get_sla_policies(): Promise<SLAPolicyResponse[]> {
  const res = await fetch(`${BASE}/api/v1/sla-policies`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_sla_policy(data: CreateSLAPolicyRequest): Promise<SLAPolicyResponse> {
  const res = await fetch(`${BASE}/api/v1/sla-policies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_sla_policy(id: string, data: UpdateSLAPolicyRequest): Promise<SLAPolicyResponse> {
  const res = await fetch(`${BASE}/api/v1/sla-policies/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_sla_policy(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/sla-policies/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}