import type {
  StudentRegistrationRequest,
  RegistrationResponse,
  EmailVerificationRequest,
  EmailVerificationResponse,
  ResendOtpRequest,
  ResendOtpResponse,
  LoginRequest,
  LoginResponse,
  StudentResponse,
  StudentUpdateRequest,
  DepartmentsListResponse,
  AuditLogListResponse,
  AuditLogListParams
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function register_student(data: StudentRegistrationRequest): Promise<RegistrationResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function verify_email(data: EmailVerificationRequest): Promise<EmailVerificationResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function resend_otp(data: ResendOtpRequest): Promise<ResendOtpResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/resend-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function login_student(data: LoginRequest): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function logout_student(): Promise<{ message: string }> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/auth/logout`, {
    method: 'POST',
    headers: token ? { 'Authorization': `Bearer ${token}` } : {}
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_student(student_id: string): Promise<StudentResponse> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, {
    headers: token ? { 'Authorization': `Bearer ${token}` } : {}
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student(student_id: string, data: StudentUpdateRequest): Promise<StudentResponse> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function upload_profile_photo(student_id: string, photo: File): Promise<{ profile_photo_url: string }> {
  const token = localStorage.getItem('access_token');
  const formData = new FormData();
  formData.append('photo', photo);
  const res = await fetch(`${BASE}/api/v1/students/${student_id}/upload-photo`, {
    method: 'POST',
    headers: token ? { 'Authorization': `Bearer ${token}` } : {},
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_departments(): Promise<DepartmentsListResponse> {
  const res = await fetch(`${BASE}/api/v1/departments`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const token = localStorage.getItem('access_token');
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`, {
    headers: token ? { 'Authorization': `Bearer ${token}` } : {}
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}