import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams, StudentListResponse, ClassSectionResponse, ClassSectionCreate, ClassSectionUpdate, ClassSectionListParams, ClassSectionListResponse, ClassSectionStudentsResponse, TeacherResponse, TeacherCreate, TeacherUpdate, TeacherListParams, TeacherListResponse, AttendanceResponse, AttendanceUpdate, AttendanceListParams, AttendanceListResponse, BulkAttendanceCreate, BulkAttendanceResponse, AttendanceSummary, DashboardStats, RecentAttendanceResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_student(data: StudentCreate): Promise<StudentResponse> {
  const res = await fetch(`${API_BASE}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_student(student_id: string): Promise<StudentResponse> {
  const res = await fetch(`${API_BASE}/students/${student_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student(student_id: string, data: StudentUpdate): Promise<StudentResponse> {
  const res = await fetch(`${API_BASE}/students/${student_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_student(student_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/students/${student_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_class_sections(params: ClassSectionListParams = {}): Promise<ClassSectionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/class-sections?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_class_section(data: ClassSectionCreate): Promise<ClassSectionResponse> {
  const res = await fetch(`${API_BASE}/class-sections`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_class_section(class_section_id: string): Promise<ClassSectionResponse> {
  const res = await fetch(`${API_BASE}/class-sections/${class_section_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_class_section(class_section_id: string, data: ClassSectionUpdate): Promise<ClassSectionResponse> {
  const res = await fetch(`${API_BASE}/class-sections/${class_section_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_class_section(class_section_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/class-sections/${class_section_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_class_section_students(class_section_id: string): Promise<ClassSectionStudentsResponse> {
  const res = await fetch(`${API_BASE}/class-sections/${class_section_id}/students`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_teachers(params: TeacherListParams = {}): Promise<TeacherListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/teachers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_teacher(data: TeacherCreate): Promise<TeacherResponse> {
  const res = await fetch(`${API_BASE}/teachers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_teacher(teacher_id: string): Promise<TeacherResponse> {
  const res = await fetch(`${API_BASE}/teachers/${teacher_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_teacher(teacher_id: string, data: TeacherUpdate): Promise<TeacherResponse> {
  const res = await fetch(`${API_BASE}/teachers/${teacher_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_teacher(teacher_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/teachers/${teacher_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_attendance(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance(attendance_id: string): Promise<AttendanceResponse> {
  const res = await fetch(`${API_BASE}/attendance/${attendance_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_attendance(attendance_id: string, data: AttendanceUpdate): Promise<AttendanceResponse> {
  const res = await fetch(`${API_BASE}/attendance/${attendance_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_bulk_attendance(data: BulkAttendanceCreate): Promise<BulkAttendanceResponse> {
  const res = await fetch(`${API_BASE}/attendance/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_summary(params: { class_section_id?: string; date_from: string; date_to: string }): Promise<AttendanceSummary> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/attendance/summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_attendance(limit: number = 10): Promise<RecentAttendanceResponse> {
  const res = await fetch(`${API_BASE}/dashboard/recent-attendance?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}