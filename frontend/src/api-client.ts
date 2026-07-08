import type { WorklistResponse, WorklistListParams, TaskResponse, UserResponse, ChatSummary, NotificationCount, ChatResponse, ChatCreateRequest, ChatMessageRequest, ChatMessageResponse, PromptListResponse, PromptCategory } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_worklist(params: WorklistListParams = {}): Promise<WorklistResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/worklist?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_current_user(): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_chats(limit?: number): Promise<ChatSummary[]> {
  const q = new URLSearchParams();
  if (limit !== undefined) q.set('limit', String(limit));
  const res = await fetch(`${BASE}/api/v1/chats/recent?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_notification_count(): Promise<NotificationCount> {
  const res = await fetch(`${BASE}/api/v1/notifications/count`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_task_completed(task_id: string): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${task_id}/complete`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function export_worklist(format?: 'csv' | 'json', search?: string, status?: string): Promise<Blob> {
  const q = new URLSearchParams();
  if (format) q.set('format', format);
  if (search) q.set('search', search);
  if (status) q.set('status', status);
  const res = await fetch(`${BASE}/api/v1/worklist/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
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
export async function send_chat_message(chat_id: string, data: ChatMessageRequest): Promise<ChatMessageResponse> {
  const res = await fetch(`${BASE}/api/v1/chats/${chat_id}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_prompts(params: { category?: PromptCategory; search?: string } = {}): Promise<PromptListResponse> {
  const q = new URLSearchParams();
  if (params.category) q.set('category', params.category);
  if (params.search) q.set('search', params.search);
  const res = await fetch(`${BASE}/api/v1/prompts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}