import type {
  LoginRequest, LoginResponse,
  UserCreateRequest, UserUpdateRequest, UserResponse, UserListParams, UserListResponse,
  SessionCreateRequest, SessionUpdateRequest, SessionResponse, SessionListParams, SessionListResponse,
  AttendanceCreateRequest, AttendanceUpdateRequest, AttendanceResponse, AttendanceListParams, AttendanceListResponse,
  GeofenceCreateRequest, GeofenceUpdateRequest, GeofenceResponse, GeofenceListParams, GeofenceListResponse,
  DashboardStatsResponse, DashboardStatsParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login(data: LoginRequest): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_user(data: UserCreateRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(user_id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(user_id: string, data: UserUpdateRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_user(user_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_sessions(params: SessionListParams = {}): Promise<SessionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/sessions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_session(data: SessionCreateRequest): Promise<SessionResponse> {
  const res = await fetch(`${BASE}/api/v1/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_session(session_id: string): Promise<SessionResponse> {
  const res = await fetch(`${BASE}/api/v1/sessions/${session_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_session(session_id: string, data: SessionUpdateRequest): Promise<SessionResponse> {
  const res = await fetch(`${BASE}/api/v1/sessions/${session_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_session(session_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/sessions/${session_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_attendance_records(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_attendance(data: AttendanceCreateRequest): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance(attendance_id: string): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${attendance_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_attendance(attendance_id: string, data: AttendanceUpdateRequest): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${attendance_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_geofences(params: GeofenceListParams = {}): Promise<GeofenceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/geofences?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_geofence(data: GeofenceCreateRequest): Promise<GeofenceResponse> {
  const res = await fetch(`${BASE}/api/v1/geofences`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_geofence(geofence_id: string): Promise<GeofenceResponse> {
  const res = await fetch(`${BASE}/api/v1/geofences/${geofence_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_geofence(geofence_id: string, data: GeofenceUpdateRequest): Promise<GeofenceResponse> {
  const res = await fetch(`${BASE}/api/v1/geofences/${geofence_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_geofence(geofence_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/geofences/${geofence_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_stats(params: DashboardStatsParams = {}): Promise<DashboardStatsResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}