import type {
  RegisterRequest,
  RegisterResponse,
  VerifyEmailRequest,
  VerifyEmailResponse,
  ResendVerificationRequest,
  LoginRequest,
  LoginResponse,
  MessageResponse,
  SessionResponse,
  StudentProfile,
  UpdateProfileRequest,
  ProfileExistsResponse,
  ChangePasswordRequest,
  LoginHistoryResponse,
  LoginHistoryParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function register_student(data: RegisterRequest): Promise<RegisterResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    credentials: 'include'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_email(data: VerifyEmailRequest): Promise<VerifyEmailResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    credentials: 'include'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function resend_verification(data: ResendVerificationRequest): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/resend-verification`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    credentials: 'include'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login_student(data: LoginRequest): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    credentials: 'include'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function logout_student(): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/logout`, {
    method: 'POST',
    credentials: 'include'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_session(): Promise<SessionResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/session`, {
    credentials: 'include'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student_profile(): Promise<StudentProfile> {
  const res = await fetch(`${BASE}/api/v1/students/profile`, {
    credentials: 'include'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_student_profile(data: UpdateProfileRequest): Promise<StudentProfile> {
  const res = await fetch(`${BASE}/api/v1/students/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    credentials: 'include'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function check_profile_exists(email: string): Promise<ProfileExistsResponse> {
  const q = new URLSearchParams({ email });
  const res = await fetch(`${BASE}/api/v1/students/profile/exists?${q}`, {
    credentials: 'include'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function change_password(data: ChangePasswordRequest): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/students/profile/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    credentials: 'include'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_login_history(params: LoginHistoryParams = {}): Promise<LoginHistoryResponse> {
  const q = new URLSearchParams();
  if (params.page !== undefined) q.set('page', String(params.page));
  if (params.page_size !== undefined) q.set('page_size', String(params.page_size));
  const res = await fetch(`${BASE}/api/v1/students/login-history?${q}`, {
    credentials: 'include'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}