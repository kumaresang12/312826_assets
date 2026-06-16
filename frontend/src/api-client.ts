import type {
  Student, StudentCreate, StudentUpdate, StudentListParams, StudentListResponse,
  Guardian, GuardianCreate, GuardianUpdate,
  Class, ClassCreate, ClassUpdate, ClassListParams, ClassListResponse,
  Enrollment, EnrollmentCreate, EnrollmentUpdate, EnrollmentListParams, EnrollmentListResponse, EnrollmentWithStudent,
  Attendance, AttendanceCreate, AttendanceUpdate, AttendanceListParams, AttendanceListResponse,
  BulkAttendanceCreate, BulkAttendanceResponse,
  DashboardStats, ClassAttendanceSummary, ActivityLog
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers }
  });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
function buildParams(params: Record<string, unknown>): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return q.toString();
}
export async function health_check(): Promise<{ status: string }> {
  return request(`${API}/health`);
}
export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const qs = buildParams(params as Record<string, unknown>);
  return request(`${API}/students?${qs}`);
}
export async function create_student(data: StudentCreate): Promise<Student> {
  return request(`${API}/students`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_student(student_id: string): Promise<Student> {
  return request(`${API}/students/${student_id}`);
}
export async function update_student(student_id: string, data: StudentUpdate): Promise<Student> {
  return request(`${API}/students/${student_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_student(student_id: string): Promise<void> {
  return request(`${API}/students/${student_id}`, { method: 'DELETE' });
}
export async function list_student_guardians(student_id: string): Promise<Guardian[]> {
  return request(`${API}/students/${student_id}/guardians`);
}
export async function add_guardian(student_id: string, data: GuardianCreate): Promise<Guardian> {
  return request(`${API}/students/${student_id}/guardians`, { method: 'POST', body: JSON.stringify(data) });
}
export async function update_guardian(guardian_id: string, data: GuardianUpdate): Promise<Guardian> {
  return request(`${API}/guardians/${guardian_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_guardian(guardian_id: string): Promise<void> {
  return request(`${API}/guardians/${guardian_id}`, { method: 'DELETE' });
}
export async function list_classes(params: ClassListParams = {}): Promise<ClassListResponse> {
  const qs = buildParams(params as Record<string, unknown>);
  return request(`${API}/classes?${qs}`);
}
export async function create_class(data: ClassCreate): Promise<Class> {
  return request(`${API}/classes`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_class(class_id: string): Promise<Class> {
  return request(`${API}/classes/${class_id}`);
}
export async function update_class(class_id: string, data: ClassUpdate): Promise<Class> {
  return request(`${API}/classes/${class_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_class(class_id: string): Promise<void> {
  return request(`${API}/classes/${class_id}`, { method: 'DELETE' });
}
export async function get_class_roster(class_id: string, enrollment_status?: string): Promise<EnrollmentWithStudent[]> {
  const qs = enrollment_status ? `?enrollment_status=${enrollment_status}` : '';
  return request(`${API}/classes/${class_id}/roster${qs}`);
}
export async function list_enrollments(params: EnrollmentListParams = {}): Promise<EnrollmentListResponse> {
  const qs = buildParams(params as Record<string, unknown>);
  return request(`${API}/enrollments?${qs}`);
}
export async function create_enrollment(data: EnrollmentCreate): Promise<Enrollment> {
  return request(`${API}/enrollments`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_enrollment(enrollment_id: string): Promise<Enrollment> {
  return request(`${API}/enrollments/${enrollment_id}`);
}
export async function update_enrollment(enrollment_id: string, data: EnrollmentUpdate): Promise<Enrollment> {
  return request(`${API}/enrollments/${enrollment_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_enrollment(enrollment_id: string): Promise<void> {
  return request(`${API}/enrollments/${enrollment_id}`, { method: 'DELETE' });
}
export async function list_attendance(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const qs = buildParams(params as Record<string, unknown>);
  return request(`${API}/attendance?${qs}`);
}
export async function create_attendance(data: AttendanceCreate): Promise<Attendance> {
  return request(`${API}/attendance`, { method: 'POST', body: JSON.stringify(data) });
}
export async function bulk_create_attendance(data: BulkAttendanceCreate): Promise<BulkAttendanceResponse> {
  return request(`${API}/attendance/bulk`, { method: 'POST', body: JSON.stringify(data) });
}
export async function update_attendance(attendance_id: string, data: AttendanceUpdate): Promise<Attendance> {
  return request(`${API}/attendance/${attendance_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_attendance(attendance_id: string): Promise<void> {
  return request(`${API}/attendance/${attendance_id}`, { method: 'DELETE' });
}
export async function get_dashboard_stats(date?: string): Promise<DashboardStats> {
  const qs = date ? `?date=${date}` : '';
  return request(`${API}/dashboard/stats${qs}`);
}
export async function get_attendance_summary(date?: string, class_id?: string): Promise<ClassAttendanceSummary[]> {
  const params: Record<string, unknown> = {};
  if (date) params.date = date;
  if (class_id) params.class_id = class_id;
  const qs = buildParams(params);
  return request(`${API}/dashboard/attendance-summary?${qs}`);
}
export async function get_recent_activity(limit?: number): Promise<ActivityLog[]> {
  const qs = limit ? `?limit=${limit}` : '';
  return request(`${API}/dashboard/recent-activity${qs}`);
}