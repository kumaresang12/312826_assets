export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type { 
  AuthResponse, 
  User, 
  Student, 
  StudentCreate, 
  StudentUpdate, 
  StudentList, 
  StudentListParams,
  Class, 
  ClassCreate, 
  ClassUpdate, 
  ClassList, 
  ClassListParams,
  ClassWithRoster,
  ClassRoster,
  Attendance,
  AttendanceCreate,
  AttendanceUpdate,
  AttendanceList,
  AttendanceListParams,
  DailyReport,
  StudentReport,
  BulkAttendanceRequest,
  BulkAttendanceResponse
} from './types';

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login_user(credentials: { email: string; password: string }): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_current_user(): Promise<User> {
  const res = await fetch(`${BASE}/api/v1/auth/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_students(params: StudentListParams = {}): Promise<StudentList> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_student(student: StudentCreate): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(student)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student(id: string): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_student(id: string, student: StudentUpdate): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(student)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_student(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_classes(params: ClassListParams = {}): Promise<ClassList> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/classes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_class(classData: ClassCreate): Promise<Class> {
  const res = await fetch(`${BASE}/api/v1/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(classData)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_class(id: string): Promise<ClassWithRoster> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_class(id: string, classData: ClassUpdate): Promise<Class> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(classData)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_student_to_class(classId: string, studentId: string): Promise<ClassRoster> {
  const res = await fetch(`${BASE}/api/v1/classes/${classId}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ student_id: studentId })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance_records(params: AttendanceListParams = {}): Promise<AttendanceList> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_attendance(attendance: AttendanceCreate): Promise<Attendance> {
  const res = await fetch(`${BASE}/api/v1/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(attendance)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function bulk_mark_attendance(request: BulkAttendanceRequest): Promise<BulkAttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_attendance(id: string, attendance: AttendanceUpdate): Promise<Attendance> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(attendance)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_daily_report(date: string, classId?: string, gradeLevel?: string): Promise<DailyReport> {
  const q = new URLSearchParams();
  q.set('date', date);
  if (classId) q.set('class_id', classId);
  if (gradeLevel) q.set('grade_level', gradeLevel);
  const res = await fetch(`${BASE}/api/v1/reports/daily?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student_report(studentId: string, dateFrom?: string, dateTo?: string): Promise<StudentReport> {
  const q = new URLSearchParams();
  if (dateFrom) q.set('date_from', dateFrom);
  if (dateTo) q.set('date_to', dateTo);
  const res = await fetch(`${BASE}/api/v1/reports/student/${studentId}?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}