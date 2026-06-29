import type { 
  LoginResponse, 
  TeacherResponse, 
  DashboardResponse, 
  ClassResponse, 
  ClassListResponse, 
  ClassListParams,
  StudentResponse, 
  StudentCreateRequest, 
  StudentUpdateRequest, 
  RosterResponse, 
  RosterParams,
  AttendanceRecordResponse, 
  AttendanceRecordCreateRequest, 
  AttendanceRecordListResponse, 
  AttendanceRecordListParams,
  AttendanceMarkRequest, 
  AttendanceMarkResponse, 
  BulkAttendanceRequest, 
  BulkAttendanceResponse,
  DailySummaryResponse, 
  DailySummaryParams,
  StudentAttendanceReportResponse, 
  StudentAttendanceReportParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login_teacher(body: { username: string; password: string }): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function logout_teacher(): Promise<{ message: string }> {
  const res = await fetch(`${BASE}/api/v1/auth/logout`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_current_teacher(): Promise<TeacherResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard(): Promise<DashboardResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard`);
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

export async function get_class(class_id: string): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_class_roster(class_id: string, params: RosterParams = {}): Promise<RosterResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}/roster?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_student(body: StudentCreateRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_student(student_id: string, body: StudentUpdateRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_student(student_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_attendance_records(params: AttendanceRecordListParams = {}): Promise<AttendanceRecordListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/attendance/records?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_attendance_record(body: AttendanceRecordCreateRequest): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/records`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance_record(record_id: string): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/records/${record_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_attendance(body: AttendanceMarkRequest): Promise<AttendanceMarkResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/mark`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function bulk_attendance_actions(body: BulkAttendanceRequest): Promise<BulkAttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/bulk-actions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_daily_summary(params: DailySummaryParams): Promise<DailySummaryResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/daily-summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student_attendance_report(params: StudentAttendanceReportParams): Promise<StudentAttendanceReportResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/student-attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}