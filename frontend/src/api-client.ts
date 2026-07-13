export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type {
  HealthResponse,
  CreateStudentInput,
  StudentResponse,
  VerifyEmailInput,
  MessageResponse,
  StudentsListParams,
  StudentsListResponse,
  StudentDetailResponse,
  ApproveStudentInput,
  RejectStudentInput,
  DashboardStats,
  Institution
} from './types';

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function register_student(input: CreateStudentInput): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_student_email(id: string, input: VerifyEmailInput): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${id}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function resend_verification_email(id: string): Promise<MessageResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${id}/resend-verification`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_students_for_review(params: StudentsListParams = {}): Promise<StudentsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/admin/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student_detail(id: string): Promise<StudentDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/students/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function approve_student(id: string, input: ApproveStudentInput): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/students/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_student(id: string, input: RejectStudentInput): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/students/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/admin/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_institutions(): Promise<Institution[]> {
  const res = await fetch(`${BASE}/api/v1/institutions`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}