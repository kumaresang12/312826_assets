import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams, StudentListResponse, ClassResponse, ClassCreate, ClassUpdate, ClassListParams, ClassListResponse, ClassStudentsResponse, EnrollmentResponse, AttendanceResponse, AttendanceCreate, AttendanceUpdate, AttendanceListParams, AttendanceListResponse, BulkAttendanceCreate, BulkAttendanceResponse, DashboardStats, DashboardStatsParams, AttendanceSummaryReport, AttendanceSummaryParams } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
function buildParams(params: object): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  return q.toString();
}
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/students${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_student(student_id: string): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_student(data: StudentCreate): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student(student_id: string, data: StudentUpdate): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_student(student_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_classes(params: ClassListParams = {}): Promise<ClassListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/classes${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_class(class_id: string): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_class(data: ClassCreate): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_class(class_id: string, data: ClassUpdate): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_class(class_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_class_students(class_id: string): Promise<ClassStudentsResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}/students`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function enroll_student_in_class(class_id: string, student_id: string): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ student_id })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function unenroll_student_from_class(class_id: string, student_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}/students/${student_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_attendance_records(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/attendance${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_record(attendance_id: string): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${attendance_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_attendance_record(data: AttendanceCreate): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_attendance_record(attendance_id: string, data: AttendanceUpdate): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${attendance_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_attendance_record(attendance_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/attendance/${attendance_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function create_bulk_attendance(data: BulkAttendanceCreate): Promise<BulkAttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(params: DashboardStatsParams = {}): Promise<DashboardStats> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/dashboard/stats${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_summary_report(params: AttendanceSummaryParams): Promise<AttendanceSummaryReport | string> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/reports/attendance-summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  if (params.format === 'csv') return res.text();
  return res.json();
}