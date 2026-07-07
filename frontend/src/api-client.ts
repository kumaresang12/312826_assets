import type { 
  UserListParams, 
  UserListResponse, 
  UserResponse, 
  UserRequest, 
  SettingListParams, 
  SettingResponse, 
  SettingRequest, 
  MetricsParams, 
  MetricsResponse, 
  ReportListParams, 
  ReportListResponse, 
  ReportResponse, 
  ReportRequest, 
  DownloadParams 
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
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

export async function create_user(data: UserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(id: string, data: UserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_user(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_settings(params: SettingListParams = {}): Promise<SettingResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/settings?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_setting(key: string, data: SettingRequest): Promise<SettingResponse> {
  const res = await fetch(`${BASE}/api/v1/settings/${key}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_metrics(params: MetricsParams = {}): Promise<MetricsResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/dashboard/metrics?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_reports(params: ReportListParams = {}): Promise<ReportListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function generate_report(data: ReportRequest): Promise<ReportResponse> {
  const res = await fetch(`${BASE}/api/v1/reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_report(id: string): Promise<ReportResponse> {
  const res = await fetch(`${BASE}/api/v1/reports/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_report(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/reports/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function download_report(id: string, params: DownloadParams = {}): Promise<Blob> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/${id}/download?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}