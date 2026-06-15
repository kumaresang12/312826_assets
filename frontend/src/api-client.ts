import type {
  Student, StudentCreate, StudentUpdate, StudentListParams, StudentListResponse,
  Class, ClassCreate, ClassUpdate, ClassListParams, ClassListResponse, ClassStudentsResponse,
  AttendanceRecord, AttendanceCreate, AttendanceUpdate, AttendanceListParams, AttendanceListResponse,
  BulkAttendanceCreate, BulkAttendanceResponse, ValidationResult,
  DashboardStats, AttendanceSummaryReport, AttendanceSummaryParams, StudentAttendanceReport, HealthCheck
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
function buildParams<T extends object>(params: T): URLSearchParams {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  return q;
}
export async function health_check(): Promise<HealthCheck> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_student(data: StudentCreate): Promise<Student> {
  const res = await fetch(`${API_BASE}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_student(student_id: string): Promise<Student> {
  const res = await fetch(`${API_BASE}/students/${student_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student(student_id: string, data: StudentUpdate): Promise<Student> {
  const res = await fetch(`${API_BASE}/students/${student_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_student(student_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/students/${student_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function export_students(params: { class_id?: string; status?: string } = {}): Promise<Blob> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/students/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}
export async function list_classes(params: ClassListParams = {}): Promise<ClassListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/classes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_class(data: ClassCreate): Promise<Class> {
  const res = await fetch(`${API_BASE}/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_class(class_id: string): Promise<Class> {
  const res = await fetch(`${API_BASE}/classes/${class_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_class(class_id: string, data: ClassUpdate): Promise<Class> {
  const res = await fetch(`${API_BASE}/classes/${class_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_class(class_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/classes/${class_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_class_students(class_id: string): Promise<ClassStudentsResponse> {
  const res = await fetch(`${API_BASE}/classes/${class_id}/students`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_attendance_records(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_attendance_record(data: AttendanceCreate): Promise<AttendanceRecord> {
  const res = await fetch(`${API_BASE}/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_record(attendance_id: string): Promise<AttendanceRecord> {
  const res = await fetch(`${API_BASE}/attendance/${attendance_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_attendance_record(attendance_id: string, data: AttendanceUpdate): Promise<AttendanceRecord> {
  const res = await fetch(`${API_BASE}/attendance/${attendance_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_attendance_record(attendance_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/attendance/${attendance_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function create_bulk_attendance(data: BulkAttendanceCreate): Promise<BulkAttendanceResponse> {
  const res = await fetch(`${API_BASE}/attendance/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function validate_attendance_submission(data: BulkAttendanceCreate): Promise<ValidationResult> {
  const res = await fetch(`${API_BASE}/attendance/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(date?: string): Promise<DashboardStats> {
  const q = date ? `?date=${date}` : '';
  const res = await fetch(`${API_BASE}/reports/dashboard${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_summary(params: AttendanceSummaryParams): Promise<AttendanceSummaryReport> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/reports/attendance-summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function export_attendance_summary(params: { class_id?: string; date_from: string; date_to: string }): Promise<Blob> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/reports/attendance-summary/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}
export async function get_student_attendance_report(student_id: string, params: { date_from?: string; date_to?: string } = {}): Promise<StudentAttendanceReport> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/reports/student/${student_id}?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}