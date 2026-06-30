import type {
  RegisterRequest, UserResponse, VerifyEmailRequest, VerificationResponse,
  ResendOtpRequest, MessageResponse, LoginRequest, LoginResponse, LogoutRequest,
  CreateProfileRequest, ProfileResponse, ProfileListParams, ProfileListResponse,
  UpdateProfileRequest, CompleteProfileRequest, EducationBackgroundResponse,
  UpdateEducationRequest, NotificationPreferencesResponse, UpdatePreferencesRequest,
  DashboardStatsResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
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
export async function verify_email(data: VerifyEmailRequest): Promise<VerificationResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function resend_otp(data: ResendOtpRequest): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/resend-otp`, {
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
export async function logout_user(data: LogoutRequest): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/logout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_profile(data: CreateProfileRequest): Promise<ProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/profiles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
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
export async function get_profile(profile_id: string): Promise<ProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/profiles/${profile_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_profile(profile_id: string, data: UpdateProfileRequest): Promise<ProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/profiles/${profile_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_profile(profile_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/profiles/${profile_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function complete_profile(profile_id: string, data: CompleteProfileRequest): Promise<ProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/profiles/${profile_id}/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_education_background(profile_id: string): Promise<EducationBackgroundResponse> {
  const res = await fetch(`${BASE}/api/v1/profiles/${profile_id}/education`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_education_background(profile_id: string, data: UpdateEducationRequest): Promise<EducationBackgroundResponse> {
  const res = await fetch(`${BASE}/api/v1/profiles/${profile_id}/education`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_notification_preferences(profile_id: string): Promise<NotificationPreferencesResponse> {
  const res = await fetch(`${BASE}/api/v1/profiles/${profile_id}/preferences`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_notification_preferences(profile_id: string, data: UpdatePreferencesRequest): Promise<NotificationPreferencesResponse> {
  const res = await fetch(`${BASE}/api/v1/profiles/${profile_id}/preferences`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user(user_id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}