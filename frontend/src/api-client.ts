import type { Student, StudentCreate, StudentUpdate, StudentListParams, StudentListResponse, Guardian, GuardianCreate, GuardianUpdate, Class, ClassCreate, ClassUpdate, ClassListParams, ClassListResponse, Enrollment, EnrollmentCreate, EnrollmentUpdate, EnrollmentListParams, EnrollmentListResponse, EnrollmentWithStudent, Attendance, AttendanceCreate, AttendanceUpdate, AttendanceListParams, AttendanceListResponse, BulkAttendanceCreate, BulkAttendanceResponse, AttendanceSummary, DashboardStats, TodayAttendance, EnrollmentReport, EnrollmentReportParams, AttendanceReport, AttendanceReportParams } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { headers: { 'Content-Type': 'application/json' }, ...options });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
export async function get_health(): Promise<{ status: string }> {
  return request('/api/v1/health');
}
export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== null) q.set(k, String(v)); });
  return request(`/api/v1/students?${q}`);
}
export async function create_student(data: StudentCreate): Promise<Student> {
  return request('/api/v1/students', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_student(student_id: string): Promise<Student> {
  return request(`/api/v1/students/${student_id}`);
}
export async function update_student(student_id: string, data: StudentUpdate): Promise<Student> {
  return request(`/api/v1/students/${student_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_student(student_id: string): Promise<void> {
  return request(`/api/v1/students/${student_id}`, { method: 'DELETE' });
}
export async function list_student_guardians(student_id: string): Promise<Guardian[]> {
  return request(`/api/v1/students/${student_id}/guardians`);
}
export async function create_guardian(student_id: string, data: GuardianCreate): Promise<Guardian> {
  return request(`/api/v1/students/${student_id}/guardians`, { method: 'POST', body: JSON.stringify(data) });
}
export async function update_guardian(guardian_id: string, data: GuardianUpdate): Promise<Guardian> {
  return request(`/api/v1/guardians/${guardian_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_guardian(guardian_id: string): Promise<void> {
  return request(`/api/v1/guardians/${guardian_id}`, { method: 'DELETE' });
}
export async function list_classes(params: ClassListParams = {}): Promise<ClassListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== null) q.set(k, String(v)); });
  return request(`/api/v1/classes?${q}`);
}
export async function create_class(data: ClassCreate): Promise<Class> {
  return request('/api/v1/classes', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_class(class_id: string): Promise<Class> {
  return request(`/api/v1/classes/${class_id}`);
}
export async function update_class(class_id: string, data: ClassUpdate): Promise<Class> {
  return request(`/api/v1/classes/${class_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_class(class_id: string): Promise<void> {
  return request(`/api/v1/classes/${class_id}`, { method: 'DELETE' });
}
export async function get_class_roster(class_id: string): Promise<EnrollmentWithStudent[]> {
  return request(`/api/v1/classes/${class_id}/roster`);
}
export async function list_enrollments(params: EnrollmentListParams = {}): Promise<EnrollmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== null) q.set(k, String(v)); });
  return request(`/api/v1/enrollments?${q}`);
}
export async function create_enrollment(data: EnrollmentCreate): Promise<Enrollment> {
  return request('/api/v1/enrollments', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_enrollment(enrollment_id: string): Promise<Enrollment> {
  return request(`/api/v1/enrollments/${enrollment_id}`);
}
export async function update_enrollment(enrollment_id: string, data: EnrollmentUpdate): Promise<Enrollment> {
  return request(`/api/v1/enrollments/${enrollment_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_enrollment(enrollment_id: string): Promise<void> {
  return request(`/api/v1/enrollments/${enrollment_id}`, { method: 'DELETE' });
}
export async function list_attendance(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== null) q.set(k, String(v)); });
  return request(`/api/v1/attendance?${q}`);
}
export async function create_attendance(data: AttendanceCreate): Promise<Attendance> {
  return request('/api/v1/attendance', { method: 'POST', body: JSON.stringify(data) });
}
export async function bulk_create_attendance(data: BulkAttendanceCreate): Promise<BulkAttendanceResponse> {
  return request('/api/v1/attendance/bulk', { method: 'POST', body: JSON.stringify(data) });
}
export async function update_attendance(attendance_id: string, data: AttendanceUpdate): Promise<Attendance> {
  return request(`/api/v1/attendance/${attendance_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_attendance(attendance_id: string): Promise<void> {
  return request(`/api/v1/attendance/${attendance_id}`, { method: 'DELETE' });
}
export async function get_attendance_summary(params: { class_id?: string; date?: string; date_from?: string; date_to?: string } = {}): Promise<AttendanceSummary> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== null) q.set(k, String(v)); });
  return request(`/api/v1/attendance/summary?${q}`);
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  return request('/api/v1/dashboard/stats');
}
export async function get_today_attendance(class_id?: string): Promise<TodayAttendance> {
  const q = class_id ? `?class_id=${class_id}` : '';
  return request(`/api/v1/dashboard/today-attendance${q}`);
}
export async function get_enrollment_report(params: EnrollmentReportParams = {}): Promise<EnrollmentReport> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== null) q.set(k, String(v)); });
  return request(`/api/v1/reports/enrollment?${q}`);
}
export async function get_attendance_report(params: AttendanceReportParams): Promise<AttendanceReport> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== null) q.set(k, String(v)); });
  return request(`/api/v1/reports/attendance?${q}`);
}