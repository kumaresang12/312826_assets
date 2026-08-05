import type { 
  LoginRequest, 
  LoginResponse, 
  UserRequest, 
  UserResponse, 
  ClassRequest, 
  ClassResponse, 
  StudentRequest, 
  StudentResponse, 
  StudentListParams, 
  StudentListResponse, 
  AttendanceRequest, 
  AttendanceResponse, 
  AttendanceRecordResponse, 
  AttendanceListParams, 
  AttendanceListResponse, 
  DashboardStatsParams, 
  DashboardStats, 
  AttendanceTrendsParams, 
  AttendanceTrends, 
  AttendanceReportParams, 
  AttendanceReport, 
  ExportRequest, 
  ExportResponse, 
  UpdateAttendanceRequest 
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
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

export async function get_dashboard_stats(params: DashboardStatsParams = {}): Promise<DashboardStats> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance_trends(params: AttendanceTrendsParams = {}): Promise<AttendanceTrends> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/dashboard/trends?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_classes(params: { search?: string; grade?: string; teacher_id?: string } = {}): Promise<ClassResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/classes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_class(data: ClassRequest): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_class(id: string): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_class(id: string, data: ClassRequest): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_class(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`, {
    method: 'DELETE',
  });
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

export async function create_student(data: StudentRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students`, {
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

export async function update_student(id: string, data: StudentRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_student(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`, {
    method: 'DELETE',
  });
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

export async function mark_attendance(data: AttendanceRequest): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_attendance(id: string, data: UpdateAttendanceRequest): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance_summary(params: AttendanceReportParams): Promise<AttendanceReport> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/attendance-summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function export_attendance_report(data: ExportRequest): Promise<ExportResponse> {
  const res = await fetch(`${BASE}/api/v1/reports/export`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_users(params: { search?: string; role?: string } = {}): Promise<UserResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_user(data: UserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(id: string, data: UserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_user(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}