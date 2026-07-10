import type { 
  AttendanceRecord, 
  AttendanceRecordCreate, 
  AttendanceRecordUpdate,
  AttendanceRecordListParams,
  AttendanceRecordListResponse,
  Department,
  DepartmentCreate,
  DepartmentUpdate,
  User,
  UserCreate,
  UserUpdate,
  UserListParams,
  UserListResponse,
  AttendanceSummary,
  AttendanceSummaryParams,
  BulkApproveRequest,
  BulkApproveResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance_records(params: AttendanceRecordListParams = {}): Promise<AttendanceRecordListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_attendance_record(data: AttendanceRecordCreate): Promise<AttendanceRecord> {
  const res = await fetch(`${BASE}/api/v1/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance_record(id: string): Promise<AttendanceRecord> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_attendance_record(id: string, data: AttendanceRecordUpdate): Promise<AttendanceRecord> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_attendance_record(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function approve_attendance_record(id: string, comments?: string): Promise<AttendanceRecord> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ comments }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function bulk_approve_attendance(data: BulkApproveRequest): Promise<BulkApproveResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/bulk-approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_departments(): Promise<Department[]> {
  const res = await fetch(`${BASE}/api/v1/departments`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_department(data: DepartmentCreate): Promise<Department> {
  const res = await fetch(`${BASE}/api/v1/departments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_department(id: string): Promise<Department> {
  const res = await fetch(`${BASE}/api/v1/departments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_department(id: string, data: DepartmentUpdate): Promise<Department> {
  const res = await fetch(`${BASE}/api/v1/departments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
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

export async function create_user(data: UserCreate): Promise<User> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(id: string): Promise<User> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(id: string, data: UserUpdate): Promise<User> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance_summary(params: AttendanceSummaryParams): Promise<AttendanceSummary> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/attendance-summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}