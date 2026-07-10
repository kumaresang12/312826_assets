import type {
  ClassResponse,
  ClassCreate,
  ClassUpdate,
  ClassListParams,
  ClassListResponse,
  StudentResponse,
  StudentCreate,
  StudentUpdate,
  StudentListParams,
  StudentListResponse,
  EnrollmentCreate,
  EnrollmentResponse,
  ClassRosterResponse,
  ClassRosterParams,
  AttendanceSubmit,
  AttendanceSubmitResponse,
  AttendanceUpdate,
  AttendanceRecordResponse,
  ClassAttendanceResponse,
  AttendanceHistoryParams,
  AttendanceHistoryResponse,
  ClassAttendanceHistoryParams,
  ClassAttendanceHistoryResponse,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_classes(params: ClassListParams = {}): Promise<ClassListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/classes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_class(data: ClassCreate): Promise<ClassResponse> {
  const res = await fetch(`${API_BASE}/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_class(class_id: string): Promise<ClassResponse> {
  const res = await fetch(`${API_BASE}/classes/${class_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_class(class_id: string, data: ClassUpdate): Promise<ClassResponse> {
  const res = await fetch(`${API_BASE}/classes/${class_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_class(class_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/classes/${class_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_class_roster(class_id: string, params: ClassRosterParams = {}): Promise<ClassRosterResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/classes/${class_id}/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function enroll_student_in_class(class_id: string, data: EnrollmentCreate): Promise<EnrollmentResponse> {
  const res = await fetch(`${API_BASE}/classes/${class_id}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function remove_student_from_class(class_id: string, student_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/classes/${class_id}/students/${student_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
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

export async function get_student_attendance_history(student_id: string, params: AttendanceHistoryParams = {}): Promise<AttendanceHistoryResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/students/${student_id}/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_class_attendance(class_id: string, date?: string): Promise<ClassAttendanceResponse> {
  const q = new URLSearchParams();
  if (date) q.set('date', date);
  const res = await fetch(`${API_BASE}/attendance/class/${class_id}?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function submit_class_attendance(class_id: string, data: AttendanceSubmit): Promise<AttendanceSubmitResponse> {
  const res = await fetch(`${API_BASE}/attendance/class/${class_id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_class_attendance_history(class_id: string, params: ClassAttendanceHistoryParams = {}): Promise<ClassAttendanceHistoryResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/attendance/class/${class_id}/history?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_attendance_record(attendance_id: string, data: AttendanceUpdate): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${API_BASE}/attendance/${attendance_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}