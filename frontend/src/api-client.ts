import type {
  StudentResponse, StudentCreateRequest, StudentUpdateRequest, StudentListParams, StudentListResponse,
  CourseResponse, CourseCreateRequest, CourseUpdateRequest, CourseListParams, CourseListResponse,
  EnrollmentResponse, EnrollmentCreateRequest, EnrollmentListResponse,
  AttendanceResponse, AttendanceCreateRequest, AttendanceUpdateRequest, AttendanceListParams, AttendanceListResponse,
  BulkAttendanceRequest, BulkAttendanceResponse,
  DashboardStatsResponse, AtRiskStudentListParams, AtRiskStudentListResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
function buildParams<T extends object>(params: T): URLSearchParams {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  return q;
}
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API}/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_student(data: StudentCreateRequest): Promise<StudentResponse> {
  const res = await fetch(`${API}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_student(student_id: string): Promise<StudentResponse> {
  const res = await fetch(`${API}/students/${student_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student(student_id: string, data: StudentUpdateRequest): Promise<StudentResponse> {
  const res = await fetch(`${API}/students/${student_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_student(student_id: string): Promise<void> {
  const res = await fetch(`${API}/students/${student_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_courses(params: CourseListParams = {}): Promise<CourseListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API}/courses?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_course(data: CourseCreateRequest): Promise<CourseResponse> {
  const res = await fetch(`${API}/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_course(course_id: string): Promise<CourseResponse> {
  const res = await fetch(`${API}/courses/${course_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_course(course_id: string, data: CourseUpdateRequest): Promise<CourseResponse> {
  const res = await fetch(`${API}/courses/${course_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_course(course_id: string): Promise<void> {
  const res = await fetch(`${API}/courses/${course_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_course_enrollments(course_id: string, page = 1, page_size = 20): Promise<EnrollmentListResponse> {
  const q = buildParams({ page, page_size });
  const res = await fetch(`${API}/courses/${course_id}/enrollments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function enroll_student(course_id: string, data: EnrollmentCreateRequest): Promise<EnrollmentResponse> {
  const res = await fetch(`${API}/courses/${course_id}/enrollments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function remove_enrollment(enrollment_id: string): Promise<void> {
  const res = await fetch(`${API}/enrollments/${enrollment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_attendance_records(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API}/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function record_attendance(data: AttendanceCreateRequest): Promise<AttendanceResponse> {
  const res = await fetch(`${API}/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance(attendance_id: string): Promise<AttendanceResponse> {
  const res = await fetch(`${API}/attendance/${attendance_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_attendance(attendance_id: string, data: AttendanceUpdateRequest): Promise<AttendanceResponse> {
  const res = await fetch(`${API}/attendance/${attendance_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_attendance(attendance_id: string): Promise<void> {
  const res = await fetch(`${API}/attendance/${attendance_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function record_bulk_attendance(data: BulkAttendanceRequest): Promise<BulkAttendanceResponse> {
  const res = await fetch(`${API}/attendance/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${API}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_at_risk_students(params: AtRiskStudentListParams = {}): Promise<AtRiskStudentListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API}/dashboard/at-risk-students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}