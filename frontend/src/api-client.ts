import type { 
  UserListResponse, 
  CreateUserRequest, 
  UpdateUserRequest, 
  UserResponse, 
  UserListParams,
  DepartmentListResponse,
  CreateDepartmentRequest,
  UpdateDepartmentRequest,
  DepartmentResponse,
  ClassListResponse,
  CreateClassRequest,
  UpdateClassRequest,
  ClassResponse,
  ClassListParams,
  SessionListResponse,
  CreateSessionRequest,
  UpdateSessionRequest,
  SessionResponse,
  SessionListParams,
  MarkAttendanceQRRequest,
  MarkAttendanceGPSRequest,
  MarkAttendanceManualRequest,
  AttendanceResponse,
  AttendanceListResponse,
  AttendanceListParams,
  AttendanceSummaryResponse,
  ClassAttendanceResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health_check() {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_user(data: CreateUserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(id: string, data: UpdateUserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_user(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_departments(params: { page?: number; page_size?: number } = {}): Promise<DepartmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/departments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_department(data: CreateDepartmentRequest): Promise<DepartmentResponse> {
  const res = await fetch(`${BASE}/api/v1/departments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_department(id: string): Promise<DepartmentResponse> {
  const res = await fetch(`${BASE}/api/v1/departments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_department(id: string, data: UpdateDepartmentRequest): Promise<DepartmentResponse> {
  const res = await fetch(`${BASE}/api/v1/departments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_department(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/departments/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_classes(params: ClassListParams = {}): Promise<ClassListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/classes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_class(data: CreateClassRequest): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_class(id: string): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_class(id: string, data: UpdateClassRequest): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_class(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_sessions(params: SessionListParams = {}): Promise<SessionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/sessions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_session(data: CreateSessionRequest): Promise<SessionResponse> {
  const res = await fetch(`${BASE}/api/v1/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_session(id: string): Promise<SessionResponse> {
  const res = await fetch(`${BASE}/api/v1/sessions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_session(id: string, data: UpdateSessionRequest): Promise<SessionResponse> {
  const res = await fetch(`${BASE}/api/v1/sessions/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function start_session(id: string): Promise<SessionResponse> {
  const res = await fetch(`${BASE}/api/v1/sessions/${id}/start`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function end_session(id: string): Promise<SessionResponse> {
  const res = await fetch(`${BASE}/api/v1/sessions/${id}/end`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_session_qr_code(id: string) {
  const res = await fetch(`${BASE}/api/v1/sessions/${id}/qr-code`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_attendance_qr(data: MarkAttendanceQRRequest): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/mark-qr`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_attendance_gps(data: MarkAttendanceGPSRequest): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/mark-gps`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_attendance_manual(data: MarkAttendanceManualRequest): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/mark-manual`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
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

export async function get_attendance_summary_report(params: {
  user_id?: string;
  class_id?: string;
  department_id?: string;
  date_from?: string;
  date_to?: string;
} = {}): Promise<AttendanceSummaryResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/attendance-summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_class_attendance_report(params: {
  class_id: string;
  date_from?: string;
  date_to?: string;
}): Promise<ClassAttendanceResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/class-attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function export_attendance_report(params: {
  format: 'pdf' | 'csv';
  report_type: 'summary' | 'class';
  class_id?: string;
  user_id?: string;
  date_from?: string;
  date_to?: string;
}) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (k === 'page' || k === 'page_size') {
      q.set(k, String(v));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/reports/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res;
}