import type { LoginRequest, LoginResponse, ChangePasswordRequest, PatientCreateRequest, PatientUpdateRequest, PatientResponse, PatientListParams, PatientListResponse, DuplicateCheckRequest, DuplicateCheckResponse, UserCreateRequest, UserUpdateRequest, UserResponse, UserListParams, UserListResponse, AuditLogListParams, AuditLogListResponse, DashboardStatsResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('access_token');
  return token ? { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' };
}
export async function health_check(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function login(data: LoginRequest): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function logout(): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/auth/logout`, { method: 'POST', headers: getAuthHeaders() });
  if (!res.ok && res.status !== 204) throw new Error(await res.text());
}
export async function change_password(data: ChangePasswordRequest): Promise<{ message: string }> {
  const res = await fetch(`${BASE}/api/v1/auth/change-password`, { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_patients(params: PatientListParams = {}): Promise<PatientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== null) q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/patients?${q}`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_patient(data: PatientCreateRequest): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients`, { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function check_patient_duplicates(data: DuplicateCheckRequest): Promise<DuplicateCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/check-duplicates`, { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_patient(id: string): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${id}`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_patient(id: string, data: PatientUpdateRequest): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${id}`, { method: 'PUT', headers: getAuthHeaders(), body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_patient(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/patients/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
  if (!res.ok && res.status !== 204) throw new Error(await res.text());
}
export async function export_patients(status?: string): Promise<Blob> {
  const q = new URLSearchParams();
  if (status) q.set('status', status);
  const res = await fetch(`${BASE}/api/v1/patients/export?${q}`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}
export async function list_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== null) q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/users?${q}`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_user(data: UserCreateRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user(id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_user(id: string, data: UserUpdateRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, { method: 'PUT', headers: getAuthHeaders(), body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_user(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
  if (!res.ok && res.status !== 204) throw new Error(await res.text());
}
export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== null) q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function export_audit_logs(params: { entity_type?: string; from_date?: string; to_date?: string } = {}): Promise<Blob> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v) q.set(k, v); });
  const res = await fetch(`${BASE}/api/v1/audit-logs/export?${q}`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}