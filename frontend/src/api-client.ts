import type {
  StudentRegistrationRequest, StudentResponse, StudentUpdateRequest, StudentListResponse, StudentListParams,
  LoginRequest, LoginResponse,
  ExamCreateRequest, ExamResponse, ExamUpdateRequest, ExamListResponse, ExamListParams,
  RegistrationCreateRequest, RegistrationResponse, RegistrationUpdateRequest, RegistrationListResponse, RegistrationListParams,
  ResultCreateRequest, ResultResponse, ResultUpdateRequest, ResultListResponse, ResultListParams,
  DashboardStatsResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function register_student(data: StudentRegistrationRequest): Promise<StudentResponse> {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function login_user(data: LoginRequest): Promise<LoginResponse> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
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
  const res = await fetch(`${API_BASE}/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_student(id: string): Promise<StudentResponse> {
  const res = await fetch(`${API_BASE}/students/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student(id: string, data: StudentUpdateRequest): Promise<StudentResponse> {
  const res = await fetch(`${API_BASE}/students/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_student(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/students/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_exams(params: ExamListParams = {}): Promise<ExamListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/exams?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_exam(data: ExamCreateRequest): Promise<ExamResponse> {
  const res = await fetch(`${API_BASE}/exams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_exam(id: string): Promise<ExamResponse> {
  const res = await fetch(`${API_BASE}/exams/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_exam(id: string, data: ExamUpdateRequest): Promise<ExamResponse> {
  const res = await fetch(`${API_BASE}/exams/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_exam(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/exams/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_registrations(params: RegistrationListParams = {}): Promise<RegistrationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/registrations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_registration(data: RegistrationCreateRequest): Promise<RegistrationResponse> {
  const res = await fetch(`${API_BASE}/registrations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_registration(id: string): Promise<RegistrationResponse> {
  const res = await fetch(`${API_BASE}/registrations/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_registration(id: string, data: RegistrationUpdateRequest): Promise<RegistrationResponse> {
  const res = await fetch(`${API_BASE}/registrations/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_registration(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/registrations/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_results(params: ResultListParams = {}): Promise<ResultListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/results?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_result(data: ResultCreateRequest): Promise<ResultResponse> {
  const res = await fetch(`${API_BASE}/results`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_result(id: string): Promise<ResultResponse> {
  const res = await fetch(`${API_BASE}/results/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_result(id: string, data: ResultUpdateRequest): Promise<ResultResponse> {
  const res = await fetch(`${API_BASE}/results/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_result(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/results/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function publish_result(id: string): Promise<ResultResponse> {
  const res = await fetch(`${API_BASE}/results/${id}/publish`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}