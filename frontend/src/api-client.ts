import type {
  LoginRequest, LoginResponse, UserProfileResponse,
  UserListResponse, UserResponse, CreateUserRequest, UpdateUserRequest, UserListParams,
  DriverListResponse, DriverResponse, CreateDriverRequest, UpdateDriverRequest, UpdateDriverStatusRequest, DriverListParams,
  TransportListResponse, TransportResponse, TransportDetailResponse, CreateTransportRequest, UpdateTransportRequest, TransportListParams,
  AssignDriverRequest, ReassignTransportRequest, CancelTransportRequest,
  AuditLogListResponse, AuditLogListParams,
  DashboardStatsResponse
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
export async function logout(): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/auth/logout`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_current_user(): Promise<UserProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/me`);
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
export async function create_user(data: CreateUserRequest): Promise<UserResponse> {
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
export async function update_user(user_id: string, data: UpdateUserRequest): Promise<UserResponse> {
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
export async function list_drivers(params: DriverListParams = {}): Promise<DriverListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/drivers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_driver(data: CreateDriverRequest): Promise<DriverResponse> {
  const res = await fetch(`${BASE}/api/v1/drivers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_driver(driver_id: string): Promise<DriverResponse> {
  const res = await fetch(`${BASE}/api/v1/drivers/${driver_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_driver(driver_id: string, data: UpdateDriverRequest): Promise<DriverResponse> {
  const res = await fetch(`${BASE}/api/v1/drivers/${driver_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_driver(driver_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/drivers/${driver_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function update_driver_status(driver_id: string, data: UpdateDriverStatusRequest): Promise<DriverResponse> {
  const res = await fetch(`${BASE}/api/v1/drivers/${driver_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_transports(params: TransportListParams = {}): Promise<TransportListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/transports?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_transport(data: CreateTransportRequest): Promise<TransportResponse> {
  const res = await fetch(`${BASE}/api/v1/transports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_transport(transport_id: string): Promise<TransportDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/transports/${transport_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_transport(transport_id: string, data: UpdateTransportRequest): Promise<TransportResponse> {
  const res = await fetch(`${BASE}/api/v1/transports/${transport_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_transport(transport_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/transports/${transport_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function assign_driver_to_transport(transport_id: string, data: AssignDriverRequest): Promise<TransportResponse> {
  const res = await fetch(`${BASE}/api/v1/transports/${transport_id}/assign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reassign_transport(transport_id: string, data: ReassignTransportRequest): Promise<TransportResponse> {
  const res = await fetch(`${BASE}/api/v1/transports/${transport_id}/reassign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function cancel_transport(transport_id: string, data: CancelTransportRequest): Promise<TransportResponse> {
  const res = await fetch(`${BASE}/api/v1/transports/${transport_id}/cancel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}