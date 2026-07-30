import type {
  LoginRequest, LoginResponse, ChangePasswordRequest,
  PatientCreateRequest, PatientUpdateRequest, PatientResponse, PatientListResponse, PatientListParams,
  DuplicateCheckRequest, DuplicateCheckResponse,
  UserCreateRequest, UserUpdateRequest, UserResponse, UserListResponse, UserListParams,
  AuditLogListResponse, AuditLogListParams,
  DashboardStatsResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('token');
  return token ? { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` } : { 'Content-Type': 'application/json' };
}
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function login(data: LoginRequest): Promise<LoginResponse> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function logout(): Promise<void> {
  const res = await fetch(`${API_BASE}/auth/logout`, {
    method: 'POST',
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
}
export async function change_password(data: ChangePasswordRequest): Promise<{ message: string }> {
  const res = await fetch(`${API_BASE}/auth/change-password`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_patients(params: PatientListParams = {}): Promise<PatientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/patients?${q}`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_patient(data: PatientCreateRequest): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/patients`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function check_patient_duplicates(data: DuplicateCheckRequest): Promise<DuplicateCheckResponse> {
  const res = await fetch(`${API_BASE}/patients/check-duplicates`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_patient(id: string): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/patients/${id}`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_patient(id: string, data: PatientUpdateRequest): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/patients/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_patient(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/patients/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/users?${q}`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_user(data: UserCreateRequest): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/users`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user(id: string): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/users/${id}`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_user(id: string, data: UserUpdateRequest): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/users/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/audit-logs?${q}`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function export_audit_logs(date_from: string, date_to: string): Promise<Blob> {
  const res = await fetch(`${API_BASE}/audit-logs/export?date_from=${date_from}&date_to=${date_to}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${API_BASE}/dashboard/stats`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}