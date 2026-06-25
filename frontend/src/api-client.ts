import type {
  UserCreateRequest,
  UserUpdateRequest,
  UserResponse,
  UserListResponse,
  UserListParams,
  DashboardStatsResponse,
  ActivityListResponse,
  ActivityLogListResponse,
  ActivityLogListParams,
  SettingUpdateRequest,
  SettingResponse,
  SettingListResponse,
  SettingListParams
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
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
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_recent_activity(limit: number = 10): Promise<ActivityListResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/activity?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_activity_logs(params: ActivityLogListParams = {}): Promise<ActivityLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/activity-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_settings(params: SettingListParams = {}): Promise<SettingListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/settings?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_setting(setting_id: string): Promise<SettingResponse> {
  const res = await fetch(`${BASE}/api/v1/settings/${setting_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_setting(setting_id: string, data: SettingUpdateRequest): Promise<SettingResponse> {
  const res = await fetch(`${BASE}/api/v1/settings/${setting_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}