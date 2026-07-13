import type { 
  ErrorResponse, 
  UserResponse, 
  UpdateUserRequest, 
  StudentProfileResponse, 
  CreateStudentProfileRequest, 
  UpdateStudentProfileRequest,
  OnboardingProgressResponse,
  UpdateOnboardingProgressRequest,
  UserPreferencesResponse,
  UpdateUserPreferencesRequest,
  RegisterRequest,
  VerifyEmailRequest,
  LoginRequest,
  LoginResponse,
  HealthResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function register_user(data: RegisterRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_email(data: VerifyEmailRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login_user(data: LoginRequest): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`);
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

export async function create_student_profile(data: CreateStudentProfileRequest): Promise<StudentProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/student-profiles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student_profile(id: string): Promise<StudentProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/student-profiles/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_student_profile(id: string, data: UpdateStudentProfileRequest): Promise<StudentProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/student-profiles/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_onboarding_progress(user_id: string): Promise<OnboardingProgressResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding-progress/${user_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_onboarding_progress(user_id: string, data: UpdateOnboardingProgressRequest): Promise<OnboardingProgressResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding-progress/${user_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user_preferences(user_id: string): Promise<UserPreferencesResponse> {
  const res = await fetch(`${BASE}/api/v1/user-preferences/${user_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user_preferences(user_id: string, data: UpdateUserPreferencesRequest): Promise<UserPreferencesResponse> {
  const res = await fetch(`${BASE}/api/v1/user-preferences/${user_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}