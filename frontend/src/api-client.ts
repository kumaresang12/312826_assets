import type { 
  RegistrationResponse, 
  VerificationResponse, 
  AuthResponse, 
  ProfileResponse, 
  ProfileUpdateRequest,
  UploadUrlResponse,
  CompletionResponse,
  StudentsListResponse,
  StudentDetailResponse,
  StudentListParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function initiate_registration(data: { email: string }): Promise<RegistrationResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_email(data: { email: string; code: string }): Promise<VerificationResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function resend_verification(data: { email: string }): Promise<{ message: string }> {
  const res = await fetch(`${BASE}/api/v1/auth/resend-verification`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function set_password(data: { email: string; password: string }): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/set-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login(data: { email: string; password: string }): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function logout(): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/auth/logout`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function refresh_token(): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/refresh`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_profile(): Promise<ProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/profile`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_profile(data: ProfileUpdateRequest): Promise<ProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_photo_upload_url(data: { filename: string; content_type: string }): Promise<UploadUrlResponse> {
  const res = await fetch(`${BASE}/api/v1/profile/photo/upload-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function confirm_photo_upload(data: { upload_id: string }): Promise<ProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/profile/photo/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_profile_completion(): Promise<CompletionResponse> {
  const res = await fetch(`${BASE}/api/v1/profile/completion`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_preferences(data: { timezone?: string; language?: string }): Promise<ProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/profile/preferences`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_students(params: StudentListParams = {}): Promise<StudentsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student(id: string): Promise<StudentDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_student_status(id: string, data: { status: string; reason?: string }): Promise<StudentDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}