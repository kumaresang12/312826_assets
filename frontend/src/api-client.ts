import type { 
  HealthResponse, 
  RegisterStudentRequest, 
  StudentResponse, 
  LoginStudentRequest, 
  LoginResponse,
  VerifyEmailRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  StudentUpdateRequest,
  ChangePasswordRequest,
  OnboardingStepsResponse,
  CompleteOnboardingStepRequest,
  OnboardingStepResponse,
  AuditLogsResponse,
  AuditLogListParams,
  ProfilePictureResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function register_student(data: RegisterStudentRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login_student(data: LoginStudentRequest): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_email(data: VerifyEmailRequest): Promise<{ message: string }> {
  const res = await fetch(`${BASE}/api/v1/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function forgot_password(data: ForgotPasswordRequest): Promise<{ message: string }> {
  const res = await fetch(`${BASE}/api/v1/auth/password/forgot`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reset_password(data: ResetPasswordRequest): Promise<{ message: string }> {
  const res = await fetch(`${BASE}/api/v1/auth/password/reset`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student(id: string): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_student(id: string, data: StudentUpdateRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_profile_picture(id: string, file: File): Promise<ProfilePictureResponse> {
  const formData = new FormData();
  formData.append('file', file);
  
  const res = await fetch(`${BASE}/api/v1/students/${id}/profile-picture`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function change_password(id: string, data: ChangePasswordRequest): Promise<{ message: string }> {
  const res = await fetch(`${BASE}/api/v1/students/${id}/password`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_onboarding_steps(student_id: string): Promise<OnboardingStepsResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding/steps?student_id=${student_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function complete_onboarding_step(step_id: string, data: CompleteOnboardingStepRequest): Promise<OnboardingStepResponse> {
  const res = await fetch(`${BASE}/api/v1/onboarding/steps/${step_id}/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogsResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}