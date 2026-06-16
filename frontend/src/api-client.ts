import type {
  Student, StudentCreate, StudentUpdate, StudentListParams, StudentListResponse,
  Course, CourseCreate, CourseUpdate, CourseListParams, CourseListResponse,
  Enrollment, EnrollmentCreate, EnrollmentUpdate, EnrollmentListParams, EnrollmentListResponse,
  Attendance, AttendanceCreate, AttendanceUpdate, AttendanceListParams, AttendanceListResponse,
  BulkAttendanceCreate, BulkAttendanceResponse,
  DashboardStats, AtRiskStudentListParams, AtRiskStudentListResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
function buildParams(params: Record<string, unknown>): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return q.toString();
}
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API}/students${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_student(student_id: string): Promise<Student> {
  const res = await fetch(`${API}/students/${student_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_student(data: StudentCreate): Promise<Student> {
  const res = await fetch(`${API}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student(student_id: string, data: StudentUpdate): Promise<Student> {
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
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API}/courses${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_course(course_id: string): Promise<Course> {
  const res = await fetch(`${API}/courses/${course_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_course(data: CourseCreate): Promise<Course> {
  const res = await fetch(`${API}/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_course(course_id: string, data: CourseUpdate): Promise<Course> {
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
export async function list_enrollments(params: EnrollmentListParams = {}): Promise<EnrollmentListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API}/enrollments${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_enrollment(enrollment_id: string): Promise<Enrollment> {
  const res = await fetch(`${API}/enrollments/${enrollment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_enrollment(data: EnrollmentCreate): Promise<Enrollment> {
  const res = await fetch(`${API}/enrollments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_enrollment(enrollment_id: string, data: EnrollmentUpdate): Promise<Enrollment> {
  const res = await fetch(`${API}/enrollments/${enrollment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_enrollment(enrollment_id: string): Promise<void> {
  const res = await fetch(`${API}/enrollments/${enrollment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_attendance(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API}/attendance${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance(attendance_id: string): Promise<Attendance> {
  const res = await fetch(`${API}/attendance/${attendance_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_attendance(data: AttendanceCreate): Promise<Attendance> {
  const res = await fetch(`${API}/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_attendance(attendance_id: string, data: AttendanceUpdate): Promise<Attendance> {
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
export async function bulk_create_attendance(data: BulkAttendanceCreate): Promise<BulkAttendanceResponse> {
  const res = await fetch(`${API}/attendance/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_at_risk_students(params: AtRiskStudentListParams = {}): Promise<AtRiskStudentListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API}/dashboard/at-risk-students${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}