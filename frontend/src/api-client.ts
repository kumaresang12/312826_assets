import type {
  LoginRequest, RegisterRequest, VerifyEmailRequest, ResendVerificationRequest,
  ForgotPasswordRequest, ResetPasswordRequest, RefreshTokenRequest, LogoutRequest,
  ChangePasswordRequest, AuthTokenResponse, MessageResponse, UpdateProfileRequest,
  CreateUserRequest, UpdateUserRequest, UserResponse, UserProfileResponse, UserListResponse,
  CreateRoleRequest, UpdateRoleRequest, RoleResponse, RoleListResponse,
  PermissionListResponse, SessionListResponse, HealthResponse,
  UserListParams, RoleListParams, PermissionListParams
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const getHeaders = (): HeadersInit => {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('access_token');
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
};
export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`, { headers: getHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function login(data: LoginRequest): Promise<AuthTokenResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST', headers: getHeaders(), body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function register(data: RegisterRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/register`, {
    method: 'POST', headers: getHeaders(), body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function verify_email(data: VerifyEmailRequest): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/verify-email`, {
    method: 'POST', headers: getHeaders(), body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function resend_verification(data: ResendVerificationRequest): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/resend-verification`, {
    method: 'POST', headers: getHeaders(), body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function forgot_password(data: ForgotPasswordRequest): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/forgot-password`, {
    method: 'POST', headers: getHeaders(), body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reset_password(data: ResetPasswordRequest): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/reset-password`, {
    method: 'POST', headers: getHeaders(), body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function refresh_token(data: RefreshTokenRequest): Promise<AuthTokenResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/refresh`, {
    method: 'POST', headers: getHeaders(), body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function logout(data: LogoutRequest): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/logout`, {
    method: 'POST', headers: getHeaders(), body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function change_password(data: ChangePasswordRequest): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/change-password`, {
    method: 'POST', headers: getHeaders(), body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_current_user(): Promise<UserProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/users/me`, { headers: getHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_current_user(data: UpdateProfileRequest): Promise<UserProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/users/me`, {
    method: 'PUT', headers: getHeaders(), body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/users?${q}`, { headers: getHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_user(data: CreateUserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST', headers: getHeaders(), body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user(user_id: string): Promise<UserProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`, { headers: getHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_user(user_id: string, data: UpdateUserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`, {
    method: 'PUT', headers: getHeaders(), body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_user(user_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`, {
    method: 'DELETE', headers: getHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_roles(params: RoleListParams = {}): Promise<RoleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/roles?${q}`, { headers: getHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_role(data: CreateRoleRequest): Promise<RoleResponse> {
  const res = await fetch(`${BASE}/api/v1/roles`, {
    method: 'POST', headers: getHeaders(), body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_role(role_id: string): Promise<RoleResponse> {
  const res = await fetch(`${BASE}/api/v1/roles/${role_id}`, { headers: getHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_role(role_id: string, data: UpdateRoleRequest): Promise<RoleResponse> {
  const res = await fetch(`${BASE}/api/v1/roles/${role_id}`, {
    method: 'PUT', headers: getHeaders(), body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_role(role_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/roles/${role_id}`, {
    method: 'DELETE', headers: getHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_permissions(params: PermissionListParams = {}): Promise<PermissionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/permissions?${q}`, { headers: getHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_sessions(): Promise<SessionListResponse> {
  const res = await fetch(`${BASE}/api/v1/sessions`, { headers: getHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function revoke_session(session_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/sessions/${session_id}`, {
    method: 'DELETE', headers: getHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
}