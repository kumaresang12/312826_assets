export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
import type {
  StudentListParams,
  StudentListResponse,
  StudentCreateRequest,
  StudentUpdateRequest,
  StudentResponse,
  AttendanceListParams,
  AttendanceListResponse,
  AttendanceCreateRequest,
  AttendanceUpdateRequest,
  AttendanceResponse,
  CourseListParams,
  CourseListResponse,
  CourseCreateRequest,
  CourseUpdateRequest,
  CourseResponse,
  DashboardMetrics,
  AtRiskStudentListParams,
  AtRiskStudentListResponse,
  ReportRequest,
  ReportResponse,
  ImportResult,
  BulkAttendanceResult
} from './types';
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
export async function update_student(id: string, data: StudentUpdateRequest): Promise<StudentResponse> {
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
export async function export_students(format: string, status?: string): Promise<Blob> {
  const q = new URLSearchParams({ format });
  if (status) q.set('status', status);
  const res = await fetch(`${BASE}/api/v1/students/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}
export async function import_students(file: File): Promise<ImportResult> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${BASE}/api/v1/students/import`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_attendance_records(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function record_attendance(data: AttendanceCreateRequest): Promise<AttendanceResponse> {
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
export async function update_attendance(id: string, data: AttendanceUpdateRequest): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_attendance(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function bulk_record_attendance(records: AttendanceCreateRequest[]): Promise<BulkAttendanceResult> {
  const res = await fetch(`${BASE}/api/v1/attendance/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ records })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_courses(params: CourseListParams = {}): Promise<CourseListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/courses?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_course(data: CourseCreateRequest): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_course(id: string): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_course(id: string, data: CourseUpdateRequest): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_course(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/courses/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_course_roster(id: string): Promise<StudentResponse[]> {
  const res = await fetch(`${BASE}/api/v1/courses/${id}/roster`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_metrics(role?: string): Promise<DashboardMetrics> {
  const q = new URLSearchParams();
  if (role) q.set('role', role);
  const res = await fetch(`${BASE}/api/v1/analytics/dashboard?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_at_risk_students(params: AtRiskStudentListParams = {}): Promise<AtRiskStudentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/analytics/at-risk-students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function generate_report(data: ReportRequest): Promise<ReportResponse> {
  const res = await fetch(`${BASE}/api/v1/analytics/reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_report(id: string): Promise<ReportResponse> {
  const res = await fetch(`${BASE}/api/v1/analytics/reports/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function download_report(id: string): Promise<Blob> {
  const res = await fetch(`${BASE}/api/v1/analytics/reports/${id}/download`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}