import type { StudentResponse, StudentCreateRequest, StudentUpdateRequest, StudentListParams, StudentListResponse, ExamResponse, ExamCreateRequest, ExamUpdateRequest, ExamListParams, ExamListResponse, RegistrationResponse, RegistrationCreateRequest, RegistrationUpdateRequest, RegistrationListParams, RegistrationListResponse, ResultResponse, ResultCreateRequest, ResultUpdateRequest, ResultListParams, ResultListResponse, DashboardStatsResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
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
export async function create_student(data: StudentCreateRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_student(student_id: string): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student(student_id: string, data: StudentUpdateRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_student(student_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_exams(params: ExamListParams = {}): Promise<ExamListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/exams?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_exam(data: ExamCreateRequest): Promise<ExamResponse> {
  const res = await fetch(`${BASE}/api/v1/exams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_exam(exam_id: string): Promise<ExamResponse> {
  const res = await fetch(`${BASE}/api/v1/exams/${exam_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_exam(exam_id: string, data: ExamUpdateRequest): Promise<ExamResponse> {
  const res = await fetch(`${BASE}/api/v1/exams/${exam_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_exam(exam_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/exams/${exam_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_registrations(params: RegistrationListParams = {}): Promise<RegistrationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/registrations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_registration(data: RegistrationCreateRequest): Promise<RegistrationResponse> {
  const res = await fetch(`${BASE}/api/v1/registrations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_registration(registration_id: string): Promise<RegistrationResponse> {
  const res = await fetch(`${BASE}/api/v1/registrations/${registration_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_registration(registration_id: string, data: RegistrationUpdateRequest): Promise<RegistrationResponse> {
  const res = await fetch(`${BASE}/api/v1/registrations/${registration_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_registration(registration_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/registrations/${registration_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_results(params: ResultListParams = {}): Promise<ResultListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/results?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_result(data: ResultCreateRequest): Promise<ResultResponse> {
  const res = await fetch(`${BASE}/api/v1/results`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_result(result_id: string): Promise<ResultResponse> {
  const res = await fetch(`${BASE}/api/v1/results/${result_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_result(result_id: string, data: ResultUpdateRequest): Promise<ResultResponse> {
  const res = await fetch(`${BASE}/api/v1/results/${result_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_result(result_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/results/${result_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}