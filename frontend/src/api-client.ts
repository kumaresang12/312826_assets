import type {
  RegisterRequest,
  LoginRequest,
  RefreshTokenRequest,
  UserResponse,
  AuthTokenResponse,
  StudentProfileRequest,
  StudentProfileResponse,
  ProfileStatusResponse,
  ProfileListResponse,
  ProfileListParams,
  RejectProfileRequest,
  AuditLogListResponse,
  AuditLogListParams,
  DashboardStatsResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const getHeaders = (): HeadersInit => {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('accessToken');
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
};
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function register_user(data: RegisterRequest): Promise<UserResponse> {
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
export async function logout_user(): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/auth/logout`, {
    method: 'POST',
    headers: getHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
}
export async function refresh_token(data: RefreshTokenRequest): Promise<AuthTokenResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/refresh-token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_own_profile(): Promise<StudentProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/profiles`, { headers: getHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_or_update_profile(data: StudentProfileRequest): Promise<StudentProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/profiles`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function submit_profile(): Promise<StudentProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/profiles/submit`, {
    method: 'POST',
    headers: getHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_profile_status(): Promise<ProfileStatusResponse> {
  const res = await fetch(`${BASE}/api/v1/profiles/status`, { headers: getHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_profiles_for_review(params: ProfileListParams = {}): Promise<ProfileListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/admin/profiles?${q}`, { headers: getHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_profile_for_review(id: string): Promise<StudentProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/profiles/${id}`, { headers: getHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function approve_profile(id: string): Promise<StudentProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/profiles/${id}/approve`, {
    method: 'POST',
    headers: getHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_profile(id: string, data: RejectProfileRequest): Promise<StudentProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/profiles/${id}/reject`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data)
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
  const res = await fetch(`${BASE}/api/v1/admin/audit-logs?${q}`, { headers: getHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/dashboard/stats`, { headers: getHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}