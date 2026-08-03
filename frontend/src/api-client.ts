import type { 
  AuthResponse, UserResponse, CreateUserRequest, UpdateUserRequest, UserListResponse, UserListParams,
  ClassResponse, CreateClassRequest, UpdateClassRequest, ClassListResponse, ClassListParams,
  StudentResponse, CreateStudentRequest, UpdateStudentRequest, StudentListResponse, StudentListParams,
  AttendanceResponse, CreateAttendanceRequest, UpdateAttendanceRequest, AttendanceListResponse, AttendanceListParams,
  BulkUploadResponse, DashboardStatsResponse, AttendanceSummaryResponse, AttendanceSummaryParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login_user(credentials: { email: string; password: string }): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_user(data: CreateUserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_user(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_classes(params: ClassListParams = {}): Promise<ClassListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/classes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_class(data: CreateClassRequest): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_class(id: string): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_class(id: string, data: UpdateClassRequest): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_class(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_student(data: CreateStudentRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_student(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_attendance_records(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_attendance_record(data: CreateAttendanceRequest): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance_record(id: string): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_attendance_record(id: string, data: UpdateAttendanceRequest): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_attendance_record(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function bulk_upload_attendance(file: File): Promise<BulkUploadResponse> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${BASE}/api/v1/attendance/bulk`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/reports/dashboard`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance_summary(params: AttendanceSummaryParams = {}): Promise<AttendanceSummaryResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/attendance-summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}