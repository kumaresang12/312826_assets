import type {
  ClassResponse, ClassCreate, ClassUpdate, ClassListResponse, ClassListParams,
  StudentResponse, StudentCreate, StudentUpdate, StudentListResponse, StudentListParams,
  StudentClassEnrollmentResponse, TeacherResponse, TeacherCreate, TeacherUpdate,
  TeacherListResponse, TeacherListParams, TeacherClassAssignmentResponse,
  AttendanceResponse, AttendanceCreate, AttendanceUpdate, AttendanceListResponse,
  AttendanceListParams, BulkAttendanceCreate, BulkAttendanceResponse,
  AttendanceSummaryResponse, AttendanceSummaryParams, DashboardStatsResponse,
  TodayAttendanceStatusResponse, ClassStudentsResponse, ClassTeachersResponse,
  TeacherClassesResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_classes(params: ClassListParams = {}): Promise<ClassListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/classes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_class(data: ClassCreate): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_class(class_id: string): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_class(class_id: string, data: ClassUpdate): Promise<ClassResponse> {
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

export async function get_class_students(class_id: string): Promise<ClassStudentsResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}/students`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_class_teachers(class_id: string): Promise<ClassTeachersResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}/teachers`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function assign_teacher_to_class(class_id: string, teacher_id: string): Promise<TeacherClassAssignmentResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}/teachers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ teacher_id })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function remove_teacher_from_class(class_id: string, teacher_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}/teachers/${teacher_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_student(data: StudentCreate): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student(student_id: string): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_student(student_id: string, data: StudentUpdate): Promise<StudentResponse> {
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

export async function assign_student_to_class(student_id: string, class_id: string): Promise<StudentClassEnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ class_id })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function remove_student_from_class(student_id: string, class_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}/classes/${class_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_teachers(params: TeacherListParams = {}): Promise<TeacherListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/teachers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_teacher(data: TeacherCreate): Promise<TeacherResponse> {
  const res = await fetch(`${BASE}/api/v1/teachers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_teacher(teacher_id: string): Promise<TeacherResponse> {
  const res = await fetch(`${BASE}/api/v1/teachers/${teacher_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_teacher(teacher_id: string, data: TeacherUpdate): Promise<TeacherResponse> {
  const res = await fetch(`${BASE}/api/v1/teachers/${teacher_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_teacher(teacher_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/teachers/${teacher_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_teacher_classes(teacher_id: string): Promise<TeacherClassesResponse> {
  const res = await fetch(`${BASE}/api/v1/teachers/${teacher_id}/classes`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_attendance_records(params: AttendanceListParams): Promise<AttendanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_attendance_record(data: AttendanceCreate): Promise<AttendanceResponse> {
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

export async function get_attendance_record(attendance_id: string): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${attendance_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_attendance_record(attendance_id: string, data: AttendanceUpdate): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${attendance_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance_summary(params: AttendanceSummaryParams): Promise<AttendanceSummaryResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/attendance/summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_today_attendance_status(): Promise<TodayAttendanceStatusResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/today-attendance`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}