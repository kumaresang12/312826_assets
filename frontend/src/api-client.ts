import type {
  MarketplaceHomeResponse,
  ProjectListResponse,
  ProjectResponse,
  ProjectCreateRequest,
  RecentChatsResponse,
  ChatResponse,
  ChatCreateRequest,
  NotificationListResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_marketplace_home(): Promise<MarketplaceHomeResponse> {
  const res = await fetch(`${BASE}/api/v1/marketplace/home`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_projects(params: { search?: string; page?: number; page_size?: number } = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_project(data: ProjectCreateRequest): Promise<ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_recent_chats(limit?: number): Promise<RecentChatsResponse> {
  const q = new URLSearchParams();
  if (limit !== undefined) q.set('limit', String(limit));
  const res = await fetch(`${BASE}/api/v1/recent-chats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_chat(data: ChatCreateRequest): Promise<ChatResponse> {
  const res = await fetch(`${BASE}/api/v1/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_notifications(params: { unread_only?: boolean; page?: number; page_size?: number } = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (typeof v === 'boolean') {
      q.set(k, String(v));
    } else if (String(v) !== '') {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}