import type {
  StudentResponse, StudentCreateRequest, StudentUpdateRequest, StudentListParams, StudentListResponse,
  CourseResponse, CourseCreateRequest, CourseUpdateRequest, CourseListParams, CourseListResponse,
  EnrollmentResponse, EnrollmentCreateRequest, EnrollmentListResponse,
  AttendanceResponse, AttendanceCreateRequest, AttendanceUpdateRequest, AttendanceListParams, AttendanceListResponse,
  BulkAttendanceCreateRequest, BulkAttendanceResponse,
  DashboardSummaryResponse, AtRiskStudentListResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers }
  });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}

function buildParams(params: object): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return q.toString();
}

export async function health_check(): Promise<{ status: string }> {
  return request('/api/v1/health');
}

export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = buildParams(params);
  return request(`/api/v1/students${q ? `?${q}` : ''}`);
}

export async function create_student(data: StudentCreateRequest): Promise<StudentResponse> {
  return request('/api/v1/students', { method: 'POST', body: JSON.stringify(data) });
}

export async function get_student(student_id: string): Promise<StudentResponse> {
  return request(`/api/v1/students/${student_id}`);
}

export async function update_student(student_id: string, data: StudentUpdateRequest): Promise<StudentResponse> {
  return request(`/api/v1/students/${student_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_student(student_id: string): Promise<void> {
  return request(`/api/v1/students/${student_id}`, { method: 'DELETE' });
}

export async function list_courses(params: CourseListParams = {}): Promise<CourseListResponse> {
  const q = buildParams(params);
  return request(`/api/v1/courses${q ? `?${q}` : ''}`);
}

export async function create_course(data: CourseCreateRequest): Promise<CourseResponse> {
  return request('/api/v1/courses', { method: 'POST', body: JSON.stringify(data) });
}

export async function get_course(course_id: string): Promise<CourseResponse> {
  return request(`/api/v1/courses/${course_id}`);
}

export async function update_course(course_id: string, data: CourseUpdateRequest): Promise<CourseResponse> {
  return request(`/api/v1/courses/${course_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_course(course_id: string): Promise<void> {
  return request(`/api/v1/courses/${course_id}`, { method: 'DELETE' });
}

export async function list_course_enrollments(course_id: string, params: { page?: number; page_size?: number } = {}): Promise<EnrollmentListResponse> {
  const q = buildParams(params);
  return request(`/api/v1/courses/${course_id}/enrollments${q ? `?${q}` : ''}`);
}

export async function enroll_student(course_id: string, data: EnrollmentCreateRequest): Promise<EnrollmentResponse> {
  return request(`/api/v1/courses/${course_id}/enrollments`, { method: 'POST', body: JSON.stringify(data) });
}

export async function unenroll_student(enrollment_id: string): Promise<void> {
  return request(`/api/v1/enrollments/${enrollment_id}`, { method: 'DELETE' });
}

export async function list_attendance_records(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = buildParams(params);
  return request(`/api/v1/attendance${q ? `?${q}` : ''}`);
}

export async function create_attendance_record(data: AttendanceCreateRequest): Promise<AttendanceResponse> {
  return request('/api/v1/attendance', { method: 'POST', body: JSON.stringify(data) });
}

export async function get_attendance_record(attendance_id: string): Promise<AttendanceResponse> {
  return request(`/api/v1/attendance/${attendance_id}`);
}

export async function update_attendance_record(attendance_id: string, data: AttendanceUpdateRequest): Promise<AttendanceResponse> {
  return request(`/api/v1/attendance/${attendance_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_attendance_record(attendance_id: string): Promise<void> {
  return request(`/api/v1/attendance/${attendance_id}`, { method: 'DELETE' });
}

export async function bulk_create_attendance(data: BulkAttendanceCreateRequest): Promise<BulkAttendanceResponse> {
  return request('/api/v1/attendance/bulk', { method: 'POST', body: JSON.stringify(data) });
}

export async function get_dashboard_summary(): Promise<DashboardSummaryResponse> {
  return request('/api/v1/dashboard/summary');
}

export async function get_at_risk_students(params: { threshold?: number; page?: number; page_size?: number } = {}): Promise<AtRiskStudentListResponse> {
  const q = buildParams(params);
  return request(`/api/v1/dashboard/at-risk-students${q ? `?${q}` : ''}`);
}