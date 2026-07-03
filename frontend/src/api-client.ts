import type {
  Student,
  CreateStudentRequest,
  UpdateStudentRequest,
  AttendanceRecord,
  CreateAttendanceRequest,
  UpdateAttendanceRequest,
  AttendanceDispute,
  CreateDisputeRequest,
  UpdateDisputeRequest,
  Notification,
  NotificationPreferences,
  UpdatePreferencesRequest,
  StudentsListParams,
  StudentsListResponse,
  StudentAttendanceParams,
  StudentAttendanceResponse,
  AttendanceListParams,
  AttendanceListResponse,
  DisputesListParams,
  DisputesListResponse,
  NotificationsListParams,
  NotificationsListResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_students(params: StudentsListParams = {}): Promise<StudentsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_student(data: CreateStudentRequest): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student(id: string): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_student(id: string, data: UpdateStudentRequest): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student_attendance(id: string, params: StudentAttendanceParams = {}): Promise<StudentAttendanceResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/students/${id}/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance_records(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_attendance_record(data: CreateAttendanceRequest): Promise<AttendanceRecord> {
  const res = await fetch(`${BASE}/api/v1/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance_record(id: string): Promise<AttendanceRecord> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_attendance_record(id: string, data: UpdateAttendanceRequest): Promise<AttendanceRecord> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_disputes(params: DisputesListParams = {}): Promise<DisputesListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/disputes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_dispute(data: CreateDisputeRequest): Promise<AttendanceDispute> {
  const res = await fetch(`${BASE}/api/v1/disputes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dispute(id: string): Promise<AttendanceDispute> {
  const res = await fetch(`${BASE}/api/v1/disputes/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_dispute(id: string, data: UpdateDisputeRequest): Promise<AttendanceDispute> {
  const res = await fetch(`${BASE}/api/v1/disputes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notifications(params: NotificationsListParams = {}): Promise<NotificationsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notification(id: string): Promise<Notification> {
  const res = await fetch(`${BASE}/api/v1/notifications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notification_preferences(student_id: string): Promise<NotificationPreferences> {
  const res = await fetch(`${BASE}/api/v1/preferences/${student_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_notification_preferences(student_id: string, data: UpdatePreferencesRequest): Promise<NotificationPreferences> {
  const res = await fetch(`${BASE}/api/v1/preferences/${student_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}