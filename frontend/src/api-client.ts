import type {
  RegisterRequest,
  RegisterResponse,
  VerifyResponse,
  ResendVerificationRequest,
  ResendVerificationResponse,
  StudentResponse,
  UpdateStudentRequest,
  StudentListParams,
  StudentListResponse,
  ProgramResponse,
  CreateProgramRequest,
  UpdateProgramRequest,
  ProgramListParams,
  ProgramListResponse,
  EnrollmentResponse,
  CreateEnrollmentRequest,
  UpdateEnrollmentRequest,
  EnrollmentListParams,
  EnrollmentListResponse,
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function register_student(data: RegisterRequest): Promise<RegisterResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function verify_email(token: string): Promise<VerifyResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/verify?token=${encodeURIComponent(token)}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function resend_verification(data: ResendVerificationRequest): Promise<ResendVerificationResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/resend-verification`, {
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
export async function update_student(id: string, data: UpdateStudentRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_program(id: string): Promise<ProgramResponse> {
  const res = await fetch(`${BASE}/api/v1/programs/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_program(data: CreateProgramRequest): Promise<ProgramResponse> {
  const res = await fetch(`${BASE}/api/v1/programs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_program(id: string, data: UpdateProgramRequest): Promise<ProgramResponse> {
  const res = await fetch(`${BASE}/api/v1/programs/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_program(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/programs/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_programs(params: ProgramListParams = {}): Promise<ProgramListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/programs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_enrollment(id: string): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_enrollment(data: CreateEnrollmentRequest): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_enrollment(id: string, data: UpdateEnrollmentRequest): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_enrollment(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_enrollments(params: EnrollmentListParams = {}): Promise<EnrollmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/enrollments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}