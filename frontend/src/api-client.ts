import type { 
  UserRegistrationRequest, 
  LoginRequest, 
  EmailVerificationRequest, 
  ResendVerificationRequest, 
  PasswordResetRequest, 
  PasswordResetConfirmRequest, 
  UserUpdateRequest, 
  PhoneOTPRequest, 
  PhoneOTPVerificationRequest,
  UserResponse,
  LoginResponse,
  VerificationResponse,
  MessageResponse,
  OTPResponse,
  ProgramResponse,
  ProgressResponse,
  DashboardStatsResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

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

export async function login_user(data: LoginRequest): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_email(data: EmailVerificationRequest): Promise<VerificationResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function resend_email_verification(data: ResendVerificationRequest): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/resend-verification`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function request_password_reset(data: PasswordResetRequest): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function confirm_password_reset(data: PasswordResetConfirmRequest): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/reset-password/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(id: string, data: UserUpdateRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function send_phone_otp(data: PhoneOTPRequest): Promise<OTPResponse> {
  const res = await fetch(`${BASE}/api/v1/phone/send-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_phone_otp(data: PhoneOTPVerificationRequest): Promise<VerificationResponse> {
  const res = await fetch(`${BASE}/api/v1/phone/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_programs(category?: string, search?: string): Promise<ProgramResponse[]> {
  const q = new URLSearchParams();
  if (category) q.set('category', category);
  if (search) q.set('search', search);
  const res = await fetch(`${BASE}/api/v1/programs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user_progress(id: string): Promise<ProgressResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}/progress`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}