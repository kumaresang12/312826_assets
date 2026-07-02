import type { HealthResponse, User, Notification, NotificationCount, ChatSessionListResponse, DashboardStats, RecentActivityResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_current_user(): Promise<User> {
  const res = await fetch(`${BASE}/api/v1/users/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_notifications(): Promise<Notification[]> {
  const res = await fetch(`${BASE}/api/v1/notifications`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_notification_count(): Promise<NotificationCount> {
  const res = await fetch(`${BASE}/api/v1/notifications/count`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_chat_sessions(params: { is_archived?: boolean } = {}): Promise<ChatSessionListResponse> {
  const q = new URLSearchParams();
  if (params.is_archived !== undefined) q.set('is_archived', String(params.is_archived));
  const res = await fetch(`${BASE}/api/v1/chat-sessions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_recent_activity(): Promise<RecentActivityResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/recent-activity`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}