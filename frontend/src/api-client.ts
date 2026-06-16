import type { Student, StudentCreate, StudentUpdate, StudentListParams, StudentListResponse, Guardian, GuardianCreate, GuardianUpdate, Class, ClassCreate, ClassUpdate, ClassListParams, ClassListResponse, Enrollment, EnrollmentCreate, EnrollmentUpdate, EnrollmentListParams, EnrollmentListResponse, Attendance, AttendanceCreate, AttendanceUpdate, AttendanceListParams, AttendanceListResponse, BulkAttendanceCreate, BulkAttendanceResponse, DashboardStats, ClassAttendanceSummary, AttendanceReport, AttendanceReportParams, AttendanceSummaryParams } from './types';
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
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/students${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_student(data: StudentCreate): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_student(student_id: string): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student(student_id: string, data: StudentUpdate): Promise<Student> {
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
export async function list_student_guardians(student_id: string): Promise<Guardian[]> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}/guardians`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_guardian(student_id: string, data: GuardianCreate): Promise<Guardian> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}/guardians`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_guardian(guardian_id: string, data: GuardianUpdate): Promise<Guardian> {
  const res = await fetch(`${BASE}/api/v1/guardians/${guardian_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_guardian(guardian_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/guardians/${guardian_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_classes(params: ClassListParams = {}): Promise<ClassListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/classes${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_class(data: ClassCreate): Promise<Class> {
  const res = await fetch(`${BASE}/api/v1/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_class(class_id: string): Promise<Class> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_class(class_id: string, data: ClassUpdate): Promise<Class> {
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
export async function list_enrollments(params: EnrollmentListParams = {}): Promise<EnrollmentListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/enrollments${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_enrollment(data: EnrollmentCreate): Promise<Enrollment> {
  const res = await fetch(`${BASE}/api/v1/enrollments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_enrollment(enrollment_id: string): Promise<Enrollment> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${enrollment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_enrollment(enrollment_id: string, data: EnrollmentUpdate): Promise<Enrollment> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${enrollment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_enrollment(enrollment_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${enrollment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_attendance(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/attendance${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_attendance(data: AttendanceCreate): Promise<Attendance> {
  const res = await fetch(`${BASE}/api/v1/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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
export async function update_attendance(attendance_id: string, data: AttendanceUpdate): Promise<Attendance> {
  const res = await fetch(`${BASE}/api/v1/attendance/${attendance_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_attendance(attendance_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/attendance/${attendance_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(date?: string): Promise<DashboardStats> {
  const q = date ? `?date=${date}` : '';
  const res = await fetch(`${BASE}/api/v1/dashboard/stats${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_summary(params: AttendanceSummaryParams = {}): Promise<ClassAttendanceSummary[]> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/dashboard/attendance-summary${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_report(params: AttendanceReportParams): Promise<AttendanceReport> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/reports/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}