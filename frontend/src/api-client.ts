import type {
  LoginRequest,
  LoginResponse,
  RefreshTokenRequest,
  TeacherResponse,
  TeacherUpdateRequest,
  ClassListParams,
  ClassListResponse,
  ClassCreateRequest,
  ClassResponse,
  ClassUpdateRequest,
  StudentListParams,
  StudentListResponse,
  StudentCreateRequest,
  StudentResponse,
  StudentUpdateRequest,
  ImportResultResponse,
  AttendanceListParams,
  AttendanceListResponse,
  AttendanceBulkRequest,
  AttendanceBulkResponse,
  AttendanceBulkMarkRequest,
  AttendanceUpdateRequest,
  AttendanceResponse,
  AttendanceSummaryParams,
  AttendanceSummaryResponse,
  DashboardStatsResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('access_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function login_teacher(data: LoginRequest): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function logout_teacher(): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/auth/logout`, {
    method: 'POST',
    headers: { ...getAuthHeaders() }
  });
  if (!res.ok && res.status !== 204) throw new Error(await res.text());
}
export async function refresh_token(data: RefreshTokenRequest): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_current_teacher(): Promise<TeacherResponse> {
  const res = await fetch(`${BASE}/api/v1/teachers/me`, {
    headers: { ...getAuthHeaders() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_current_teacher(data: TeacherUpdateRequest): Promise<TeacherResponse> {
  const res = await fetch(`${BASE}/api/v1/teachers/me`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_classes(params: ClassListParams = {}): Promise<ClassListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/classes?${q}`, {
    headers: { ...getAuthHeaders() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_class(data: ClassCreateRequest): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_class(class_id: string): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}`, {
    headers: { ...getAuthHeaders() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_class(class_id: string, data: ClassUpdateRequest): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_class(class_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}`, {
    method: 'DELETE',
    headers: { ...getAuthHeaders() }
  });
  if (!res.ok && res.status !== 204) throw new Error(await res.text());
}
export async function list_students(class_id: string, params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}/students?${q}`, {
    headers: { ...getAuthHeaders() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_student(class_id: string, data: StudentCreateRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function import_students_csv(class_id: string, file: File): Promise<ImportResultResponse> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}/students/import`, {
    method: 'POST',
    headers: { ...getAuthHeaders() },
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function export_students_csv(class_id: string): Promise<Blob> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}/students/export`, {
    headers: { ...getAuthHeaders() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}
export async function get_student(student_id: string): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, {
    headers: { ...getAuthHeaders() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student(student_id: string, data: StudentUpdateRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_student(student_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, {
    method: 'DELETE',
    headers: { ...getAuthHeaders() }
  });
  if (!res.ok && res.status !== 204) throw new Error(await res.text());
}
export async function list_attendance_records(class_id: string, params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}/attendance?${q}`, {
    headers: { ...getAuthHeaders() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_attendance(class_id: string, data: AttendanceBulkRequest): Promise<AttendanceBulkResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function bulk_mark_attendance(class_id: string, data: AttendanceBulkMarkRequest): Promise<AttendanceBulkResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}/attendance/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function export_attendance_csv(class_id: string, start_date?: string, end_date?: string): Promise<Blob> {
  const q = new URLSearchParams();
  if (start_date) q.set('start_date', start_date);
  if (end_date) q.set('end_date', end_date);
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}/attendance/export?${q}`, {
    headers: { ...getAuthHeaders() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}
export async function update_attendance(attendance_id: string, data: AttendanceUpdateRequest): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${attendance_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_summary(class_id: string, params: AttendanceSummaryParams = {}): Promise<AttendanceSummaryResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}/reports/summary?${q}`, {
    headers: { ...getAuthHeaders() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`, {
    headers: { ...getAuthHeaders() }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}