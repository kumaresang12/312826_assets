import type {
  StudentResponse, StudentCreateRequest, StudentUpdateRequest, StudentListResponse, StudentListParams,
  CourseResponse, CourseCreateRequest, CourseUpdateRequest, CourseListResponse, CourseListParams,
  EnrollmentResponse, EnrollmentCreateRequest, EnrollmentListResponse,
  AttendanceResponse, AttendanceCreateRequest, AttendanceUpdateRequest, AttendanceListResponse, AttendanceListParams,
  BulkAttendanceRequest, BulkAttendanceResponse,
  DashboardOverviewResponse, AtRiskStudentListResponse, AtRiskParams,
  AttendanceTrendsResponse, TrendParams,
  CoursePerformanceListResponse, CoursePerformanceParams,
  AttendanceReportResponse, ReportParams,
  AuditLogListResponse, AuditLogParams
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
export async function health_check(): Promise<{ status: string; timestamp: string }> {
  return request(`${API}/health`);
}
export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`${API}/students?${q}`);
}
export async function create_student(data: StudentCreateRequest): Promise<StudentResponse> {
  return request(`${API}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function get_student(student_id: string): Promise<StudentResponse> {
  return request(`${API}/students/${student_id}`);
}
export async function update_student(student_id: string, data: StudentUpdateRequest): Promise<StudentResponse> {
  return request(`${API}/students/${student_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function delete_student(student_id: string): Promise<void> {
  return request(`${API}/students/${student_id}`, { method: 'DELETE' });
}
export async function get_student_attendance_history(
  student_id: string,
  params: { course_id?: string; start_date?: string; end_date?: string; page?: number; page_size?: number } = {}
): Promise<AttendanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`${API}/students/${student_id}/attendance?${q}`);
}
export async function list_courses(params: CourseListParams = {}): Promise<CourseListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`${API}/courses?${q}`);
}
export async function create_course(data: CourseCreateRequest): Promise<CourseResponse> {
  return request(`${API}/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function get_course(course_id: string): Promise<CourseResponse> {
  return request(`${API}/courses/${course_id}`);
}
export async function update_course(course_id: string, data: CourseUpdateRequest): Promise<CourseResponse> {
  return request(`${API}/courses/${course_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function delete_course(course_id: string): Promise<void> {
  return request(`${API}/courses/${course_id}`, { method: 'DELETE' });
}
export async function list_course_enrollments(
  course_id: string,
  params: { page?: number; page_size?: number } = {}
): Promise<EnrollmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`${API}/courses/${course_id}/enrollments?${q}`);
}
export async function enroll_student(course_id: string, data: EnrollmentCreateRequest): Promise<EnrollmentResponse> {
  return request(`${API}/courses/${course_id}/enrollments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function unenroll_student(enrollment_id: string): Promise<void> {
  return request(`${API}/enrollments/${enrollment_id}`, { method: 'DELETE' });
}
export async function list_attendance_records(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`${API}/attendance?${q}`);
}
export async function record_attendance(data: AttendanceCreateRequest): Promise<AttendanceResponse> {
  return request(`${API}/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function record_bulk_attendance(data: BulkAttendanceRequest): Promise<BulkAttendanceResponse> {
  return request(`${API}/attendance/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function get_attendance(attendance_id: string): Promise<AttendanceResponse> {
  return request(`${API}/attendance/${attendance_id}`);
}
export async function update_attendance(attendance_id: string, data: AttendanceUpdateRequest): Promise<AttendanceResponse> {
  return request(`${API}/attendance/${attendance_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function delete_attendance(attendance_id: string): Promise<void> {
  return request(`${API}/attendance/${attendance_id}`, { method: 'DELETE' });
}
export async function get_dashboard_overview(): Promise<DashboardOverviewResponse> {
  return request(`${API}/dashboard/overview`);
}
export async function get_at_risk_students(params: AtRiskParams = {}): Promise<AtRiskStudentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || (typeof v === 'number' && isNaN(v))) return;
    q.set(k, String(v));
  });
  return request(`${API}/dashboard/at-risk-students?${q}`);
}
export async function get_attendance_trends(params: TrendParams = {}): Promise<AttendanceTrendsResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`${API}/dashboard/attendance-trends?${q}`);
}
export async function get_course_performance(params: CoursePerformanceParams = {}): Promise<CoursePerformanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`${API}/dashboard/course-performance?${q}`);
}
export async function generate_attendance_report(params: ReportParams): Promise<AttendanceReportResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`${API}/reports/attendance?${q}`);
}
export async function list_audit_logs(params: AuditLogParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`${API}/audit-logs?${q}`);
}