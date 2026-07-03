import type {
  StudentResponse,
  StudentsListResponse,
  StudentsListParams,
  CreateStudentInput,
  UpdateStudentInput,
  AttendanceResponse,
  AttendanceListResponse,
  AttendanceListParams,
  StudentAttendanceParams,
  CreateAttendanceInput,
  UpdateAttendanceInput,
  DisputeResponse,
  DisputesListResponse,
  DisputesListParams,
  CreateDisputeInput,
  DisputeStatusUpdateRequest,
  NotificationPreferenceResponse,
  NotificationPreferencesListResponse,
  NotificationPreferencesListParams,
  CreateNotificationPreferenceInput,
  UpdateNotificationPreferenceInput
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

export async function create_student(data: CreateStudentInput): Promise<StudentResponse> {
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

export async function update_student(student_id: string, data: UpdateStudentInput): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student_attendance(student_id: string, params: StudentAttendanceParams = {}): Promise<AttendanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/students/${student_id}/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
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

export async function create_attendance(data: CreateAttendanceInput): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance`, {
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

export async function update_attendance(attendance_id: string, data: UpdateAttendanceInput): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${attendance_id}`, {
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
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/disputes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_dispute(data: CreateDisputeInput): Promise<DisputeResponse> {
  const res = await fetch(`${BASE}/api/v1/disputes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dispute(dispute_id: string): Promise<DisputeResponse> {
  const res = await fetch(`${BASE}/api/v1/disputes/${dispute_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_dispute_status(dispute_id: string, data: DisputeStatusUpdateRequest): Promise<DisputeResponse> {
  const res = await fetch(`${BASE}/api/v1/disputes/${dispute_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notification_preferences(params: NotificationPreferencesListParams = {}): Promise<NotificationPreferencesListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/notification-preferences?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_notification_preference(data: CreateNotificationPreferenceInput): Promise<NotificationPreferenceResponse> {
  const res = await fetch(`${BASE}/api/v1/notification-preferences`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notification_preference(preference_id: string): Promise<NotificationPreferenceResponse> {
  const res = await fetch(`${BASE}/api/v1/notification-preferences/${preference_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_notification_preference(preference_id: string, data: UpdateNotificationPreferenceInput): Promise<NotificationPreferenceResponse> {
  const res = await fetch(`${BASE}/api/v1/notification-preferences/${preference_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_notification_preference(preference_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/notification-preferences/${preference_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}