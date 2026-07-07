import type { UserListParams, UserListResponse, UserCreateRequest, UserResponse, UserUpdateRequest, ProfileListParams, ProfileListResponse, ProfileResponse, ProfileCreateRequest, ProfileUpdateRequest, CourseListParams, CourseListResponse, CourseCreateRequest, CourseResponse, CourseUpdateRequest, EnrollmentRequestListParams, EnrollmentRequestListResponse, EnrollmentRequestCreateRequest, EnrollmentRequestResponse, EnrollmentListParams, EnrollmentListResponse, EnrollmentResponse, AuditLogListParams, AuditLogListResponse } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login_user(params: { login_type: string; email?: string; password?: string; sso_code?: string; sso_state?: string }): Promise<{ access_token: string; refresh_token: string; user: UserResponse; requires_profile_setup: boolean }> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function refresh_token(params: { refresh_token: string }): Promise<{ access_token: string }> {
  const res = await fetch(`${BASE}/api/v1/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function logout_user(): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/auth/logout`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(await res.text());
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

export async function create_user(user: UserCreateRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(user),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(id: string, user: UserUpdateRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(user),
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

export async function bulk_create_users(csvFile: File): Promise<{ created_count: number; errors: Array<{ row: number; message: string }> }> {
  const formData = new FormData();
  formData.append('csv_file', csvFile);
  const res = await fetch(`${BASE}/api/v1/users/bulk`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_profiles(params: ProfileListParams = {}): Promise<ProfileListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/profiles?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_profile(id: string): Promise<ProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/profiles/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_profile(id: string, profile: ProfileUpdateRequest): Promise<ProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/profiles/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_my_profile(): Promise<ProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/profiles/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_my_profile(profile: ProfileCreateRequest): Promise<ProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/profiles/me`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_my_profile(profile: ProfileUpdateRequest): Promise<ProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/profiles/me`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_courses(params: CourseListParams = {}): Promise<CourseListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/courses?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_course(course: CourseCreateRequest): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(course),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_course(id: string): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_course(id: string, course: CourseUpdateRequest): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(course),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_course(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/courses/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_enrollment_requests(params: EnrollmentRequestListParams = {}): Promise<EnrollmentRequestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/enrollment-requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_enrollment_request(request: EnrollmentRequestCreateRequest): Promise<EnrollmentRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollment-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_enrollment_request(id: string): Promise<EnrollmentRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollment-requests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_enrollment_request_status(id: string, params: { status: string; admin_notes?: string }): Promise<EnrollmentRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollment-requests/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_enrollments(params: EnrollmentListParams = {}): Promise<EnrollmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/enrollments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_enrollment(id: string): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_enrollment(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}