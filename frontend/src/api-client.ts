import type {
  UserRegistrationRequest,
  UserResponse,
  LoginRequest,
  AuthTokenResponse,
  RefreshTokenRequest,
  UserUpdateRequest,
  CourseListParams,
  CourseListResponse,
  CourseCreateRequest,
  CourseResponse,
  CourseUpdateRequest,
  DocumentListResponse,
  DocumentUploadRequest,
  DocumentUploadResponse,
  DocumentResponse,
  ApplicationListParams,
  ApplicationListResponse,
  ApplicationCreateRequest,
  ApplicationResponse,
  ApplicationDetailResponse,
  ApplicationUpdateRequest,
  ApplicationReviewRequest,
  UserListParams,
  UserListResponse,
  AuditLogListParams,
  AuditLogListResponse,
  DashboardStatsResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('access_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function register_user(data: UserRegistrationRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function login_user(data: LoginRequest): Promise<AuthTokenResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function refresh_token(data: RefreshTokenRequest): Promise<AuthTokenResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_current_user(): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/me`, {
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_current_user(data: UserUpdateRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/me`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_courses(params: CourseListParams = {}): Promise<CourseListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/courses?${q}`, {
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_course(data: CourseCreateRequest): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_course(course_id: string): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses/${course_id}`, {
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_course(course_id: string, data: CourseUpdateRequest): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses/${course_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_course(course_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/courses/${course_id}`, {
    method: 'DELETE',
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_user_documents(): Promise<DocumentListResponse> {
  const res = await fetch(`${BASE}/api/v1/documents`, {
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function upload_document(data: DocumentUploadRequest): Promise<DocumentUploadResponse> {
  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_document(document_id: string): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`, {
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_document(document_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`, {
    method: 'DELETE',
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_applications(params: ApplicationListParams = {}): Promise<ApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/applications?${q}`, {
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_application(data: ApplicationCreateRequest): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_application(application_id: string): Promise<ApplicationDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}`, {
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_application(application_id: string, data: ApplicationUpdateRequest): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function submit_application(application_id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}/submit`, {
    method: 'POST',
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function review_application(application_id: string, data: ApplicationReviewRequest): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/admin/users?${q}`, {
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user(user_id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/users/${user_id}`, {
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/admin/audit-logs?${q}`, {
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/dashboard/stats`, {
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}