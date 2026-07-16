import type { 
  AuthResponse, 
  StudentListParams, 
  StudentListResponse, 
  StudentRequest, 
  StudentResponse,
  ClassListParams,
  ClassListResponse,
  ClassRequest,
  ClassResponse,
  TeacherListParams,
  TeacherListResponse,
  TeacherRequest,
  TeacherResponse,
  AttendanceListParams,
  AttendanceListResponse,
  AttendanceResponse,
  BulkAttendanceRequest,
  AttendanceUpdateRequest,
  ExportRequest,
  TeacherDashboard,
  AdminDashboard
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

export async function logout_user(): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/auth/logout`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_teacher_dashboard(): Promise<TeacherDashboard> {
  const res = await fetch(`${BASE}/api/v1/dashboard/teacher`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_admin_dashboard(): Promise<AdminDashboard> {
  const res = await fetch(`${BASE}/api/v1/dashboard/admin`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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

export async function create_class(data: ClassRequest): Promise<ClassResponse> {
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

export async function update_class(id: string, data: ClassRequest): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_class_students(id: string, enrollment_status?: string): Promise<StudentResponse[]> {
  const q = new URLSearchParams();
  if (enrollment_status) q.set('enrollment_status', enrollment_status);
  const res = await fetch(`${BASE}/api/v1/classes/${id}/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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

export async function update_student(id: string, data: StudentRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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

export async function mark_attendance_bulk(data: BulkAttendanceRequest): Promise<AttendanceResponse[]> {
  const res = await fetch(`${BASE}/api/v1/attendance/mark`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_attendance_record(id: string, data: AttendanceUpdateRequest): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function export_attendance_csv(data: ExportRequest): Promise<Blob> {
  const res = await fetch(`${BASE}/api/v1/exports/attendance/csv`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

export async function export_attendance_pdf(data: ExportRequest): Promise<Blob> {
  const res = await fetch(`${BASE}/api/v1/exports/attendance/pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

export async function get_teachers(params: TeacherListParams = {}): Promise<TeacherListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/admin/teachers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_teacher(data: TeacherRequest): Promise<TeacherResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/teachers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_teacher(id: string): Promise<TeacherResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/teachers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_teacher(id: string, data: TeacherRequest): Promise<TeacherResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/teachers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}