import type { 
  User, CreateUserRequest, UpdateUserRequest, UserListParams, UserListResponse,
  Class, CreateClassRequest, UpdateClassRequest, ClassListParams, ClassListResponse,
  Student, CreateStudentRequest, UpdateStudentRequest, StudentListParams, StudentListResponse,
  AttendanceRecord, CreateAttendanceRequest, UpdateAttendanceRequest, AttendanceListParams, AttendanceListResponse,
  BulkAttendanceRequest, BulkAttendanceResponse,
  DailyReport, SummaryReport
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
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

export async function create_user(data: CreateUserRequest): Promise<User> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(id: string): Promise<User> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(id: string, data: UpdateUserRequest): Promise<User> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_user(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'DELETE'
  });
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

export async function create_class(data: CreateClassRequest): Promise<Class> {
  const res = await fetch(`${BASE}/api/v1/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_class(id: string): Promise<Class> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_class(id: string, data: UpdateClassRequest): Promise<Class> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_class(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`, {
    method: 'DELETE'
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

export async function create_student(data: CreateStudentRequest): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student(id: string): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_student(id: string, data: UpdateStudentRequest): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_student(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`, {
    method: 'DELETE'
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

export async function create_attendance_record(data: CreateAttendanceRequest): Promise<AttendanceRecord> {
  const res = await fetch(`${BASE}/api/v1/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_attendance_record(id: string, data: UpdateAttendanceRequest): Promise<AttendanceRecord> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_attendance_record(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function bulk_mark_attendance(data: BulkAttendanceRequest): Promise<BulkAttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_daily_report(date: string, class_id?: string, format: string = 'json'): Promise<DailyReport | string> {
  const q = new URLSearchParams({ date, format });
  if (class_id) q.set('class_id', class_id);
  const res = await fetch(`${BASE}/api/v1/reports/daily?${q}`);
  if (!res.ok) throw new Error(await res.text());
  if (format === 'csv') return res.text();
  return res.json();
}

export async function get_summary_report(date_from: string, date_to: string, class_id?: string, student_id?: string, format: string = 'json'): Promise<SummaryReport | string> {
  const q = new URLSearchParams({ date_from, date_to, format });
  if (class_id) q.set('class_id', class_id);
  if (student_id) q.set('student_id', student_id);
  const res = await fetch(`${BASE}/api/v1/reports/summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  if (format === 'csv') return res.text();
  return res.json();
}