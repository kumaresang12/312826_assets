import type { LoginRequest, LoginResponse, AttendanceListParams, AttendanceListResponse, AttendanceSummary, AttendanceTrends, ReportRequest, ReportResponse, NotificationPreferences, NotificationPreferencesRequest, ImportResponse, ImportJob, HealthResponse } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login(data: LoginRequest): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function logout(): Promise<void> {
  const token = localStorage.getItem('token');
  const res = await fetch(`${BASE}/api/v1/auth/logout`, {
    method: 'POST',
    headers: token ? { 'Authorization': `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_student_attendance(id: string, params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const token = localStorage.getItem('token');
  const res = await fetch(`${BASE}/api/v1/students/${id}/attendance?${q}`, {
    headers: token ? { 'Authorization': `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance_summary(id: string, period: string = 'current_month'): Promise<AttendanceSummary> {
  const token = localStorage.getItem('token');
  const res = await fetch(`${BASE}/api/v1/students/${id}/attendance/summary?period=${period}`, {
    headers: token ? { 'Authorization': `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance_trends(id: string, weeks: number = 12): Promise<AttendanceTrends> {
  const token = localStorage.getItem('token');
  const res = await fetch(`${BASE}/api/v1/students/${id}/attendance/trends?weeks=${weeks}`, {
    headers: token ? { 'Authorization': `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function generate_report(id: string, data: ReportRequest): Promise<ReportResponse> {
  const token = localStorage.getItem('token');
  const res = await fetch(`${BASE}/api/v1/students/${id}/reports`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notification_preferences(): Promise<NotificationPreferences> {
  const token = localStorage.getItem('token');
  const res = await fetch(`${BASE}/api/v1/notifications/preferences`, {
    headers: token ? { 'Authorization': `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_notification_preferences(data: NotificationPreferencesRequest): Promise<NotificationPreferences> {
  const token = localStorage.getItem('token');
  const res = await fetch(`${BASE}/api/v1/notifications/preferences`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function import_attendance_data(file: File, import_strategy: string): Promise<ImportResponse> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('import_strategy', import_strategy);
  
  const token = localStorage.getItem('token');
  const res = await fetch(`${BASE}/api/v1/admin/imports`, {
    method: 'POST',
    headers: token ? { 'Authorization': `Bearer ${token}` } : {},
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_import_status(id: string): Promise<ImportJob> {
  const token = localStorage.getItem('token');
  const res = await fetch(`${BASE}/api/v1/admin/imports/${id}`, {
    headers: token ? { 'Authorization': `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}