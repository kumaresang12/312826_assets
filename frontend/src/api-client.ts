export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type {
  UserResponse,
  NotificationListResponse,
  NotificationListParams,
  NotificationCountResponse,
  ChatSessionListResponse,
  ChatSessionListParams,
  ChatSessionResponse,
  ChatSessionCreate,
  DashboardStatsResponse,
  RecentActivityListResponse,
  RecentActivityParams,
  HealthResponse
} from './types';

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_current_user(): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notification_count(): Promise<NotificationCountResponse> {
  const res = await fetch(`${BASE}/api/v1/notifications/count`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_chat_sessions(params: ChatSessionListParams = {}): Promise<ChatSessionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/chat-sessions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_chat_session(data: ChatSessionCreate): Promise<ChatSessionResponse> {
  const res = await fetch(`${BASE}/api/v1/chat-sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_recent_activity(params: RecentActivityParams = {}): Promise<RecentActivityListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/dashboard/recent-activity?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}