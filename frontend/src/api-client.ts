import type {
  UserRegisterRequest,
  UserResponse,
  VerifyEmailRequest,
  VerifyEmailResponse,
  ResendVerificationRequest,
  MessageResponse,
  LoginRequest,
  LoginResponse,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  UserProfileResponse,
  UpdateProfileRequest,
  OnboardingChecklistResponse,
  OnboardingTaskResponse,
  NotificationListResponse,
  NotificationListParams,
  NotificationResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('access_token');
  return token ? { 'Authorization': `Bearer ${token}` } : {};
}
export async function get_health(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function register_user(data: UserRegisterRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function verify_email(data: VerifyEmailRequest): Promise<VerifyEmailResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function resend_verification(data: ResendVerificationRequest): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/resend-verification`, {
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
export async function logout_user(): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/logout`, {
    method: 'POST',
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function forgot_password(data: ForgotPasswordRequest): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reset_password(data: ResetPasswordRequest): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_current_profile(): Promise<UserProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/profile/me`, {
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_current_profile(data: UpdateProfileRequest): Promise<UserProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/profile/me`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_onboarding_checklist(): Promise<OnboardingChecklistResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding/checklist`, {
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function complete_onboarding_task(task_id: string): Promise<OnboardingTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding/tasks/${task_id}/complete`, {
    method: 'POST',
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/notifications?${q}`, {
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_notification_read(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${BASE}/api/v1/notifications/${notification_id}/read`, {
    method: 'POST',
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_all_notifications_read(): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/notifications/read-all`, {
    method: 'POST',
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}