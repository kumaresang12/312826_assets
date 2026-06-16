import type {
  StudentResponse, StudentCreate, StudentUpdate, StudentListParams, StudentListResponse,
  CourseResponse, CourseCreate, CourseUpdate, CourseListParams, CourseListResponse,
  EnrollmentResponse, EnrollmentCreate, EnrollmentListResponse,
  AttendanceResponse, AttendanceCreate, AttendanceUpdate, AttendanceListParams, AttendanceListResponse,
  BulkAttendanceCreate, BulkAttendanceResponse,
  DashboardStats, AtRiskListParams, AtRiskListResponse, CourseAttendanceSummary
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
function buildParams<T extends object>(params: T): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return q.toString();
}
export async function health_check(): Promise<{ status: string }> {
  return request('/health');
}
export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const qs = buildParams(params);
  return request(`/students${qs ? `?${qs}` : ''}`);
}
export async function get_student(student_id: string): Promise<StudentResponse> {
  return request(`/students/${student_id}`);
}
export async function create_student(data: StudentCreate): Promise<StudentResponse> {
  return request('/students', { method: 'POST', body: JSON.stringify(data) });
}
export async function update_student(student_id: string, data: StudentUpdate): Promise<StudentResponse> {
  return request(`/students/${student_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_student(student_id: string): Promise<void> {
  return request(`/students/${student_id}`, { method: 'DELETE' });
}
export async function list_courses(params: CourseListParams = {}): Promise<CourseListResponse> {
  const qs = buildParams(params);
  return request(`/courses${qs ? `?${qs}` : ''}`);
}
export async function get_course(course_id: string): Promise<CourseResponse> {
  return request(`/courses/${course_id}`);
}
export async function create_course(data: CourseCreate): Promise<CourseResponse> {
  return request('/courses', { method: 'POST', body: JSON.stringify(data) });
}
export async function update_course(course_id: string, data: CourseUpdate): Promise<CourseResponse> {
  return request(`/courses/${course_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_course(course_id: string): Promise<void> {
  return request(`/courses/${course_id}`, { method: 'DELETE' });
}
export async function list_course_enrollments(course_id: string, params: { page?: number; page_size?: number } = {}): Promise<EnrollmentListResponse> {
  const qs = buildParams(params);
  return request(`/courses/${course_id}/enrollments${qs ? `?${qs}` : ''}`);
}
export async function enroll_student(course_id: string, data: EnrollmentCreate): Promise<EnrollmentResponse> {
  return request(`/courses/${course_id}/enrollments`, { method: 'POST', body: JSON.stringify(data) });
}
export async function remove_enrollment(enrollment_id: string): Promise<void> {
  return request(`/enrollments/${enrollment_id}`, { method: 'DELETE' });
}
export async function list_attendance(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const qs = buildParams(params);
  return request(`/attendance${qs ? `?${qs}` : ''}`);
}
export async function get_attendance(attendance_id: string): Promise<AttendanceResponse> {
  return request(`/attendance/${attendance_id}`);
}
export async function record_attendance(data: AttendanceCreate): Promise<AttendanceResponse> {
  return request('/attendance', { method: 'POST', body: JSON.stringify(data) });
}
export async function update_attendance(attendance_id: string, data: AttendanceUpdate): Promise<AttendanceResponse> {
  return request(`/attendance/${attendance_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_attendance(attendance_id: string): Promise<void> {
  return request(`/attendance/${attendance_id}`, { method: 'DELETE' });
}
export async function bulk_record_attendance(data: BulkAttendanceCreate): Promise<BulkAttendanceResponse> {
  return request('/attendance/bulk', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  return request('/dashboard/stats');
}
export async function get_at_risk_students(params: AtRiskListParams = {}): Promise<AtRiskListResponse> {
  const qs = buildParams(params);
  return request(`/dashboard/at-risk-students${qs ? `?${qs}` : ''}`);
}
export async function get_course_attendance_summary(): Promise<CourseAttendanceSummary[]> {
  return request('/dashboard/course-attendance');
}