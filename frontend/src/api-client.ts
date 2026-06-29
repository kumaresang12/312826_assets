export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type {
  DashboardStatsResponse,
  ChatListResponse,
  ChatListParams,
  ChatCreateRequest,
  ChatResponse,
  ProjectListResponse,
  ProjectListParams,
  NotificationListResponse,
  SearchResultsResponse
} from './types';

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_chats(params: ChatListParams = {}): Promise<ChatListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/chats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_chat(data: ChatCreateRequest): Promise<ChatResponse> {
  const res = await fetch(`${BASE}/api/v1/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_notifications(params: { is_read?: boolean; page?: number; page_size?: number } = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_unread_notification_count(): Promise<{ unread_count: number }> {
  const res = await fetch(`${BASE}/api/v1/notifications/count`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function global_search(q: string, type?: 'all' | 'agent' | 'project' | 'chat', page?: number, page_size?: number): Promise<SearchResultsResponse> {
  const params = new URLSearchParams();
  params.set('q', q);
  if (type) params.set('type', type);
  if (page) params.set('page', String(page));
  if (page_size) params.set('page_size', String(page_size));
  const res = await fetch(`${BASE}/api/v1/search?${params}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}